import type { Metadata } from "next"
import { loadSampleDoc, loadSamples } from "@/lib/server"
import { LibraryApp } from "./library-app"

export const metadata: Metadata = {
  title: "Library",
  description: "The documents Lectern can answer from, and the passages each one was split into.",
  alternates: { canonical: "/library" },
}

export default async function LibraryPage() {
  const samples = await Promise.all((await loadSamples()).map((s) => loadSampleDoc(s.id)))
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-10">
        <h1 className="text-[2rem] leading-tight sm:text-[2.5rem]">Library</h1>
        <p className="mt-2 max-w-2xl text-[17px] text-ink-soft">
          Each document is split into short passages that never cross a page. Those passages are what Lectern searches and cites, so you
          can see exactly what it has to work with.
        </p>
      </div>
      <LibraryApp samples={samples} />
    </>
  )
}
