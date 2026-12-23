// Non-destructive phone-sized private browser smoke test on a site you control.
import { chromium, expect } from '@playwright/test'
const baseURL = process.argv[2] || 'http://127.0.0.1:3000'
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
try {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const check = expect.configure({ timeout: 15000 })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await check(page.locator('.live')).toHaveText('Live')
  const latest = page.locator('.feed .delivery').first()
  const first = await latest.locator('.running').innerText()
  const before = await latest.innerText()
  await check(latest).not.toHaveText(before, { useInnerText: true })
  await button('Pause live').click()
  await check(page.getByRole('slider')).toBeVisible()
  await button('Back to live').click()
  await button('Ask the match').click()
  const request = page.waitForResponse((r) => r.url().endsWith('/demo/ask'))
  await button('Who is the top scorer?').click()
  const { answer, source, seq, evidence } = await (await request).json()
  expect(answer).toContain('top scorer')
  await button('Show the balls').click()
  await check(page.getByRole('dialog')).toContainText('Through ball #' + evidence.through)
  await button('Back to live').click()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20000 })
  await context.setOffline(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await check(page.locator('.live')).toHaveText('Offline')
  await button('Scorecard').click()
  await check(page.getByRole('table').first()).toContainText('Batting')
  await context.setOffline(false)
  await check(page.locator('.live')).toHaveText('Live')
  expect(errors).toEqual([])
  console.log({
    baseURL,
    first,
    seq,
    source,
    proof: evidence.formula,
    offlineScorecard: true,
    reconnected: true,
  })
} finally {
  await browser.close()
}
