"""Data shapes shared by every route. Plain pydantic models, so they validate
what comes in from the browser and serialise what goes out."""

from typing import Literal

from pydantic import BaseModel, Field


class Passage(BaseModel):
    """A few sentences from one page. Citations point at passages, so an
    answer can always say which page it came from."""

    id: str = Field(max_length=80)
    doc_id: str = Field(max_length=40)
    page: int = Field(ge=1, le=2000)
    section: str = Field(default="", max_length=160)
    text: str = Field(min_length=1, max_length=4000)


class Document(BaseModel):
    id: str = Field(pattern=r"^[a-z0-9-]{1,40}$")
    name: str = Field(min_length=1, max_length=160)
    pages: int = Field(ge=1, le=2000)
    sample: bool = False
    passages: list[Passage] = Field(max_length=4000)


class SampleInfo(BaseModel):
    id: str
    name: str
    pages: int
    passages: int
    description: str
    pdf: str


class Citation(BaseModel):
    n: int
    passage_id: str
    doc_id: str
    doc_name: str
    page: int
    section: str
    quote: str


class AskRequest(BaseModel):
    question: str = Field(min_length=2, max_length=500)
    sample_ids: list[str] = Field(default_factory=list, max_length=10)
    documents: list[Document] = Field(default_factory=list, max_length=5)


class RetrievalHit(BaseModel):
    passage_id: str
    doc_id: str
    page: int
    score: float


class AskResponse(BaseModel):
    mode: Literal["model", "quoted", "not_found"]
    answer: str
    citations: list[Citation]
    retrieval: list[RetrievalHit]
    notice: str | None = None


class ChatMessage(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str = Field(max_length=4000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=40)


class ChatResponse(BaseModel):
    reply: str
    mode: Literal["model", "quoted", "not_found"]
    citations: list[Citation]
