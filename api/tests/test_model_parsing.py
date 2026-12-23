"""The model path can't run without a key, so its parsing is checked against a
response built from the SDK's own BetaMessage type, shaped like the documented
citations output: cited text blocks carrying char_location citations."""

from types import SimpleNamespace

import pytest
from anthropic.types.beta import BetaMessage

from app import answer as answering
from app.samples import sample_documents

DOCS = sample_documents()
PASSAGES = [p for d in DOCS.values() for p in d.passages]
NAMES = {d.id: d.name for d in DOCS.values()}


def fake_response(blocks: list[dict], stop_reason: str = "end_turn") -> BetaMessage:
    return BetaMessage.model_validate(
        {
            "id": "msg_test",
            "type": "message",
            "role": "assistant",
            "model": "claude-opus-5-5",
            "content": blocks,
            "stop_reason": stop_reason,
            "stop_sequence": None,
            "usage": {"input_tokens": 1, "output_tokens": 1},
        }
    )


class Recorder:
    def __init__(self, response: BetaMessage) -> None:
        self.response = response
        self.kwargs: dict = {}
        self.beta = SimpleNamespace(messages=SimpleNamespace(create=self.create))

    def create(self, **kwargs):
        self.kwargs = kwargs
        return self.response


@pytest.fixture
def with_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test")


def cite(index: int, text: str) -> dict:
    return {
        "type": "char_location",
        "cited_text": text,
        "document_index": index,
        "document_title": "t",
        "start_char_index": 0,
        "end_char_index": len(text),
    }


def test_cited_blocks_become_numbered_markers(with_key: None, monkeypatch: pytest.MonkeyPatch) -> None:
    rec = Recorder(
        fake_response(
            [
                {"type": "text", "text": "The holding deposit is "},
                {"type": "text", "text": "one week's rent", "citations": [cite(0, "a holding deposit equal to one week's rent")]},
                {"type": "text", "text": ", taken off your first month's rent."},
            ]
        )
    )
    monkeypatch.setattr(answering, "_client", rec)
    out = answering.answer("How much is the holding deposit?", PASSAGES, NAMES, use_model=True)

    assert out.mode == "model"
    assert out.answer == "The holding deposit is one week's rent[1], taken off your first month's rent."
    assert out.citations[0].n == 1 and out.citations[0].doc_id == "brassbridge-tenant-handbook"

    # The request follows the documented RAG shape: one plain-text document per passage, citations on.
    sent = rec.kwargs["messages"][0]["content"]
    docs = [b for b in sent if b["type"] == "document"]
    assert docs and all(d["source"]["type"] == "text" and d["citations"] == {"enabled": True} for d in docs)
    assert sent[-1] == {"type": "text", "text": "How much is the holding deposit?"}
    assert rec.kwargs["output_config"] == {"effort": "low"} and rec.kwargs["fallbacks"] == "default"


def test_a_refusal_falls_back_to_quoting(with_key: None, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(answering, "_client", Recorder(fake_response([], stop_reason="refusal")))
    out = answering.answer("Can I keep a pet?", PASSAGES, NAMES, use_model=True)
    assert out.mode == "quoted" and out.notice


def test_an_uncited_model_answer_is_treated_as_not_found(with_key: None, monkeypatch: pytest.MonkeyPatch) -> None:
    rec = Recorder(fake_response([{"type": "text", "text": "The documents don't say."}]))
    monkeypatch.setattr(answering, "_client", rec)
    out = answering.answer("Can I keep a pet?", PASSAGES, NAMES, use_model=True)
    assert out.mode == "not_found" and out.citations == []
