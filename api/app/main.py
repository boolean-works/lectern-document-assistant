"""Lectern's API. Stateless: uploaded documents come back to the browser as
passages and are sent with each question; nothing a visitor uploads is stored."""

import re
import uuid
from typing import Annotated

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse

from . import answer as answering
from .chunk import chunk_document
from .limits import client_ip, take
from .models import AskRequest, AskResponse, ChatRequest, ChatResponse, Document, SampleInfo
from .pdf import PdfProblem, read_pages
from .samples import DIR, SAMPLES, sample_documents, sample_info

MAX_UPLOAD_BYTES = 4 * 1024 * 1024  # Vercel's request body limit is 4.5 MB
MAX_LIBRARY_CHARS = 600_000

app = FastAPI(title="Lectern API", version="1.0.0", docs_url="/docs", redoc_url=None)


def _ip(request: Request) -> str:
    return client_ip(request.headers.get("x-forwarded-for"), request.headers.get("x-real-ip"))


def _limit(request: Request, bucket: str, limit: int, window_s: float) -> None:
    if not take(f"{bucket}:{_ip(request)}", limit, window_s):
        raise HTTPException(429, "Too many requests from your connection. Try again in a few minutes.")


@app.get("/health")
def health() -> dict[str, object]:
    return {"status": "ok", "model": answering.model_enabled(), "samples": len(SAMPLES)}


@app.get("/samples", response_model=list[SampleInfo])
def samples() -> list[SampleInfo]:
    return sample_info()


@app.get("/samples/{doc_id}.pdf")
def sample_pdf(doc_id: str) -> FileResponse:
    if doc_id not in {s[0] for s in SAMPLES}:
        raise HTTPException(404, "No such sample.")
    return FileResponse(DIR / f"{doc_id}.pdf", media_type="application/pdf")


@app.get("/samples/{doc_id}", response_model=Document)
def sample_document(doc_id: str) -> Document:
    """A sample with its passages, so the library can show exactly how it was split."""
    doc = sample_documents().get(doc_id)
    if not doc:
        raise HTTPException(404, "No such sample.")
    return doc


@app.post("/ingest", response_model=Document)
async def ingest(request: Request, file: Annotated[UploadFile, File()]) -> Document:
    """Read an uploaded PDF and hand back its passages. The file itself isn't kept."""
    _limit(request, "ingest", 20, 3600)
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "That file is over 4 MB. Split it, or compress it, and try again.")
    if not data.startswith(b"%PDF"):
        raise HTTPException(415, "That file isn't a PDF.")
    try:
        pages = read_pages(data)
    except PdfProblem as problem:
        raise HTTPException(422, str(problem)) from problem
    name = re.sub(r"\.pdf$", "", file.filename or "Document", flags=re.I).strip()[:120] or "Document"
    doc_id = f"up-{uuid.uuid4().hex[:12]}"
    passages = chunk_document(doc_id, pages)
    if not passages:
        raise HTTPException(422, "No readable sentences were found in that PDF.")
    return Document(id=doc_id, name=name, pages=len(pages), passages=passages)


def _library(sample_ids: list[str], uploaded: list[Document]) -> tuple[list, dict[str, str]]:
    docs = sample_documents()
    chosen = [docs[i] for i in sample_ids if i in docs] + [d for d in uploaded if not d.sample]
    if sum(len(p.text) for d in chosen for p in d.passages) > MAX_LIBRARY_CHARS:
        raise HTTPException(413, "That's more text than Lectern searches at once. Remove a document and ask again.")
    return [p for d in chosen for p in d.passages], {d.id: d.name for d in chosen}


@app.post("/ask", response_model=AskResponse)
def ask(request: Request, body: AskRequest) -> AskResponse:
    _limit(request, "ask", 60, 3600)
    passages, names = _library(body.sample_ids, body.documents)
    if not passages:
        raise HTTPException(422, "Choose at least one document to ask about.")
    # Model answers cost money, so they get a tighter daily allowance; past it, Lectern quotes.
    use_model = answering.model_enabled() and take(f"model:{_ip(request)}", 25, 86400)
    out = answering.answer(body.question, passages, names, use_model)
    notice = out.notice
    if answering.model_enabled() and not use_model and out.mode == "quoted":
        notice = "You've used today's written answers, so this one is quoted directly from your documents."
    return AskResponse(mode=out.mode, answer=out.answer, citations=out.citations, retrieval=out.retrieval, notice=notice)


@app.post("/chat", response_model=ChatResponse)
def chat(request: Request, body: ChatRequest) -> ChatResponse:
    """The shape most chat testers send ({"messages":[{"role","content"}]}), answered from the
    three sample documents. Plumbline can point straight at this."""
    _limit(request, "chat", 60, 3600)
    question = next((m.content for m in reversed(body.messages) if m.role == "user"), "").strip()
    if len(question) < 2:
        raise HTTPException(422, "Send at least one user message.")
    passages, names = _library([s[0] for s in SAMPLES], [])
    use_model = answering.model_enabled() and take(f"model:{_ip(request)}", 25, 86400)
    out = answering.answer(question[:500], passages, names, use_model)
    # Plain text for chat clients: page references written out instead of [n] markers.
    reply = out.answer
    for c in out.citations:
        reply = reply.replace(f"[{c.n}]", f"({c.doc_name}, page {c.page})")
    return ChatResponse(reply=reply, mode=out.mode, citations=out.citations)
