import { expect, test } from "@playwright/test"

for (const path of ["/", "/ask", "/library", "/insights"]) {
  test(`no sideways scroll on ${path}`, async ({ page }) => {
    await page.goto(path)
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
    expect(sw).toBeLessThanOrEqual(cw)
  })
}

test("asking works on a phone", async ({ page }) => {
  await page.goto("/ask")
  await page.getByRole("button", { name: "How much is the holding deposit?" }).tap()
  await expect(page.getByText("Quoted from your documents")).toBeVisible()
})
