"""Split page text into passages small enough to cite precisely.

A passage never crosses a page boundary, so a citation is always one page.
Short lines without closing punctuation are treated as headings and carried
along as the passage's section, which helps both search and the reader."""

import re

from .models import Passage

TARGET_WORDS = 110
MAX_WORDS = 170

_SENTENCE = re.compile(r"(?<=[.!?])\s+(?=[\"“(A-Z0-9£])")


def is_heading(line: str) -> bool:
    words = line.split()
    return 0 < len(words) <= 9 and not re.search(r"[.!?:;,]$", line) and line[0].isupper()


def sentences(block: str) -> list[str]:
    return [s.strip() for s in _SENTENCE.split(block.replace("\n", " ")) if s.strip()]


def chunk_document(doc_id: str, pages: list[str]) -> list[Passage]:
    passages: list[Passage] = []

    def emit(page_no: int, section: str, buffer: list[str]) -> None:
        if buffer:
            passages.append(
                Passage(
                    id=f"{doc_id}:p{page_no}:{len(passages)}", doc_id=doc_id, page=page_no, section=section, text=" ".join(buffer)
                )
            )

    section = ""
    for page_no, text in enumerate(pages, start=1):
        buffer: list[str] = []
        buffer_section = section
        count = 0
        paragraph: list[str] = []
        prev = ""
        for line in text.split("\n") + [""]:
            # A heading starts after a blank line or a finished sentence; otherwise a short
            # capitalised line is most likely a sentence that wrapped.
            heading = is_heading(line.strip()) and (not prev.strip() or bool(re.search(r"[.!?:]$", prev.strip())))
            prev = line
            if not line.strip() or heading:
                # End of a paragraph: split it into sentences and pack them into passages.
                for sentence in sentences(" ".join(paragraph)):
                    n = len(sentence.split())
                    if count and count + n > MAX_WORDS:
                        emit(page_no, buffer_section, buffer)
                        buffer, count = [], 0
                    if not buffer:
                        buffer_section = section
                    buffer.append(sentence)
                    count += n
                    if count >= TARGET_WORDS:
                        emit(page_no, buffer_section, buffer)
                        buffer, count = [], 0
                paragraph = []
                if line.strip():
                    emit(page_no, buffer_section, buffer)
                    buffer, count = [], 0
                    section = line.strip()
                continue
            paragraph.append(line.strip())
        emit(page_no, buffer_section, buffer)
    return passages
