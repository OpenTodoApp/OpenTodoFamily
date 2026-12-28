import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

/**
 * The fourth language, end to end: a browser set to Russian opens in it, the field reads a Russian line into the things
 * it names, and the screen that comes of it is accessible.
 */
test('a Russian browser reads a Russian line into the shopping list', async ({ page }) => {
  await page.addInitScript(() => {
    // Before the app looks, so that this is a device that never chose.
    Object.defineProperty(navigator, 'language', { get: () => 'ru-RU' })
    localStorage.removeItem('family-lang')
  })
  await page.goto('/?sample=generations&shared=0#/today')

  await expect(page.getByRole('link', { name: 'Сегодня' })).toBeVisible()
  await page.getByRole('button', { name: 'Добавить что-нибудь' }).click()

  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('Что?').fill('молоко, 6 яиц и хлеб')
  await expect(sheet.getByRole('group', { name: 'Что это?' }).getByRole('button', { name: 'Покупки' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await page.keyboard.press('Enter')
  await expect(sheet).toHaveCount(0)
  await page.getByRole('link', { name: 'Списки' }).click()
  for (const name of ['молоко', 'яиц', 'хлеб']) await expect(page.getByRole('checkbox', { name })).toBeVisible()
})
