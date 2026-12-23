import "server-only"
import { cacheLife } from "next/cache"
import type { Doc, SampleInfo } from "./types"

const API = process.env.LECTERN_API_URL ?? "https://lectern-document-assistant-api.vercel.app"

/** The sample list, read from the Python API and cached: it changes only when samples do. */
export async function loadSamples(): Promise<SampleInfo[]> {
  "use cache"
  cacheLife("hours")
  const res = await fetch(`${API}/samples`)
  if (!res.ok) throw new Error(`Couldn't load the samples (HTTP ${res.status}).`)
  return res.json()
}

/** A sample with all its passages, for the library's "how it was split" view. */
export async function loadSampleDoc(id: string): Promise<Doc> {
  "use cache"
  cacheLife("hours")
  const res = await fetch(`${API}/samples/${id}`)
  if (!res.ok) throw new Error(`Couldn't load ${id} (HTTP ${res.status}).`)
  return res.json()
}
