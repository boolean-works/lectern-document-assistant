from app.chunk import chunk_document, is_heading, sentences
from app.pdf import PdfProblem, read_pages, tidy
from app.samples import DIR, sample_documents
from app.search import Index, stem, tokens


def test_tidy_joins_hyphenated_words_and_spaces() -> None:
    assert tidy("main-\ntenance  is   due\n\n\n\nnow") == "maintenance is due\n\nnow"


def test_sentences_split_on_full_stops_before_capitals() -> None:
    assert sentences("Rent is due monthly. Pay by standing order. £30 fee applies.") == [
        "Rent is due monthly.",
        "Pay by standing order.",
        "£30 fee applies.",
    ]


def test_heading_detection() -> None:
    assert is_heading("Reporting repairs")
    assert not is_heading("Rent is due monthly in advance on the date shown.")
    assert not is_heading("and lasts 30 minutes")


def test_passages_never_cross_a_page_and_keep_their_section() -> None:
    pages = ["Fees\nA check-up costs £45. A filling costs £120.", "Hours\nWe open at 8am."]
    passages = chunk_document("d", pages)
    assert [(p.page, p.section) for p in passages] == [(1, "Fees"), (2, "Hours")]


def test_every_sample_reads_and_every_passage_has_a_page() -> None:
    for doc in sample_documents().values():
        assert doc.pages >= 2
        assert len(doc.passages) >= 8
        assert all(1 <= p.page <= doc.pages for p in doc.passages)


def test_a_pdf_without_text_is_refused_with_a_reason() -> None:
    blank = (DIR / "northbridge-patient-guide.pdf").read_bytes()[:400]  # truncated: unreadable
    try:
        read_pages(blank)
    except PdfProblem as problem:
        assert str(problem)
    else:
        raise AssertionError("expected a PdfProblem")


def test_stemming_and_stopwords() -> None:
    assert stem("repairs") == "repair" and stem("policies") == "policy" and stem("class") == "class"
    assert stem("close") == stem("closed") and stem("store") == stem("stored")
    assert tokens("What's the holding deposit?") == ["hold", "deposit"]


def test_search_ranks_the_section_that_matches() -> None:
    docs = sample_documents()
    idx = Index(docs["brassbridge-tenant-handbook"].passages)
    assert idx.search("emergency repairs")[0].passage.section == "Reporting repairs"
