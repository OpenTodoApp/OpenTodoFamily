import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.use({ contextOptions: { reducedMotion: 'reduce' } })

test('the cart is emptied in one go, and Undo fills it again', async ({ page }) => {
  await page.goto('/?lang=en&sample=generations&shared=0#/lists')
  await page.getByRole('checkbox', { name: /^milk/ }).click()
  const cart = page.getByRole('region', { name: 'In the cart' })
  await expect(cart).toContainText('milk')
  const empty = cart.getByRole('button', { name: 'Empty the cart' })
  await expect(empty).toHaveCount(0) // there is more to take
  await cart.getByRole('button', { name: /In the cart/ }).click()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await empty.click()
  await expect(cart).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(cart).toContainText('milk')
})
