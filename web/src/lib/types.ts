/** Mirrors the Python API's models (api/app/models.py). */
export interface Passage { id: string; doc_id: string; page: number; section: string; text: string }
export interface Doc { id: string; name: string; pages: number; sample: boolean; passages: Passage[] }
export interface SampleInfo { id: string; name: string; pages: number; passages: number; description: string; pdf: string }
export interface Citation { n: number; passage_id: string; doc_id: string; doc_name: string; page: number; section: string; quote: string }
export type Mode = "model" | "quoted" | "not_found"
export interface AskResponse {
  mode: Mode
  answer: string
  citations: Citation[]
  retrieval: { passage_id: string; doc_id: string; page: number; score: number }[]
  notice: string | null
}

/** An uploaded document as kept in this browser. The PDF itself is stored separately. */
export interface Uploaded { doc: Doc; addedAt: string; bytes: number }

/** One question and its answer, for the conversation and the insights page. */
export interface Exchange { id: string; question: string; at: string; docIds: string[]; response: AskResponse }
