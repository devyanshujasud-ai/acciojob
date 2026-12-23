import { test, expect } from '@playwright/test'
test('answers show their contributing deliveries and remain fixed while live play advances', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Ask the match' }).click()
  await page.getByRole('button', { name: 'Who is the top scorer?' }).click()
  await page.getByRole('button', { name: 'Show the balls' }).click()
  const proof = page.getByRole('dialog')
  await expect(proof).toContainText('Through ball #')
  const contents = await proof.innerText()
  const before = await page.locator('.equation').innerText()
  await expect(page.locator('.equation')).not.toHaveText(before, { timeout: 8500 })
  expect(await proof.innerText()).toBe(contents)
  await page.getByRole('button', { name: 'Back to live' }).click()
  await page.getByText('Cricket guide').click()
  await page.getByText('Strike rate', { exact: true }).click()
  await expect(page.getByText(/strike rate of 150/)).toBeVisible()
})
