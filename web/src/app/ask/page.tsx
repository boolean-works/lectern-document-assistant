import type { Metadata } from "next"
import { loadSamples } from "@/lib/server"
import { AskApp } from "./ask-app"

export const metadata: Metadata = {
  title: "Ask",
  description: "Ask questions about the sample documents or your own PDFs. Every answer cites its page.",
  alternates: { canonical: "/ask" },
}

export default async function AskPage() {
  const samples = await loadSamples()
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-10">
        <h1 className="text-[2rem] leading-tight sm:text-[2.5rem]">Ask your documents</h1>
        <p className="mt-2 max-w-2xl text-[17px] text-ink-soft">
          Every answer shows the page it came from. When the documents don&apos;t cover something, Lectern says so instead of guessing.
        </p>
      </div>
      <AskApp samples={samples} />
    </>
  )
}
