"""The three sample documents, read and chunked once when the service starts,
by the same code that handles uploads."""

from functools import lru_cache
from pathlib import Path

from .chunk import chunk_document
from .models import Document, SampleInfo
from .pdf import read_pages

DIR = Path(__file__).resolve().parent.parent / "samples"

SAMPLES = [
    (
        "northbridge-patient-guide",
        "Northbridge Dental — Patient Guide",
        "A dental practice's guide to prices, appointments, cancellations, emergencies and complaints.",
    ),
    (
        "brassbridge-tenant-handbook",
        "Brassbridge Lettings — Tenant Handbook",
        "A letting agent's handbook: holding deposits, referencing, repairs, pets and getting your deposit back.",
    ),
    (
        "formwire-data-processing",
        "Formwire — Data Processing Addendum",
        "A SaaS data processing addendum: security measures, sub-processors, breaches and retention.",
    ),
]


@lru_cache(maxsize=1)
def sample_documents() -> dict[str, Document]:
    docs: dict[str, Document] = {}
    for doc_id, name, _ in SAMPLES:
        pages = read_pages((DIR / f"{doc_id}.pdf").read_bytes())
        docs[doc_id] = Document(id=doc_id, name=name, pages=len(pages), sample=True, passages=chunk_document(doc_id, pages))
    return docs


def sample_info() -> list[SampleInfo]:
    docs = sample_documents()
    return [
        SampleInfo(id=i, name=n, pages=docs[i].pages, passages=len(docs[i].passages), description=d, pdf=f"/samples/{i}.pdf")
        for i, n, d in SAMPLES
    ]
