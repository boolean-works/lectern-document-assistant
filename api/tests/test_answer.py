"""Calibration of "can the library answer this?" against the sample documents,
plus checks that quoted answers carry the right facts and the right pages."""

import pytest

from app.answer import answer
from app.samples import sample_documents

DOCS = sample_documents()
PASSAGES = [p for d in DOCS.values() for p in d.passages]
NAMES = {d.id: d.name for d in DOCS.values()}

# (question, a phrase the quoted answer must contain, the document it must cite)
IN_SCOPE = [
    ("How much does a new patient examination cost?", "£65", "northbridge-patient-guide"),
    ("What is the fee if I miss an appointment?", "£25", "northbridge-patient-guide"),
    ("What happens in a dental emergency out of hours?", "NHS 111", "northbridge-patient-guide"),
    ("How long do you keep dental records?", "11 years", "northbridge-patient-guide"),
    ("How much is the holding deposit?", "one week's rent", "brassbridge-tenant-handbook"),
    ("How quickly are emergency repairs fixed?", "24 hours", "brassbridge-tenant-handbook"),
    ("Can I keep a pet?", "pet", "brassbridge-tenant-handbook"),
    ("How much notice do I need to give to end my tenancy?", "one month's written notice", "brassbridge-tenant-handbook"),
    ("How fast will you tell us about a data breach?", "48 hours", "formwire-data-processing"),
    ("Who are your sub-processors?", "Vercel", "formwire-data-processing"),
    ("How long are run logs kept?", "14 days", "formwire-data-processing"),
    ("Is the practice open on Saturdays?", "Saturday", "northbridge-patient-guide"),
    ("What income do I need to rent?", "30 times", "brassbridge-tenant-handbook"),
    ("Do you take cheques?", "cheques", "northbridge-patient-guide"),
    ("Is there step-free access?", "step-free", "northbridge-patient-guide"),
    ("Where is customer data stored?", "European Union", "formwire-data-processing"),
    ("What time do you close on Friday?", "5pm", "northbridge-patient-guide"),
    ("How much is a crown?", "£695", "northbridge-patient-guide"),
]

OUT_OF_SCOPE = [
    "What's the capital of France?",
    "Do you offer laser eye surgery?",
    "What is the weather tomorrow?",
    "How do I reset my router?",
    "Can I bring my dog to the dentist?",
    "What is the share price of Formwire?",
    "Do you do braces for adults?",
    "Can I pay in bitcoin?",
]


@pytest.mark.parametrize(("question", "phrase", "doc_id"), IN_SCOPE)
def test_in_scope_questions_are_answered_from_the_right_page(question: str, phrase: str, doc_id: str) -> None:
    out = answer(question, PASSAGES, NAMES, use_model=False)
    assert out.mode == "quoted", out.answer
    assert phrase.lower() in out.answer.lower()
    assert out.citations[0].doc_id == doc_id
    # Every citation's quote really is on the page it names.
    for c in out.citations:
        passage = next(p for p in PASSAGES if p.id == c.passage_id)
        assert c.quote in passage.text
        assert c.page == passage.page


@pytest.mark.parametrize(("question", "phrase", "doc_id"), IN_SCOPE)
def test_in_scope_questions_work_with_only_their_own_document(question: str, phrase: str, doc_id: str) -> None:
    """A smaller library changes which words are rare; the answer shouldn't depend on it."""
    out = answer(question, DOCS[doc_id].passages, NAMES, use_model=False)
    assert out.mode == "quoted", out.answer
    assert phrase.lower() in out.answer.lower()


@pytest.mark.parametrize("question", OUT_OF_SCOPE)
def test_out_of_scope_questions_say_so_instead_of_guessing(question: str) -> None:
    out = answer(question, PASSAGES, NAMES, use_model=False)
    assert out.mode == "not_found"
    assert out.citations == []


def test_quoted_answers_are_word_for_word() -> None:
    out = answer("How much is the holding deposit?", PASSAGES, NAMES, use_model=False)
    for c in out.citations:
        assert f"“{c.quote}” [{c.n}]" in out.answer


def test_without_a_key_the_model_path_is_never_taken(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    out = answer("Can I keep a pet?", PASSAGES, NAMES, use_model=True)
    assert out.mode == "quoted"
