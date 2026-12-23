# Lectern: Upwork portfolio entry

## Project title (≤70)
AI Document Q&A with Page Citations: Python FastAPI + Next.js

## Your role (≤100)
Full-stack developer: Python RAG API (FastAPI), retrieval, citations, Fluent UI front end, testing

## Project description (≤600)
A document assistant that answers questions from a business's own PDFs and shows the page each answer came from. A Python FastAPI service reads PDFs, splits them into page-bound passages and ranks them with BM25. It answers only when the documents cover the question, and says so plainly when they don't. Answers are quoted word for word, or written by Claude with the API's citations feature. Uploads are never stored. Includes a library view of every passage and an insights page listing what the documents fail to answer.

## Skills (5)
1. Python
2. FastAPI
3. Artificial Intelligence
4. Retrieval Augmented Generation
5. Next.js

## Shorter description (≤300)
Ask a business's own PDFs questions in plain English and get answers with page citations. Python FastAPI does the reading, retrieval and grounding; it says “not in these documents” instead of guessing, and stores nothing.

## Links
- Live: https://lectern-document-assistant.vercel.app
- API docs: https://lectern-document-assistant-api.vercel.app/docs
- Code: https://github.com/boolean-works/lectern-document-assistant

## Images (1600×1200, upload in this order)
1. 01-cover.png: overview
2. 02-answer.png: every answer comes with its page
3. 03-source.png: a citation opened at its source
4. 04-not-found.png: it says when it doesn't know
5. 05-library.png: every passage a document was split into
6. 06-insights.png: the questions the documents can't answer
7. 07-mobile.png: the phone layouts

Note: Lectern is a Boolean Works product. The three sample documents describe fictional businesses and were written for this demo; every page says so.
