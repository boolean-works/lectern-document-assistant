import Link from "next/link"
import recorded from "@/lib/recorded.json"
import type { AskResponse } from "@/lib/types"

/** Example answers are real: recorded from the live API by scripts/record.ts. */
const EX = recorded.exchanges as { question: string; response: AskResponse }[]
const RECORDED_ON = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(recorded.recordedAt))

function Example({ question, response }: { question: string; response: AskResponse }) {
  const c = response.citations[0]
  return (
    <div className="flex flex-col gap-3">
      <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-ink px-4 py-2.5 text-[15px] text-white">{question}</p>
      <div className="rounded-lg border border-rule bg-white p-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ox">
          {response.mode === "not_found" ? "Not in these documents" : "Quoted from your documents"}
        </p>
        <p className="whitespace-pre-line font-reading text-[17px] leading-relaxed">
          {response.answer.replace(/\s*\[\d+\]/g, "")}
        </p>
        {c && (
          <p className="mt-3 flex items-center gap-2 border-t border-rule pt-3 text-sm">
            <span className="inline-flex size-6 items-center justify-center rounded bg-ox-soft text-xs font-semibold text-ox">1</span>
            <span><span className="font-semibold">{c.doc_name}</span><span className="text-ink-soft"> · page {c.page}</span></span>
          </p>
        )}
      </div>
    </div>
  )
}

export default function Home() {
  const [deposit, emergency, breach, notFound] = EX
  return (
    <>
      <section className="border-b border-rule">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pt-20">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-ox">Ask your documents</p>
            <h1 className="mt-4 text-[2.5rem] leading-[1.08] sm:text-[3.25rem]">Answers from your own documents, with the page they came from.</h1>
            <p className="mt-6 max-w-[36rem] text-lg leading-relaxed text-ink-soft">
              Upload your handbooks, policies and contracts, then ask in plain English. Every answer points at the page it came from, and
              when the documents don&apos;t cover something, Lectern says so instead of making it up.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/ask" className="inline-flex min-h-11 items-center rounded-md bg-ox px-5 text-[15px] font-semibold text-white no-underline hover:bg-[#741722]">
                Try it with sample documents
              </Link>
              <Link href="/ask" className="inline-flex min-h-11 items-center rounded-md border border-ink/30 bg-white px-5 text-[15px] font-semibold no-underline hover:border-ink">
                Upload your own PDF
              </Link>
            </div>
            <p className="mt-6 text-sm text-ink-soft">No account. Your documents stay in your browser.</p>
          </div>
          <div aria-label="An example question and answer">
            <Example {...deposit} />
            <p className="mt-3 text-xs text-ink-soft">Recorded from the live service on {RECORDED_ON}. The sample businesses are fictional.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="checked" className="mx-auto max-w-6xl px-4 py-16">
        <h2 id="checked" className="text-[2rem] leading-tight">Built to be checked, not trusted</h2>
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div>
            <h3 className="text-xl">Every answer has a page</h3>
            <p className="mt-2 text-ink-soft">Tap a citation to read the exact passage, then open the PDF at that page. Nothing is paraphrased out of sight.</p>
          </div>
          <div>
            <h3 className="text-xl">It says when it doesn&apos;t know</h3>
            <p className="mt-2 text-ink-soft">
              If the question hinges on something the documents never mention, the answer is &ldquo;not in these documents&rdquo; &mdash; not a
              confident guess.
            </p>
          </div>
          <div>
            <h3 className="text-xl">Quoted or written, always labelled</h3>
            <p className="mt-2 text-ink-soft">
              With no AI model switched on, answers are the matching sentences, quoted word for word. With one, Claude writes the answer and the
              API ties each claim to its passage.
            </p>
          </div>
        </div>
        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          <Example {...notFound} />
          <Example {...emergency} />
        </div>
      </section>

      <section aria-labelledby="who" className="border-y border-rule bg-paper-deep/60">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 id="who" className="text-[2rem] leading-tight">For the documents your team keeps answering questions about</h2>
          <ul className="mt-8 grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Patient and customer guides", "Prices, cancellations, what to do in an emergency."],
              ["Tenant and staff handbooks", "Deposits, repairs, leave, who to call."],
              ["Policies and contracts", "Retention periods, breach deadlines, notice terms."],
              ["Product manuals", "Settings, limits and troubleshooting steps."],
            ].map(([t, d]) => (
              <li key={t}>
                <h3 className="text-lg">{t}</h3>
                <p className="mt-1 text-ink-soft">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="how" className="mx-auto max-w-6xl px-4 py-16">
        <h2 id="how" className="text-[2rem] leading-tight">How it works</h2>
        <ol className="mt-8 grid list-none gap-8 p-0 lg:grid-cols-3">
          <li>
            <p className="font-reading text-ox">I.</p>
            <h3 className="mt-1 text-xl">Read</h3>
            <p className="mt-2 text-ink-soft">
              A Python service reads the PDF page by page and splits each page into short passages, keeping headings as context. A passage never
              crosses a page, so a citation is always one page.
            </p>
          </li>
          <li>
            <p className="font-reading text-ox">II.</p>
            <h3 className="mt-1 text-xl">Find</h3>
            <p className="mt-2 text-ink-soft">
              BM25 ranks the passages against the question, and every score is shown under &ldquo;Why these sources?&rdquo;. If the best match
              misses what the question hinges on, the answer is &ldquo;not in these documents&rdquo;.
            </p>
          </li>
          <li>
            <p className="font-reading text-ox">III.</p>
            <h3 className="mt-1 text-xl">Answer</h3>
            <p className="mt-2 text-ink-soft">
              The best passages go to Claude with the API&apos;s citations switched on, or, without a model, the strongest sentences are quoted
              exactly. Either way each claim keeps its page.
            </p>
          </li>
        </ol>
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-rule bg-white p-6">
            <h3 className="text-lg">Your files stay yours</h3>
            <p className="mt-2 text-ink-soft">
              An uploaded PDF is read and handed straight back as passages. Nothing is stored on the server; your documents and questions live
              in your browser until you remove them.
            </p>
          </div>
          <div className="rounded-lg border border-rule bg-white p-6">
            <h3 className="text-lg">Testable like any assistant</h3>
            <p className="mt-2 text-ink-soft">
              The API answers the common chat shape at <code className="rounded bg-paper px-1">/api/chat</code>, so a test harness such as{" "}
              <a href="https://plumbline-ai-agent-testing.vercel.app" className="text-ox underline underline-offset-2">Plumbline</a> can check its
              answers. {breach && "Try the data-breach question on the Ask page to see a clause answered with its page."}
            </p>
          </div>
        </div>
      </section>

      <section className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-[1.75rem] text-white">Ask the sample documents</h2>
            <p className="mt-2 text-white/75">A dental practice&apos;s guide, a letting agent&apos;s handbook and a SaaS data processing addendum.</p>
          </div>
          <Link href="/ask" className="inline-flex min-h-11 shrink-0 items-center rounded-md bg-white px-5 text-[15px] font-semibold text-ink no-underline">
            Start asking
          </Link>
        </div>
      </section>
    </>
  )
}
