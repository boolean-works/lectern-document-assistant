"use client"

import { useSyncExternalStore } from "react"
import { createStore, del, get, set } from "idb-keyval"
import type { Exchange, Uploaded } from "./types"

/**
 * Everything a visitor adds stays in their browser. Uploaded documents (their
 * passages, and the PDF so a citation can open the right page) live in
 * IndexedDB; the question log and the current selection in localStorage.
 */
const LOG_KEY = "lectern:log:v1"
const SELECTION_KEY = "lectern:selection:v1"
const MAX_LOG = 100
const idb = typeof indexedDB === "undefined" ? undefined : createStore("lectern", "files")

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
function subscribe(l: () => void) {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => {
    if (e.key === LOG_KEY || e.key === SELECTION_KEY) {
      json.clear()
      l()
    }
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(l)
    window.removeEventListener("storage", onStorage)
  }
}

/* ------------------------------- localStorage ------------------------------ */

const json = new Map<string, { raw: string | null; value: unknown }>()
function readJson<T>(key: string, fallback: T): T {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(key)
  } catch {
    return fallback
  }
  const hit = json.get(key)
  if (hit && hit.raw === raw) return hit.value as T
  let value = fallback
  try {
    value = raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    value = fallback
  }
  json.set(key, { raw, value })
  return value
}
function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or blocked: keep going for this visit.
  }
  json.delete(key)
  emit()
}

const NO_LOG: Exchange[] = []
export function useLog(): Exchange[] | null {
  return useSyncExternalStore(subscribe, () => readJson(LOG_KEY, NO_LOG), () => null)
}
export function addExchange(x: Exchange) {
  writeJson(LOG_KEY, [x, ...readJson(LOG_KEY, NO_LOG)].slice(0, MAX_LOG))
}
export function clearLog() {
  writeJson(LOG_KEY, [])
}

/** Which documents are switched on. Null means "never chosen": all samples on. */
export function useSelection(): string[] | null {
  return useSyncExternalStore(subscribe, () => readJson<string[] | null>(SELECTION_KEY, null), () => null)
}
export function setSelection(ids: string[]) {
  writeJson(SELECTION_KEY, ids)
}

/* -------------------------------- IndexedDB -------------------------------- */

let uploaded: Uploaded[] | null = null
let loading = false
async function loadUploaded() {
  if (loading || uploaded || !idb) return
  loading = true
  uploaded = ((await get<Uploaded[]>("docs", idb)) ?? []) as Uploaded[]
  loading = false
  emit()
}

/** Uploaded documents, or null until IndexedDB has been read. */
export function useUploaded(): Uploaded[] | null {
  return useSyncExternalStore(
    (l) => {
      void loadUploaded()
      return subscribe(l)
    },
    () => uploaded,
    () => null,
  )
}

export async function addUploaded(item: Uploaded, pdf: Blob) {
  if (!idb) return
  const list = [item, ...((await get<Uploaded[]>("docs", idb)) ?? [])]
  await set(`pdf:${item.doc.id}`, pdf, idb)
  await set("docs", list, idb)
  uploaded = list
  emit()
}

export async function removeUploaded(id: string) {
  if (!idb) return
  const list = ((await get<Uploaded[]>("docs", idb)) ?? []).filter((u) => u.doc.id !== id)
  await set("docs", list, idb)
  await del(`pdf:${id}`, idb)
  uploaded = list
  emit()
}

export async function pdfUrl(id: string): Promise<string | null> {
  if (!idb) return null
  const blob = await get<Blob>(`pdf:${id}`, idb)
  return blob ? URL.createObjectURL(blob) : null
}
