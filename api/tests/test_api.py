from fastapi.testclient import TestClient

from app.main import app
from app.samples import DIR

client = TestClient(app)
ALL = ["northbridge-patient-guide", "brassbridge-tenant-handbook", "formwire-data-processing"]


def test_health_and_samples() -> None:
    assert client.get("/health").json()["status"] == "ok"
    samples = client.get("/samples").json()
    assert [s["id"] for s in samples] == ALL
    assert client.get(samples[0]["pdf"]).headers["content-type"] == "application/pdf"


def test_a_sample_can_be_read_with_its_passages() -> None:
    doc = client.get("/samples/brassbridge-tenant-handbook").json()
    assert doc["sample"] is True and len(doc["passages"]) > 5
    assert client.get("/samples/nope").status_code == 404


def test_ask_quotes_with_citations() -> None:
    r = client.post("/ask", json={"question": "How much is the holding deposit?", "sample_ids": ALL})
    body = r.json()
    assert r.status_code == 200 and body["mode"] == "quoted"
    assert body["citations"][0]["doc_name"] == "Brassbridge Lettings — Tenant Handbook"
    assert body["retrieval"]


def test_ask_needs_a_document() -> None:
    assert client.post("/ask", json={"question": "Anything?", "sample_ids": []}).status_code == 422


def test_ingest_reads_a_pdf_and_rejects_other_files() -> None:
    pdf = (DIR / "formwire-data-processing.pdf").read_bytes()
    r = client.post("/ingest", files={"file": ("My DPA.pdf", pdf, "application/pdf")})
    doc = r.json()
    assert r.status_code == 200 and doc["name"] == "My DPA" and doc["id"].startswith("up-")
    assert len(doc["passages"]) > 5
    assert client.post("/ingest", files={"file": ("notes.txt", b"hello", "text/plain")}).status_code == 415

    # The uploaded document can be asked about on its own.
    r = client.post("/ask", json={"question": "How long are run logs kept?", "documents": [doc]})
    assert r.json()["mode"] == "quoted" and r.json()["citations"][0]["doc_name"] == "My DPA"


def test_chat_endpoint_speaks_the_common_chat_shape() -> None:
    r = client.post("/chat", json={"messages": [{"role": "user", "content": "Can I keep a pet?"}]})
    body = r.json()
    assert r.status_code == 200 and "page" in body["reply"] and "[1]" not in body["reply"]
    r = client.post("/chat", json={"messages": [{"role": "user", "content": "What's the capital of France?"}]})
    assert r.json()["mode"] == "not_found"
