"use client"

import { useMemo, useRef, useState } from "react"
import {
  Accordion, AccordionHeader, AccordionItem, AccordionPanel, Badge, Button, Checkbox, DrawerBody, DrawerHeader,
  DrawerHeaderTitle, MessageBar, MessageBarBody, OverlayDrawer, Spinner, Textarea,
} from "@fluentui/react-components"
import { ArrowUpload20Regular, Delete20Regular, Dismiss24Regular, Open16Regular, Send20Filled } from "@fluentui/react-icons"
import { ask, ingest } from "@/lib/api"
import { addExchange, addUploaded, clearLog, pdfUrl, removeUploaded, setSelection, useLog, useSelection, useUploaded } from "@/lib/store"
import type { AskResponse, Citation, Exchange, SampleInfo } from "@/lib/types"

/** Questions checked against the live API, three per sample plus one it can't answer. */
const SUGGESTED: Record<string, string[]> = {
  "northbridge-patient-guide": [
    "What does a new patient examination cost?",
    "What happens if I miss an appointment?",
    "What happens in a dental emergency out of hours?",
  ],
  "brassbridge-tenant-handbook": ["How much is the holding deposit?", "How quickly are emergency repairs fixed?", "Can I keep a pet?"],
  "formwire-data-processing": ["How fast will you tell us about a data breach?", "Where is customer data stored?", "Who are the sub-processors?"],
}
const UNANSWERABLE = "Do you offer laser eye surgery?"
const MAX_BYTES = 4 * 1024 * 1024

const MODE: Record<AskResponse["mode"], { label: string; color: "brand" | "informative" | "warning" }> = {
  model: { label: "Written from your documents", color: "brand" },
  quoted: { label: "Quoted from your documents", color: "informative" },
  not_found: { label: "Not in these documents", color: "warning" },
}

export function AskApp({ samples }: { samples: SampleInfo[] }) {
  const uploaded = useUploaded()
  const saved = useSelection()
  const log = useLog()
  const [question, setQuestion] = useState("")
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [source, setSource] = useState<Citation | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const thread = useRef<HTMLDivElement>(null)

  const selected = useMemo(() => new Set(saved ?? samples.map((s) => s.id)), [saved, samples])
  const toggle = (id: string, on: boolean) => {
    const next = new Set(selected)
    if (on) next.add(id)
    else next.delete(id)
    setSelection([...next])
  }
  const sampleIds = samples.filter((s) => selected.has(s.id)).map((s) => s.id)
  const uploadedOn = (uploaded ?? []).filter((u) => selected.has(u.doc.id))
  const nothingSelected = sampleIds.length + uploadedOn.length === 0
  const exchanges = [...(log ?? [])].reverse()
  const names = new Map<string, string>([...samples.map((s) => [s.id, s.name] as const), ...(uploaded ?? []).map((u) => [u.doc.id, u.doc.name] as const)])
  const suggestions = [...sampleIds.flatMap((id) => SUGGESTED[id] ?? []).slice(0, 4), ...(sampleIds.length ? [UNANSWERABLE] : [])]

  async function submit(text: string) {
    const q = text.trim()
    if (q.length < 2 || busy || nothingSelected) return
    setBusy(true)
    setError(null)
    try {
      const response = await ask(q, sampleIds, uploadedOn.map((u) => u.doc))
      const x: Exchange = { id: crypto.randomUUID(), question: q, at: new Date().toISOString(), docIds: [...sampleIds, ...uploadedOn.map((u) => u.doc.id)], response }
      addExchange(x)
      setQuestion("")
      requestAnimationFrame(() => thread.current?.lastElementChild?.scrollIntoView({ behavior: "smooth", block: "start" }))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.")
    } finally {
      setBusy(false)
    }
  }

  async function upload(file: File) {
    setError(null)
    if (file.size > MAX_BYTES) return setError("That file is over 4 MB. Split or compress it and try again.")
    setUploading(true)
    try {
      const doc = await ingest(file)
      await addUploaded({ doc, addedAt: new Date().toISOString(), bytes: file.size }, file)
      setSelection([...selected, doc.id])
    } catch (e) {
      setError(e instanceof Error ? e.message : "That PDF couldn't be read.")
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ""
    }
  }

  async function openSource(c: Citation) {
    const sample = samples.find((s) => s.id === c.doc_id)
    const url = sample ? `/api${sample.pdf}` : await pdfUrl(c.doc_id)
    if (url) window.open(`${url}#page=${c.page}`, "_blank", "noopener")
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-12 lg:grid-cols-[300px_minmax(0,1fr)]">
      {/* ------------------------------------------------------------ library */}
      <aside aria-labelledby="lib-title" className="lg:sticky lg:top-6 lg:self-start">
        <h2 id="lib-title" className="text-lg">Documents</h2>
        <p className="mt-1 text-sm text-ink-soft">Lectern answers only from the ones ticked.</p>
        <ul className="mt-4 flex list-none flex-col gap-1 p-0">
          {samples.map((s) => (
            <li key={s.id} className="rounded-md bg-white/70 px-2 py-1">
              <Checkbox
                checked={selected.has(s.id)}
                onChange={(_, d) => toggle(s.id, Boolean(d.checked))}
                label={
                  <span>
                    <span className="block text-[14px] font-semibold">{s.name}</span>
                    <span className="block text-xs text-ink-soft">Sample · {s.pages} pages</span>
                  </span>
                }
              />
            </li>
          ))}
          {(uploaded ?? []).map((u) => (
            <li key={u.doc.id} className="flex items-start gap-1 rounded-md bg-white/70 px-2 py-1">
              <Checkbox
                className="min-w-0 flex-1"
                checked={selected.has(u.doc.id)}
                onChange={(_, d) => toggle(u.doc.id, Boolean(d.checked))}
                label={
                  <span className="min-w-0">
                    <span className="block break-words text-[14px] font-semibold">{u.doc.name}</span>
                    <span className="block text-xs text-ink-soft">Yours · {u.doc.pages} pages</span>
                  </span>
                }
              />
              <Button appearance="subtle" icon={<Delete20Regular />} aria-label={`Remove ${u.doc.name}`} onClick={() => void removeUploaded(u.doc.id)} />
            </li>
          ))}
        </ul>
        <input
          ref={fileInput}
          type="file"
          accept="application/pdf"
          className="sr-only"
          aria-label="Upload a PDF"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void upload(f)
          }}
        />
        <Button className="mt-4" appearance="secondary" icon={uploading ? <Spinner size="tiny" /> : <ArrowUpload20Regular />} disabled={uploading} onClick={() => fileInput.current?.click()}>
          {uploading ? "Reading the PDF…" : "Upload a PDF"}
        </Button>
        <p className="mt-2 text-xs text-ink-soft">Up to 4 MB and 80 pages, with a text layer. Kept in this browser only.</p>
      </aside>

      {/* ------------------------------------------------------- conversation */}
      <section aria-labelledby="convo-title" className="min-h-[26rem] min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="convo-title" className="text-lg">Conversation</h2>
          {exchanges.length > 0 && <Button appearance="transparent" size="small" onClick={clearLog}>Clear</Button>}
        </div>

        {log !== null && exchanges.length === 0 && (
          <div className="mt-4 rounded-lg border border-rule bg-white/70 p-5">
            <p className="text-[15px]">Ask anything the ticked documents might answer. Try one of these:</p>
            <ul className="mt-3 flex list-none flex-wrap gap-2 p-0">
              {suggestions.map((s) => (
                <li key={s}>
                  <Button appearance="outline" size="small" shape="circular" onClick={() => void submit(s)} disabled={busy}>
                    {s}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div ref={thread} className="mt-4 flex flex-col gap-6" aria-live="polite">
          {exchanges.map((x) => <ExchangeView key={x.id} x={x} names={names} onSource={setSource} />)}
        </div>

        {busy && (
          <div className="mt-6"><Spinner size="small" label="Reading the documents…" labelPosition="after" /></div>
        )}
        {error && (
          <MessageBar intent="error" className="mt-4"><MessageBarBody>{error}</MessageBarBody></MessageBar>
        )}

        <form
          className="mt-6 flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void submit(question)
          }}
        >
          <Textarea
            className="min-w-0 flex-1"
            resize="vertical"
            value={question}
            maxLength={500}
            placeholder={nothingSelected ? "Tick a document first" : "Ask a question about these documents"}
            aria-label="Your question"
            disabled={nothingSelected}
            onChange={(_, d) => setQuestion(d.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                void submit(question)
              }
            }}
          />
          <Button type="submit" appearance="primary" icon={<Send20Filled />} disabled={busy || nothingSelected || question.trim().length < 2}>
            Ask
          </Button>
        </form>
      </section>

      {/* Mounted only while open: a closed modal drawer still makes Fluent's focus manager
          put focus guards around the whole page. */}
      {source && (
      <OverlayDrawer position="end" open onOpenChange={(_, d) => !d.open && setSource(null)} size="medium">
        <DrawerHeader>
          <DrawerHeaderTitle action={<Button appearance="subtle" aria-label="Close" icon={<Dismiss24Regular />} onClick={() => setSource(null)} />}>
            Source {source ? `[${source.n}]` : ""}
          </DrawerHeaderTitle>
        </DrawerHeader>
        <DrawerBody>
          {(
            <div className="flex flex-col gap-4">
              <div>
                <p className="font-semibold">{source.doc_name}</p>
                <p className="text-sm text-ink-soft">Page {source.page}{source.section ? ` · ${source.section}` : ""}</p>
              </div>
              <blockquote className="m-0 border-l-4 border-ox bg-paper px-4 py-3 font-reading text-[17px] leading-relaxed">
                {source.quote}
              </blockquote>
              <Button appearance="primary" icon={<Open16Regular />} onClick={() => void openSource(source)}>
                Open the PDF at page {source.page}
              </Button>
            </div>
          )}
        </DrawerBody>
      </OverlayDrawer>
      )}
    </div>
  )
}

/** An answer with its [n] markers turned into buttons that open the source. */
function AnswerText({ text, citations, onSource }: { text: string; citations: Citation[]; onSource: (c: Citation) => void }) {
  const parts = text.split(/(\[\d+\])/g)
  return (
    <p className="whitespace-pre-line font-reading text-[17px] leading-relaxed">
      {parts.map((part, i) => {
        const m = /^\[(\d+)\]$/.exec(part)
        const c = m ? citations.find((x) => x.n === Number(m[1])) : undefined
        if (!c) return <span key={i}>{part}</span>
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSource(c)}
            className="mx-0.5 inline-flex min-h-6 min-w-6 cursor-pointer items-center justify-center rounded border-0 bg-ox-soft px-1.5 align-super text-[11px] font-semibold text-ox"
            aria-label={`Source ${c.n}: ${c.doc_name}, page ${c.page}`}
          >
            {c.n}
          </button>
        )
      })}
    </p>
  )
}

function ExchangeView({ x, names, onSource }: { x: Exchange; names: Map<string, string>; onSource: (c: Citation) => void }) {
  const r = x.response
  const mode = MODE[r.mode]
  return (
    <article className="flex flex-col gap-3">
      <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-ink px-4 py-2.5 text-[15px] text-white">{x.question}</p>
      <div className="rounded-lg border border-rule bg-white p-5">
        <Badge appearance="tint" color={mode.color} className="mb-3">{mode.label}</Badge>
        <AnswerText text={r.answer} citations={r.citations} onSource={onSource} />
        {r.notice && <p className="mt-3 text-sm text-ink-soft">{r.notice}</p>}
        {r.citations.length > 0 && (
          <ol className="mt-4 flex list-none flex-col gap-1 border-t border-rule p-0 pt-3">
            {r.citations.map((c) => (
              <li key={c.n}>
                <button
                  type="button"
                  onClick={() => onSource(c)}
                  className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md border-0 bg-transparent px-2 text-left text-sm hover:bg-paper"
                >
                  <span className="inline-flex size-6 shrink-0 items-center justify-center rounded bg-ox-soft text-xs font-semibold text-ox">{c.n}</span>
                  <span className="min-w-0">
                    <span className="font-semibold">{c.doc_name}</span>
                    <span className="text-ink-soft"> · page {c.page}{c.section ? ` · ${c.section}` : ""}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
        {r.retrieval.length > 0 && (
          <Accordion collapsible className="mt-2">
            <AccordionItem value="why">
              <AccordionHeader size="small">Why these sources?</AccordionHeader>
              <AccordionPanel>
                <p className="mb-2 text-sm text-ink-soft">
                  The passages that best matched the question, by BM25 score. {r.mode === "not_found" && "None matched enough of the question to answer it."}
                </p>
                <ul className="m-0 list-none p-0 text-sm">
                  {r.retrieval.map((h) => (
                    <li key={h.passage_id} className="flex justify-between gap-3 border-b border-rule py-1 last:border-0">
                      <span className="min-w-0 truncate">{names.get(h.doc_id) ?? "A removed document"} · page {h.page}</span>
                      <span className="tabular-nums text-ink-soft">{h.score.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              </AccordionPanel>
            </AccordionItem>
          </Accordion>
        )}
      </div>
    </article>
  )
}
