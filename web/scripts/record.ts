/**
 * Records the example answers shown on the landing page by asking the live
 * Python API. Shipped as-is, with the date; nothing is written by hand.
 *   pnpm record
 */
import { writeFileSync } from "node:fs"

const API = process.env.LECTERN_API_URL ?? "https://lectern-document-assistant-api.vercel.app"
const ALL = ["northbridge-patient-guide", "brassbridge-tenant-handbook", "formwire-data-processing"]
const QUESTIONS = [
  "How much is the holding deposit?",
  "What happens in a dental emergency out of hours?",
  "How fast will you tell us about a data breach?",
  "Do you offer laser eye surgery?",
]

async function main() {
  const out = []
  for (const question of QUESTIONS) {
    const res = await fetch(`${API}/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question, sample_ids: ALL }),
    })
    if (!res.ok) throw new Error(`${question}: HTTP ${res.status}`)
    const r = await res.json()
    console.log(`  ${r.mode.padEnd(9)} ${question}`)
    out.push({ question, response: r })
  }
  writeFileSync("src/lib/recorded.json", `${JSON.stringify({ recordedAt: new Date().toISOString(), api: API, exchanges: out }, null, 1)}\n`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
