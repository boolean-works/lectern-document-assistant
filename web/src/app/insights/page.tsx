import type { Metadata } from "next"
import { InsightsApp } from "./insights-app"

export const metadata: Metadata = {
  title: "Insights",
  description: "What people asked, which pages answered them, and the questions your documents don't cover.",
  alternates: { canonical: "/insights" },
}

export default function InsightsPage() {
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-10">
        <h1 className="text-[2rem] leading-tight sm:text-[2.5rem]">Insights</h1>
        <p className="mt-2 max-w-2xl text-[17px] text-ink-soft">
          The questions asked here, the pages that answered them, and the ones nothing answered &mdash; which is where your documentation
          needs work.
        </p>
      </div>
      <InsightsApp />
    </>
  )
}
