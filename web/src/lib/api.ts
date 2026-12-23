import type { AskResponse, Doc, SampleInfo } from "./types"

async function readError(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { detail?: unknown } | null
  if (body && typeof body.detail === "string") return body.detail
  if (res.status === 429) return "Too many requests from your connection. Try again in a few minutes."
  return `The server answered ${res.status}.`
}

export async function getSamples(): Promise<SampleInfo[]> {
  const res = await fetch("/api/samples")
  if (!res.ok) throw new Error(await readError(res))
  return res.json()
}

export async function ask(question: string, sampleIds: string[], documents: Doc[]): Promise<AskResponse> {
  const res = await fetch("/api/ask", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question, sample_ids: sampleIds, documents }),
  })
  if (!res.ok) throw new Error(await readError(res))
  return res.json()
}

export async function ingest(file: File): Promise<Doc> {
  const form = new FormData()
  form.append("file", file)
  const res = await fetch("/api/ingest", { method: "POST", body: form })
  if (!res.ok) throw new Error(await readError(res))
  return res.json()
}
