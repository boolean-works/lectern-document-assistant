"use client"

import Link from "next/link"
import { Button, Spinner } from "@fluentui/react-components"
import { clearLog, useLog } from "@/lib/store"

const TIME = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-rule bg-white p-4">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 font-reading text-[2rem] leading-none">{value}</p>
    </div>
  )
}

export function InsightsApp() {
  const log = useLog()
  if (log === null) return <div className="mx-auto max-w-6xl px-4 pb-12"><Spinner size="tiny" /></div>
  if (log.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 pb-12">
        <div className="rounded-lg border border-rule bg-white p-6">
          <h2 className="text-xl">Nothing asked yet</h2>
          <p className="mt-2 text-ink-soft">
            Questions you ask on the <Link href="/ask" className="text-ox underline underline-offset-2">Ask page</Link> appear here, with the
            ones the documents couldn&apos;t answer listed first.
          </p>
        </div>
      </div>
    )
  }

  const gaps = log.filter((x) => x.response.mode === "not_found")
  const answered = log.length - gaps.length
  const pages = new Map<string, { doc: string; page: number; count: number }>()
  for (const x of log) {
    for (const c of x.response.citations) {
      const key = `${c.doc_id}:${c.page}`
      const hit = pages.get(key) ?? { doc: c.doc_name, page: c.page, count: 0 }
      hit.count += 1
      pages.set(key, hit)
    }
  }
  const topPages = [...pages.values()].sort((a, b) => b.count - a.count).slice(0, 8)

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Questions asked" value={log.length} />
        <Tile label="Answered with a page" value={answered} />
        <Tile label="Not in the documents" value={gaps.length} />
        <Tile label="Pages cited" value={pages.size} />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="gaps">
          <h2 id="gaps" className="text-xl">What your documents don&apos;t cover</h2>
          <p className="mt-1 text-sm text-ink-soft">Questions people asked that no document answered: the gaps worth writing up next.</p>
          {gaps.length === 0 ? (
            <p className="mt-4 text-ink-soft">Every question so far was answered from a page.</p>
          ) : (
            <ul className="mt-4 flex list-none flex-col gap-2 p-0">
              {gaps.map((x) => (
                <li key={x.id} className="rounded-md border border-rule bg-white px-4 py-3">
                  <p>{x.question}</p>
                  <p className="mt-1 text-xs text-ink-soft">{TIME.format(new Date(x.at))}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="pages">
          <h2 id="pages" className="text-xl">Most-cited pages</h2>
          <p className="mt-1 text-sm text-ink-soft">The pages doing the most work. Keep these accurate first.</p>
          <ol className="mt-4 flex list-none flex-col gap-2 p-0">
            {topPages.map((p) => (
              <li key={`${p.doc}:${p.page}`} className="flex items-center justify-between gap-3 rounded-md border border-rule bg-white px-4 py-3">
                <span className="min-w-0"><span className="font-semibold">{p.doc}</span><span className="text-ink-soft"> · page {p.page}</span></span>
                <span className="shrink-0 tabular-nums text-ink-soft">{p.count}×</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section aria-labelledby="all" className="mt-10">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="all" className="text-xl">Every question</h2>
          <Button appearance="subtle" size="small" onClick={clearLog}>Clear history</Button>
        </div>
        <ul className="mt-4 flex list-none flex-col gap-1 p-0">
          {log.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-4 border-b border-rule py-2 text-sm">
              <span>{x.question}</span>
              <span className="text-ink-soft">
                {x.response.mode === "not_found" ? "Not in the documents" : `${x.response.citations.length} source${x.response.citations.length === 1 ? "" : "s"}`} ·{" "}
                {TIME.format(new Date(x.at))}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-ink-soft">Kept in this browser only.</p>
      </section>
    </div>
  )
}
