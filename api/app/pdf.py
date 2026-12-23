"""Turn an uploaded PDF into text, one string per page."""

import io
import re

from pypdf import PdfReader
from pypdf.errors import PdfReadError

MAX_PAGES = 80


class PdfProblem(ValueError):
    """A PDF Lectern can't read, with a reason written for the person who uploaded it."""


def tidy(text: str) -> str:
    """Undo the usual extraction damage: words hyphenated across lines, stray
    spaces, runs of blank lines."""
    text = text.replace("\u00ad", "")
    text = re.sub(r"(\w)-\n(\w)", r"\1\2", text)
    text = re.sub(r"[ \t\u00a0]+", " ", text)
    text = re.sub(r" *\n *", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def read_pages(data: bytes) -> list[str]:
    try:
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted:
            raise PdfProblem("This PDF is password-protected. Remove the password and upload it again.")
        if len(reader.pages) > MAX_PAGES:
            raise PdfProblem(f"This PDF has {len(reader.pages)} pages; Lectern takes up to {MAX_PAGES}.")
        pages = [tidy(page.extract_text() or "") for page in reader.pages]
    except PdfReadError as exc:
        raise PdfProblem("That file couldn't be read as a PDF.") from exc
    if not any(len(p) > 40 for p in pages):
        raise PdfProblem(
            "This PDF has no text layer — it's probably a scan or a photo. Lectern reads text, and OCR isn't built in."
        )
    return pages
