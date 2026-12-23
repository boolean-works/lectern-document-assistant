"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LogoMark } from "./logo"

const NAV = [
  { href: "/ask", label: "Ask" },
  { href: "/library", label: "Library" },
  { href: "/insights", label: "Insights" },
]

export function Header() {
  const path = usePathname()
  return (
    <header className="border-b border-rule bg-paper/95">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex min-h-11 items-center gap-2 no-underline">
          <LogoMark />
          <span className="font-reading text-[22px] font-semibold tracking-tight">Lectern</span>
        </Link>
        <nav aria-label="Main">
          <ul className="m-0 flex list-none items-center gap-1 p-0">
            {NAV.map((n) => {
              const active = path === n.href || path.startsWith(`${n.href}/`)
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-md px-3 text-[15px] no-underline ${active ? "bg-ox-soft font-semibold text-ox" : "text-ink-soft hover:bg-paper-deep hover:text-ink"}`}
                  >
                    {n.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </header>
  )
}
