# Lectern

**Live:** https://lectern-document-assistant.vercel.app · **API:** https://lectern-document-assistant-api.vercel.app/docs

![Lectern](web/screenshots/cover.png)

## What it does

Lectern answers questions from your own documents and shows the page each answer came from. Upload PDFs — handbooks, policies, contracts, manuals — ask in plain English, and every answer carries citations you can open. When the documents don't cover a question, it says so instead of guessing.

- **Page-level citations.** Documents are split into short passages that never cross a page, so every citation is one page. Tap one to read the exact passage, its section and page, and open the PDF at that page.
- **Says "not in these documents".** A question is only answered if the best-matching passage covers what the question hinges on, with words weighted by how informative they are. "Can I bring my dog to the dentist?" matches *dentist*, but nothing mentions dogs, so the answer is that the documents don't cover it.
- **Quoted or written, always labelled.** Without an AI model the answer is the strongest sentences, quoted word for word. With `ANTHROPIC_API_KEY` set, Claude writes the answer from the retrieved passages using the API's citations feature, so each claim points at a passage. Either way the label says which.
- **Answers the question that was asked.** "How long are run logs kept?" prefers a sentence containing a duration; "How much is a crown?" one containing a price.
- **Explainable retrieval.** Every answer has a "Why these sources?" panel with the BM25 score of each passage considered.
- **Library and insights.** See every passage a document was split into; see which questions nothing answered — the gaps worth writing up next — and which pages do the most work.
- **Private by design.** An upload is read and handed straight back as passages; nothing is stored on the server. Documents and questions stay in the visitor's browser (IndexedDB and localStorage).
- **Testable like any assistant.** `POST /api/chat` takes the common `{"messages":[{"role","content"}]}` shape, so a test harness such as [Plumbline](https://plumbline-ai-agent-testing.vercel.app) can check its answers.

Three sample documents ship with it — a dental practice's patient guide, a letting agent's tenant handbook and a SaaS data processing addendum. The businesses are fictional and the documents were written for this demo; every page says so.

## Screens

| | |
|---|---|
| ![Answers with citations](web/screenshots/desktop-ask-answer.png) | ![A citation opened](web/screenshots/desktop-ask-drawer.png) |
| ![Not in these documents](web/screenshots/desktop-ask-not-found.png) | ![Library passages](web/screenshots/desktop-library-passages.png) |
| ![Uploaded PDF](web/screenshots/desktop-ask-upload.png) | ![Insights](web/screenshots/desktop-insights.png) |

Mobile: [home](web/screenshots/mobile-home.png) · [ask](web/screenshots/mobile-ask.png) · [library](web/screenshots/mobile-library.png) · [insights](web/screenshots/mobile-insights.png) — and a [21-second walkthrough](web/screenshots/walkthrough.mp4).

## Stack

**API (`api/`) — Python 3.12**
- FastAPI and pydantic v2; `pypdf` for text extraction
- Passage chunking, BM25 retrieval and the answerability rule written out in full (`app/chunk.py`, `app/search.py`, `app/answer.py`) — no vector database, no embedding key
- `anthropic` SDK with document citations, `claude-opus-5-5` at low effort, server-side refusal fallback
- pytest (63 tests, including a calibration set of in-scope and out-of-scope questions run against the full library and each document alone), ruff
- Deployed on Vercel's Python runtime

**Web (`web/`) — Next.js 16.5, React 19.3, TypeScript strict**
- Fluent UI v9 with a custom oxblood brand ramp, server-rendered through Griffel; Tailwind CSS v4 utilities only (no preflight)
- Literata for reading text; `idb-keyval` for uploads in IndexedDB
- `/api/*` is proxied to the Python service, so the browser never deals with CORS
- Playwright (12 tests, desktop and mobile), run locally and against production

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Ask · Library · Insights]
    IDB[(IndexedDB: uploaded passages + PDFs)]
    LS[(localStorage: questions, selection)]
    UI <--> IDB
    UI <--> LS
  end
  subgraph Web on Vercel
    NX[Next.js pages]
    RW[/api/* rewrite/]
  end
  subgraph API on Vercel Python
    ING[POST /ingest: pypdf → passages]
    ASK[POST /ask · POST /chat]
    BM[BM25 + answerability]
    CL[Claude with citations, optional]
    QT[Exact quotes]
    SMP[(3 sample PDFs, chunked at start-up)]
  end
  UI --> NX
  UI -- upload · question + passages --> RW --> ING
  RW --> ASK --> BM
  BM -- answerable --> CL
  BM -- no key / model unavailable --> QT
  SMP --> BM
```

- **Stateless API.** `/ingest` returns a document's passages and keeps nothing. `/ask` receives the question, the ids of the samples to search and any uploaded documents' passages, and searches them in that request.
- **One passage, one page.** `chunk.py` splits each page into sentences, packs them into ~110-word passages and carries the nearest heading along as context. Wrapped lines aren't mistaken for headings: a heading must follow a blank line or a finished sentence.
- **Answerability.** The best passage must reach a minimal BM25 score and cover at least 58% of the question's meaning, with each word weighted by its IDF. A word the library has never seen counts for 1.5× its rarest known word, and question-framing words (*tell*, *explain*, *how long*) are ignored. The threshold was calibrated on 18 answerable and 8 unanswerable questions, tested on the whole library and on each document alone.
- **The model path.** The top six passages go to Claude as plain-text `document` blocks with `citations: {enabled: true}` — the documented pattern for RAG chunks — and the cited text blocks are rebuilt into an answer with `[n]` markers. An uncited answer is treated as "not in these documents". A refusal, rate limit or outage falls back to quoting, with a notice.

## Run

```bash
# API
cd api
uv sync
uv run pytest
uv run fastapi dev app/main.py          # http://localhost:8000/docs

# Web (in another terminal)
cd web
pnpm install
LECTERN_API_URL=http://localhost:8000 pnpm dev
pnpm build && pnpm test:e2e             # Playwright against a local production build
BASE_URL=https://lectern-document-assistant.vercel.app pnpm test:e2e
pnpm record                             # re-record the landing page's example answers
pnpm shots                              # screenshots, walkthrough, covers
```

## Environment

| Variable | Where | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | API | Turns on written answers with citations. Without it, answers are exact quotes. |
| `LECTERN_MODEL` | API | Model for written answers, default `claude-opus-5-5`. |
| `LECTERN_API_URL` | Web | The Python API's URL, default the production deployment. |

## Lighthouse

Mobile, measured on the live site:

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| `/` | 100 | 100 | 100 | 100 |
| `/ask` | 99 | 100 | 100 | 100 |
| `/library` | 100 | 100 | 100 | 100 |
| `/insights` | 100 | 100 | 100 | 100 |

## Limits, stated plainly

- **The Claude path is unverified against the real API.** No key was available on the build machine. Its request shape follows the documented citations pattern, and its response parsing is tested against the SDK's own `BetaMessage` type (`tests/test_model_parsing.py`), but no live model answer has been produced.
- **Retrieval is keyword-based.** BM25 finds passages that share words with the question. A paraphrase that uses none of the document's words ("Is my data kept abroad?" against "stored in the European Union") can be missed and reported as not covered. Embedding search is the natural next step and would slot in beside `search.py`.
- **Scanned PDFs aren't read.** There's no OCR; a PDF without a text layer is refused with that reason.
- **Limits:** 4 MB and 80 pages per upload (Vercel's request body limit is 4.5 MB), 600,000 characters searched per question, 60 questions an hour per address and 25 written answers a day. Rate limits are kept in memory per serverless instance.
- **No accounts.** Uploads and history live in one browser; there's no shared team library.

## Image credits

No photographs are used. The logo and covers were drawn for this project. Literata is used under the SIL Open Font License.

---

Built by Boolean Works — [booleanworks.com](https://booleanworks.com) — available for projects like this.
