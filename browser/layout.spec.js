import { test, expect } from '@playwright/test'
for (const width of [1440, 390, 320, 820]) {
  test('match centre fits ' + width + 'px', async ({ page }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width, height: width > 900 ? 960 : 844 })
    await page.goto('/')
    await expect(page.locator('.live')).toHaveText('Live')
    await page.evaluate(() => document.fonts.ready)
    expect(errors).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.screenshot({ path: 'test-results/home-' + width + '.png' })
    for (const name of ['Scorecard', 'Insights', 'Leaderboard']) {
      await page.getByRole('button', { name, exact: true }).click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  })
}
