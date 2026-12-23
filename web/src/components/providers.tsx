"use client"

import { useRef, useState } from "react"
import { useServerInsertedHTML } from "next/navigation"
import { createDOMRenderer, FluentProvider, RendererProvider, renderToStyleElements, SSRProvider } from "@fluentui/react-components"
import { lecternTheme } from "./theme"

/**
 * Fluent styles through Griffel (CSS-in-JS). Rendering its styles into the
 * server HTML means pages arrive styled instead of flashing unstyled first.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [renderer] = useState(() => createDOMRenderer())
  const inserted = useRef(false)
  useServerInsertedHTML(() => {
    if (inserted.current) return null
    inserted.current = true
    return <>{renderToStyleElements(renderer)}</>
  })
  return (
    <RendererProvider renderer={renderer}>
      <SSRProvider>
        <FluentProvider theme={lecternTheme} style={{ background: "transparent" }}>
          {children}
        </FluentProvider>
      </SSRProvider>
    </RendererProvider>
  )
}
