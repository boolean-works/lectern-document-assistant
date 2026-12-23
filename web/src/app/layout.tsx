import type { Metadata, Viewport } from "next"
import { Literata } from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/providers"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"

const literata = Literata({ subsets: ["latin"], variable: "--font-literata", display: "swap", weight: ["500", "600"] })
const SITE = "https://lectern-document-assistant.vercel.app"

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Lectern — answers from your documents, with the page they came from", template: "%s · Lectern" },
  description:
    "Upload your PDFs and ask questions in plain English. Every answer cites the page it came from, and Lectern says so when the documents don't cover something.",
  openGraph: { type: "website", siteName: "Lectern", url: SITE, images: [{ url: "/og.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = { themeColor: "#f8f5ee" }

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={literata.variable}>
      <body className="flex min-h-dvh flex-col" style={{ fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", sans-serif' }}>
        <Providers>
          <div className="flex min-h-dvh flex-col">
            <Header />
            <main id="main" className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  )
}
