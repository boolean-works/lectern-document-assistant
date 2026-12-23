"use client"

import { useRouter } from "next/navigation"
import { Badge, Button, Spinner } from "@fluentui/react-components"
import { ChatSparkle20Regular, Delete20Regular, Open20Regular } from "@fluentui/react-icons"
import { Passages } from "@/components/passages"
import { pdfUrl, removeUploaded, setSelection, useUploaded } from "@/lib/store"
import type { Doc } from "@/lib/types"

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })
const kb = (n: number) => (n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)

export function LibraryApp({ samples }: { samples: Doc[] }) {
  const uploaded = useUploaded()
  const router = useRouter()
  const askAbout = (id: string) => {
    setSelection([id])
    router.push("/ask")
  }
  const open = async (doc: Doc) => {
    const url = doc.sample ? `/api/samples/${doc.id}.pdf` : await pdfUrl(doc.id)
    if (url) window.open(url, "_blank", "noopener")
  }

  const rows: { doc: Doc; source: string; meta: string }[] = [
    ...(uploaded ?? []).map((u) => ({ doc: u.doc, source: "Yours", meta: `Added ${DATE.format(new Date(u.addedAt))} · ${kb(u.bytes)}` })),
    ...samples.map((d) => ({ doc: d, source: "Sample", meta: "Fictional business, written for this demo" })),
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12">
      {uploaded === null && <Spinner size="tiny" label="Reading your documents…" labelPosition="after" className="mb-4 justify-start" />}
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {rows.map(({ doc, source, meta }) => (
          <li key={doc.id} className="rounded-lg border border-rule bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="break-words text-xl">{doc.name}</h2>
                  <Badge appearance="tint" color={source === "Yours" ? "brand" : "informative"}>{source}</Badge>
                </div>
                <p className="mt-1 text-sm text-ink-soft">
                  {doc.pages} pages · {doc.passages.length} passages · {meta}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button appearance="primary" icon={<ChatSparkle20Regular />} onClick={() => askAbout(doc.id)}>Ask about it</Button>
                <Button appearance="secondary" icon={<Open20Regular />} onClick={() => void open(doc)}>Open PDF</Button>
                {source === "Yours" && (
                  <Button appearance="subtle" icon={<Delete20Regular />} onClick={() => void removeUploaded(doc.id)}>Remove</Button>
                )}
              </div>
            </div>
            <div className="mt-3">
              <Passages doc={doc} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
