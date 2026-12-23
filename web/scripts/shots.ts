/**
 * Screenshots, walkthrough video and cover images. Every answer shown is a real
 * call to the live Python API through the site.
 *   BASE_URL=https://lectern-document-assistant.vercel.app pnpm shots
 *   pnpm shots compose      (re-compose covers from existing screenshots)
 */
import { chromium, type Browser, type Page } from "@playwright/test"
import { copyFile, mkdir, readdir, rename, rm } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { execFileSync } from "node:child_process"

const BASE = process.env.BASE_URL ?? "http://localhost:3970"
const ROOT = process.cwd()
const OUT = path.join(ROOT, "screenshots")
const UPWORK = path.resolve(ROOT, "../upwork") // the repo root, where every product keeps it
const UPLOAD = path.resolve(ROOT, "../api/samples/formwire-data-processing.pdf")

async function go(page: Page, url: string) {
  for (let i = 1; ; i++) {
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 })
      return
    } catch (e) {
      if (i >= 3) throw e
      await page.waitForTimeout(1500)
    }
  }
}

async function prep(page: Page) {
  await page.waitForLoadState("networkidle", { timeout: 60_000 }).catch(() => {})
  await page.addStyleTag({ content: "nextjs-portal{display:none!important} *{caret-color:transparent!important}" })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
}

const shot = async (page: Page, name: string, full = false) => {
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: full })
  console.log("  ✓", name)
}

const scrollTo = async (page: Page, selector: string, offset = 24) => {
  await page.locator(selector).first().evaluate((el, o) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o), offset)
  await page.waitForTimeout(500)
}

async function askQ(page: Page, q: string) {
  await page.getByRole("textbox", { name: "Your question" }).fill(q)
  await page.getByRole("button", { name: "Ask", exact: true }).click()
  await page.locator("article").filter({ hasText: q }).waitFor({ timeout: 30_000 })
  await page.waitForTimeout(400)
}

async function desktop(browser: Browser) {
  console.log("desktop")
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" })
  const page = await ctx.newPage()

  await go(page, `${BASE}/`)
  await prep(page)
  await shot(page, "desktop-home")
  await shot(page, "desktop-home-full", true)

  await go(page, `${BASE}/ask`)
  await prep(page)
  await shot(page, "desktop-ask")
  await askQ(page, "How much is the holding deposit?")
  await askQ(page, "What happens in a dental emergency out of hours?")
  await scrollTo(page, "#convo-title", 24)
  await shot(page, "desktop-ask-answer")
  await page.getByRole("button", { name: /Source 1: Northbridge/ }).first().click()
  await page.getByRole("button", { name: /Open the PDF at page/ }).waitFor()
  await page.waitForTimeout(500)
  await shot(page, "desktop-ask-drawer")
  await page.keyboard.press("Escape")
  await askQ(page, "Do you offer laser eye surgery?")
  await page.locator("article").last().getByText("Why these sources?").click()
  await page.waitForTimeout(400)
  await page.locator("article").last().scrollIntoViewIfNeeded()
  await shot(page, "desktop-ask-not-found")

  // An upload, asked about on its own.
  await page.locator("input[type=file]").setInputFiles(UPLOAD)
  await page.getByText("Yours · 2 pages").waitFor({ timeout: 30_000 })
  for (const name of ["Northbridge Dental", "Brassbridge Lettings", "Formwire — Data Processing Addendum"]) {
    await page.getByRole("checkbox", { name: new RegExp(name) }).first().uncheck()
  }
  await askQ(page, "How fast will you tell us about a data breach?")
  await page.locator("article").last().scrollIntoViewIfNeeded()
  await shot(page, "desktop-ask-upload")

  await go(page, `${BASE}/library`)
  await prep(page)
  await shot(page, "desktop-library")
  await page.getByRole("button", { name: /See the \d+ passages/ }).nth(1).click()
  await page.waitForTimeout(500)
  await scrollTo(page, "main li:nth-child(2)", 24)
  await shot(page, "desktop-library-passages")

  await go(page, `${BASE}/ask`)
  await prep(page)
  for (const name of ["Northbridge Dental", "Brassbridge Lettings", "Formwire — Data Processing Addendum"]) {
    await page.getByRole("checkbox", { name: new RegExp(name) }).first().check()
  }
  await askQ(page, "Can I bring my dog to the dentist?")
  await askQ(page, "Who are the sub-processors?")
  await go(page, `${BASE}/insights`)
  await prep(page)
  await shot(page, "desktop-insights")
  await ctx.close()
}

async function mobile(browser: Browser) {
  console.log("mobile")
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: "reduce",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  })
  const page = await ctx.newPage()
  await go(page, `${BASE}/`)
  await prep(page)
  await shot(page, "mobile-home")
  await go(page, `${BASE}/ask`)
  await prep(page)
  await askQ(page, "How quickly are emergency repairs fixed?")
  await scrollTo(page, "#convo-title", 12)
  await shot(page, "mobile-ask")
  await go(page, `${BASE}/library`)
  await prep(page)
  await shot(page, "mobile-library")
  await go(page, `${BASE}/insights`)
  await prep(page)
  await shot(page, "mobile-insights")
  await ctx.close()
}

async function video(browser: Browser) {
  console.log("video")
  for (const url of ["/", "/ask", "/insights"]) await fetch(BASE + url).catch(() => {})
  const dir = path.join(OUT, "_video")
  await rm(dir, { recursive: true, force: true })
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    recordVideo: { dir, size: { width: 780, height: 1688 } },
  })
  const page = await ctx.newPage()
  const pause = (ms: number) => page.waitForTimeout(ms)
  await page.goto(`${BASE}/`, { waitUntil: "load" })
  await pause(2200)
  await page.evaluate(() => window.scrollTo({ top: 620, behavior: "smooth" }))
  await pause(2000)
  await page.goto(`${BASE}/ask`, { waitUntil: "load" })
  await pause(1200)
  await page.getByRole("button", { name: "How much is the holding deposit?" }).tap()
  await page.getByText("Quoted from your documents").first().waitFor({ timeout: 30_000 })
  await page.evaluate(() => document.querySelector("article")?.scrollIntoView({ behavior: "smooth" }))
  await pause(2200)
  await page.getByRole("button", { name: /Source 1:/ }).first().tap()
  await pause(2600)
  await page.getByRole("button", { name: "Close" }).tap()
  await pause(800)
  await page.getByRole("textbox", { name: "Your question" }).tap()
  await page.getByRole("textbox", { name: "Your question" }).pressSequentially("Do you offer laser eye surgery?", { delay: 45 })
  await page.getByRole("button", { name: "Ask", exact: true }).tap()
  await page.getByText("Not in these documents", { exact: true }).waitFor({ timeout: 30_000 })
  await page.evaluate(() => document.querySelector("article:last-of-type")?.scrollIntoView({ behavior: "smooth" }))
  await pause(2400)
  await page.goto(`${BASE}/insights`, { waitUntil: "load" })
  await pause(2600)
  await ctx.close()
  const file = (await readdir(dir)).find((f) => f.endsWith(".webm"))
  if (file) await rename(path.join(dir, file), path.join(OUT, "walkthrough.webm"))
  await rm(dir, { recursive: true, force: true })
  console.log("  ✓ walkthrough.webm")
  fitVideo(path.join(OUT, "walkthrough.webm"), 29)
  try {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(OUT, "walkthrough.webm"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", path.join(OUT, "walkthrough.mp4")])
    console.log("  ✓ walkthrough.mp4")
  } catch {
    console.log("  - ffmpeg not found, skipped mp4")
  }
}

function fitVideo(file: string, maxSeconds: number) {
  try {
    const duration = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim())
    console.log(`  · raw length ${duration.toFixed(1)}s`)
    if (!(duration > maxSeconds)) return
    const tmp = file.replace(/\.webm$/, ".fit.webm")
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-filter:v", `setpts=PTS*${(maxSeconds / duration).toFixed(4)}`, "-an", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "34", "-row-mt", "1", tmp])
    execFileSync("mv", [tmp, file])
    console.log(`  ✓ walkthrough sped up ${duration.toFixed(1)}s → ${maxSeconds}s`)
  } catch {
    console.log("  - ffmpeg/ffprobe not found, video length not adjusted")
  }
}

async function compose(browser: Browser) {
  console.log("compose")
  const html = pathToFileURL(path.join(ROOT, "scripts", "cover.html")).href
  const frame = (shot: string, code: string, title: string, sub: string, out: string) =>
    ({ mode: "frame", out: path.join(UPWORK, out), w: 1600, h: 1200, q: { shot, code, title, sub } })
  const jobs: { mode: string; out: string; w: number; h: number; q?: Record<string, string> }[] = [
    { mode: "cover", out: path.join(OUT, "cover.png"), w: 1600, h: 1200 },
    { mode: "fiverr", out: path.join(OUT, "fiverr.png"), w: 1280, h: 769 },
    { mode: "og", out: path.join(ROOT, "public", "og.png"), w: 1200, h: 630 },
    { mode: "dribbble", out: path.join(OUT, "dribbble.png"), w: 1600, h: 1200 },
    frame("desktop-ask-answer", "02", "Every answer comes with its page",
      "Ask in plain English across several documents. Each answer is quoted from, or written from, specific passages, and every claim carries a citation.", "02-answer.png"),
    frame("desktop-ask-drawer", "03", "Tap a citation, read the source",
      "The exact passage, its document, page and section, and a button that opens the PDF at that page. Nothing is paraphrased out of sight.", "03-source.png"),
    frame("desktop-ask-not-found", "04", "It says when it doesn't know",
      "If the question hinges on something the documents never mention, the answer is “not in these documents”, with the retrieval scores that show why.", "04-not-found.png"),
    frame("desktop-library-passages", "05", "See exactly what it has to work with",
      "A Python service reads each PDF page by page and splits it into passages that never cross a page. The library shows every one.", "05-library.png"),
    frame("desktop-insights", "06", "The questions your documents can't answer",
      "Every question asked, the pages doing the most work, and the gaps worth writing up next.", "06-insights.png"),
    { mode: "phones", out: path.join(UPWORK, "07-mobile.png"), w: 1600, h: 1200,
      q: { shots: "mobile-home,mobile-ask,mobile-insights", code: "07", title: "Works on a phone",
        sub: "No sideways scrolling at 360px, 44px tap targets, and citations that open as a side sheet." } },
  ]
  for (const job of jobs) {
    const ctx = await browser.newContext({ viewport: { width: job.w, height: job.h }, deviceScaleFactor: 1 })
    const page = await ctx.newPage()
    await page.goto(`${html}?${new URLSearchParams({ mode: job.mode, ...(job.q ?? {}) })}`)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => [...document.images].every((i) => i.complete))
    await page.waitForTimeout(500)
    await page.screenshot({ path: job.out })
    await ctx.close()
    console.log("  ✓", path.relative(ROOT, job.out))
  }
  await copyFile(path.join(OUT, "cover.png"), path.join(UPWORK, "01-cover.png"))
}

async function main() {
  const only = process.argv[2]
  const browser = await chromium.launch()
  await mkdir(OUT, { recursive: true })
  await mkdir(UPWORK, { recursive: true })
  if (!only || only === "screens") {
    await desktop(browser)
    await mobile(browser)
  }
  if (!only || only === "video") await video(browser)
  if (!only || only === "compose") await compose(browser)
  await browser.close()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
