import { test, expect } from '@playwright/test'
test('voice transcript opens the same evidence as a typed question', async ({ page }) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        this.onresult({ results: [[{ transcript: 'Who is the top scorer?' }]] })
        this.onend()
      }
      abort() {}
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Ask the match' }).click()
  await page.getByRole('button', { name: 'Ask by voice' }).click()
  await expect(page.getByLabel('Match question')).toHaveValue('Who is the top scorer?')
  await page.getByRole('button', { name: 'Show the balls' }).click()
  const proof = page.getByRole('dialog')
  await expect(proof).toContainText('top scorer')
  await expect(proof.locator('.ball').first()).toHaveAttribute(
    'aria-label',
    /runs|Wicket|Wide|No ball/,
  )
})
test('an active subscription pauses and resumes without another permission prompt', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window.Notification, 'permission', { get: () => 'granted' })
    navigator.serviceWorker.getRegistration = async () => ({
      pushManager: {
        getSubscription: async () => ({
          toJSON: () => ({ endpoint: 'https://example.test/mock', keys: { auth: 'dummy' } }),
        }),
      },
    })
  })
  const events = []
  await page.route('**/api/push/quiet', async (route) => {
    events.push(route.request().postDataJSON())
    await route.fulfill({ status: 204 })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Rewind' }).click()
  await expect(page.getByText('Wicket alerts paused on this device.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Wicket alerts' })).toBeDisabled()
  await page.getByRole('button', { name: 'Back to live' }).click()
  await expect.poll(() => events.map((e) => e.paused)).toEqual([true, false])
  expect(events[0].session).toBe(events[1].session)
})
test('a new live ball does not interrupt a spoken catch-up', async ({ page }) => {
  await page.addInitScript(() => {
    window.speechSynthesis.speak = () => {
      window.reading = true
    }
    window.speechSynthesis.cancel = () => {
      window.reading = false
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Catch me up' }).click()
  await page.getByRole('button', { name: 'Listen to recap' }).click()
  const latest = page.locator('.feed article').first()
  const before = await latest.innerText()
  await expect(latest).not.toHaveText(before, { timeout: 8000, useInnerText: true })
  expect(await page.evaluate(() => window.reading)).toBe(true)
  await page.keyboard.press('Escape')
  await expect.poll(() => page.evaluate(() => window.reading)).toBe(false)
})
