import { expect, test } from '@playwright/test'

test('tonight is on top, and an idea of the home is one tap away', async ({ page }) => {
  await page.goto('/?lang=en&sample=flatmates&shared=0#/meals')
  const another = page.getByRole('button', { name: 'Another idea' })
  await another.click()
  const yes = page.getByRole('button', { name: /^Yes: .*, Today$/ })
  const dish = (await yes.getAttribute('aria-label'))!.replace(/^Yes: (.*), Today$/, '$1')
  await yes.click()
  await expect(page.getByRole('button', { name: `Today · Dinner ${dish}` })).toBeVisible()
  await expect(another).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(another).toBeVisible()
})
