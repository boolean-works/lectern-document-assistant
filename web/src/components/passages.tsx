"use client"

import { Accordion, AccordionHeader, AccordionItem, AccordionPanel } from "@fluentui/react-components"
import type { Doc } from "@/lib/types"

/** Every passage a document was split into: the units Lectern searches and cites. */
export function Passages({ doc }: { doc: Doc }) {
  return (
    <Accordion collapsible>
      <AccordionItem value="p">
        <AccordionHeader size="small">See the {doc.passages.length} passages it was split into</AccordionHeader>
        <AccordionPanel>
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {doc.passages.map((p) => (
              <li key={p.id} className="rounded-md border border-rule bg-paper px-3 py-2 text-sm">
                <p className="text-xs font-semibold text-ox">
                  Page {p.page}
                  {p.section ? ` · ${p.section}` : ""}
                </p>
                <p className="mt-1 text-ink-soft">{p.text.length > 220 ? `${p.text.slice(0, 219)}…` : p.text}</p>
              </li>
            ))}
          </ol>
        </AccordionPanel>
      </AccordionItem>
    </Accordion>
  )
}
