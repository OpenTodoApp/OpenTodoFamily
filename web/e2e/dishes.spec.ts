import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.use({ contextOptions: { reducedMotion: 'reduce' } })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00')) // a Wednesday
})

test('a meal gets another dish, and loses it again', async ({ page }) => {
  await page.goto('/?lang=en&sample=generations&shared=0#/meals')
  await page.getByRole('button', { name: /Dinner Baked pasta/ }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByRole('button', { name: 'Another dish' }).click()
  // What is there already is not proposed.
  await expect(sheet.getByRole('button', { name: 'Baked pasta' })).toHaveCount(0)
  await sheet.getByLabel('Another dish').fill('Green salad')
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()

  await expect(sheet.getByRole('heading', { name: 'Baked pasta + Green salad' })).toBeVisible()
  await expect(sheet.getByRole('listitem')).toHaveCount(2)
  await expect(sheet.getByRole('link', { name: 'Baked pasta' })).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Put on the shopping list' })).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: /Dinner Baked pasta \+ Green salad/ }).click()
  await sheet.getByRole('button', { name: 'Remove: Baked pasta' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Dinner Green salad/ })).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: /Dinner Baked pasta \+ Green salad/ })).toBeVisible()
})
