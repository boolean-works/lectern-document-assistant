"""BM25 over passages, written out in full so every score can be explained.

No embedding model is needed: the ranking is deterministic, runs anywhere,
and the same question always finds the same passages."""

import math
import re
from collections import Counter
from dataclasses import dataclass

from .models import Passage

K1 = 1.5
B = 0.75

STOP = frozenset(  # A word list reads better as prose than as a list literal.
    """a about above after again all am an and any are as at be because been before being below between both but by
    can could did do does doing down during each few for from further had has have having he her here hers him his how
    i if in into is it its itself just me more most my no nor not of off on once only or other our out over own same
    she should so some such than that the their them then there these they this those through to too under until up
    very was we us were what when where which while who whom why will with would you your yours yourself please
    know want need get got
    quickly quick fast soon long much many often happen happens kept keep fix fixed allow allowed possible able
    mean means way ways
    tell say explain describe find show let like ask wonder wondering info information detail details""".split()  # noqa: SIM905
)


def stem(word: str) -> str:
    if word.endswith("'s"):
        word = word[:-2]
    for suffix, repl, min_len in (("ies", "y", 5), ("ing", "", 6), ("ed", "", 5), ("es", "", 5), ("s", "", 4)):
        if word.endswith(suffix) and len(word) >= min_len and not word.endswith("ss"):
            word = word[: len(word) - len(suffix)] + repl
            break
    # close/closed, store/stored, change/changes all meet at the same stem.
    if word.endswith("e") and len(word) >= 5:
        word = word[:-1]
    return word


def tokens(text: str) -> list[str]:
    words = re.findall(r"£?\d+(?:[.,]\d+)?|[a-z][a-z']*", text.lower().replace("’", "'"))
    words = [w[:-2] if w.endswith("'s") else w.rstrip("'") for w in words]
    return [stem(w) for w in words if w not in STOP and len(w) > 1]


@dataclass(frozen=True)
class Hit:
    passage: Passage
    score: float
    matched: frozenset[str]


class Index:
    def __init__(self, passages: list[Passage]) -> None:
        self.passages = passages
        # The section heading is searched too: "Cancellations" should find the cancellation paragraph.
        self.docs = [Counter(tokens(f"{p.section} {p.section} {p.text}")) for p in passages]
        self.lengths = [sum(d.values()) for d in self.docs]
        self.avg = (sum(self.lengths) / len(self.lengths)) if self.lengths else 1.0
        df: Counter[str] = Counter()
        for d in self.docs:
            df.update(d.keys())
        n = len(passages)
        self.idf = {t: math.log(1 + (n - f + 0.5) / (f + 0.5)) for t, f in df.items()}

    def search(self, query: str, k: int = 6) -> list[Hit]:
        terms = set(tokens(query))
        scored: list[Hit] = []
        for p, d, length in zip(self.passages, self.docs, self.lengths, strict=True):
            s = 0.0
            matched = set()
            for t in terms:
                tf = d.get(t, 0)
                if not tf:
                    continue
                matched.add(t)
                s += self.idf[t] * tf * (K1 + 1) / (tf + K1 * (1 - B + B * length / self.avg))
            if s > 0:
                scored.append(Hit(p, s, frozenset(matched)))
        scored.sort(key=lambda h: h.score, reverse=True)
        return scored[:k]

    def query_terms(self, query: str) -> set[str]:
        return set(tokens(query))

    def weight(self, term: str) -> float:
        """How much a query word matters. A word the library has never seen counts for more
        than its rarest known word: if the question hinges on it, the library can't answer."""
        return self.idf.get(term, 1.5 * max(self.idf.values(), default=1.0))

    def coverage(self, hit: Hit, terms: set[str]) -> float:
        total = sum(self.weight(t) for t in terms)
        return sum(self.weight(t) for t in hit.matched) / total if total else 0.0
