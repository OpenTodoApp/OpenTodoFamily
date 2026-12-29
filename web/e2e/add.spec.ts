import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, lang = 'en') => {
  await page.goto(`/?lang=${lang}&sample=generations&shared=0#/today`)
  await page.getByRole('button', { name: lang === 'en' ? 'Add something' : 'Aggiungi qualcosa' }).click()
}
const kind = (page: Page, name: string) =>
  page.getByRole('group', { name: /What is it|Che cos/ }).getByRole('button', { name, exact: true })

test('a sentence becomes an appointment with who takes them, and one Undo takes it all back', async ({ page }) => {
  await open(page, 'it')
  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('Cosa?').fill('oculista di Bo oggi alle 23:30, lo porta Kai')
  await expect(kind(page, 'Impegno')).toHaveAttribute('aria-pressed', 'true')
  await expect(sheet).toContainText('Oculista')
  await expect(sheet.getByRole('listitem')).toHaveText(['Bo', 'Oggi', '23:30', 'Kai accompagna'])
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.keyboard.press('Enter')
  await expect(sheet).toHaveCount(0)
  await expect(page.getByRole('status')).toContainText('Oculista')
  await page.getByRole('link', { name: 'Calendario' }).click()
  await expect(page.getByRole('main')).toContainText('Oculista')
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByRole('main')).not.toContainText('Oculista')
})

test('things to buy land on the list, and a meal in the week', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00')) // a Wednesday: on a Sunday, tomorrow is in the next week
  await open(page)
  const field = page.getByLabel('What?')
  await field.fill('tofu, 3 lemons and rice')
  await expect(kind(page, 'Shopping')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Add something' }).click()
  await field.fill('ramen tomorrow, Kai cooks')
  await expect(kind(page, 'Meal')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByRole('link', { name: 'Lists' }).click()
  for (const name of ['tofu', 'lemons', 'rice']) await expect(page.getByRole('checkbox', { name })).toBeVisible()
  await page.getByRole('link', { name: 'Meals' }).click()
  await expect(page.getByRole('main')).toContainText('Ramen')
})

test('what it is can be put right, and the rest opens with what was written', async ({ page }) => {
  await open(page)
  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('What?').fill('soup kitchen Friday, Kai')
  await kind(page, 'Chore').click()
  await sheet.getByRole('button', { name: 'Details' }).click()
  await expect(sheet.getByLabel('What?')).toHaveValue('Soup kitchen')
  await expect(sheet.getByRole('group', { name: 'Who?' }).getByRole('button', { name: 'Kai' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('an example fills the field, and nothing is sent anywhere', async ({ page }) => {
  await open(page)
  const asked: string[] = []
  page.on('request', (r) => r.url().includes('/assets/') || asked.push(r.url()))
  await page.getByRole('button', { name: /^Bins/ }).click()
  await expect(page.getByLabel('What?')).toBeFocused()
  await expect(kind(page, 'Chore')).toHaveAttribute('aria-pressed', 'true')
  expect(asked.filter((u) => !u.includes('/src/') && !u.includes('node_modules'))).toEqual([])
})
