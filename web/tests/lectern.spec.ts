import { expect, test } from "@playwright/test"
import path from "node:path"

const SAMPLE_PDF = path.resolve(__dirname, "../../api/samples/formwire-data-processing.pdf")

test("landing shows a real recorded answer and an honest miss", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Answers from your own documents, with the page they came from.")
  await expect(page.getByText("Brassbridge Lettings — Tenant Handbook").first()).toBeVisible()
  await expect(page.getByText("Not in these documents", { exact: true })).toBeVisible()
  await expect(page.getByText("Lectern is a Boolean Works product")).toBeVisible()
})

test("a suggested question gets a quoted answer whose citation opens the source", async ({ page }) => {
  await page.goto("/ask")
  await page.getByRole("button", { name: "How much is the holding deposit?" }).click()
  await expect(page.getByText("Quoted from your documents")).toBeVisible()
  await expect(page.getByText(/one week's rent/).first()).toBeVisible()
  await page.getByRole("button", { name: /Source 1: Brassbridge Lettings — Tenant Handbook, page 1/ }).first().click()
  await expect(page.getByRole("button", { name: "Open the PDF at page 1" })).toBeVisible()
})

test("a question the documents can't answer says so", async ({ page }) => {
  await page.goto("/ask")
  await page.getByRole("textbox", { name: "Your question" }).fill("Do you offer laser eye surgery?")
  await page.getByRole("button", { name: "Ask", exact: true }).click()
  await expect(page.getByText("Not in these documents")).toBeVisible()
  await page.goto("/insights")
  await expect(page.locator("section[aria-labelledby=gaps]")).toContainText("Do you offer laser eye surgery?")
})

test("an uploaded PDF can be asked about on its own, then removed", async ({ page }) => {
  await page.goto("/ask")
  await page.locator("input[type=file]").setInputFiles(SAMPLE_PDF)
  await expect(page.getByText("Yours · 2 pages")).toBeVisible()
  for (const name of ["Northbridge Dental", "Brassbridge Lettings", "Formwire — Data Processing Addendum"]) {
    await page.getByRole("checkbox", { name: new RegExp(name) }).first().uncheck()
  }
  await page.getByRole("textbox", { name: "Your question" }).fill("How long are run logs kept?")
  await page.getByRole("button", { name: "Ask", exact: true }).click()
  await expect(page.getByText(/kept for 14 days/)).toBeVisible()
  await expect(page.locator("article").last()).toContainText("formwire-data-processing · page 2")
  await page.getByRole("button", { name: "Remove formwire-data-processing" }).click()
  await expect(page.getByText("Yours · 2 pages")).toHaveCount(0)
})

test("the library shows how each document was split", async ({ page }) => {
  await page.goto("/library")
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(3)
  await page.getByRole("button", { name: /See the \d+ passages/ }).first().click()
  await expect(page.getByText(/^Page 1/).first()).toBeVisible()
  await page.getByRole("button", { name: "Ask about it" }).first().click()
  await expect(page).toHaveURL(/\/ask$/)
})

test("the API is reachable through the site, including the chat shape testers use", async ({ request }) => {
  const chat = await request.post("/api/chat", { data: { messages: [{ role: "user", content: "Can I keep a pet?" }] } })
  expect(chat.status()).toBe(200)
  const body = await chat.json()
  expect(body.mode).toBe("quoted")
  expect(body.reply).toContain("page")
  const bad = await request.post("/api/ingest", { multipart: { file: { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") } } })
  expect(bad.status()).toBe(415)
})

test("unknown pages return 404", async ({ page }) => {
  const res = await page.goto("/no-such-page")
  expect(res?.status()).toBe(404)
})
