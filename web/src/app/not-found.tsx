import Link from "next/link"

export default function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-24">
      <p className="text-sm font-semibold uppercase tracking-[0.12em] text-ox">404</p>
      <h1 className="mt-3 text-[2.25rem]">That page isn&apos;t in the library.</h1>
      <Link href="/ask" className="mt-8 inline-flex min-h-11 items-center rounded-md bg-ox px-5 font-semibold text-white no-underline">Ask the documents</Link>
    </div>
  )
}
