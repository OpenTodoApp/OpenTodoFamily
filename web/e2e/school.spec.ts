import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Single days off, and a school that counts Day 1 to Day 5 (OpenSpec change school-day-rotation).
const open = (page: Page, screen: string) => page.goto(`/?lang=en&sample=generations&shared=0#/${screen}`)
const audit = async (page: Page) => {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)))
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0].html}`)).toEqual([])
}

test('a day off with one date, and a chore on Day 3', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00')) // a Wednesday
  await open(page, 'settings/home')
  const school = page.getByRole('region', { name: 'Days without school' })
  const sheet = page.getByRole('dialog')
  await school.getByRole('button', { name: /Numbered school days/ }).click()
  await sheet.getByLabel('Numbered school days').check()
  await expect(sheet.getByText('Today is')).toBeVisible()
  await sheet.getByRole('button', { name: 'Day 2' }).click()
  await expect(sheet.getByRole('button', { name: 'Day 2' })).toHaveAttribute('aria-pressed', 'true')
  await audit(page)
  await sheet.getByRole('button', { name: 'Close' }).click()
  await expect(school).toContainText('Day 1 to Day 5')

  await page.getByRole('link', { name: 'Today' }).click()
  await page.getByRole('button', { name: 'Add something' }).click()
  await sheet.getByLabel('What').fill('Library books')
  await sheet.getByRole('button', { name: 'Details' }).click()
  await sheet.getByLabel('Again').selectOption('On certain numbered school days')
  await sheet.getByRole('button', { name: 'Day 3' }).click()
  await sheet.getByRole('button', { name: 'Day 1' }).click()
  await audit(page)
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()

  // Thursday is Day 3; as a day off, it hands it on to Friday.
  const inCalendar = async (day: RegExp) => {
    await page.getByRole('link', { name: 'Calendar' }).click()
    await expect(page.getByRole('region', { name: day }).getByRole('button', { name: /Library books/ })).toBeVisible()
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await inCalendar(/17 December/)
  await open(page, 'settings/home')
  await school.getByRole('button').first().click()
  await sheet.getByLabel('When').last().fill('2026-12-17')
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(sheet.getByRole('listitem')).toContainText('17 December')
  await audit(page)
  await sheet.getByRole('button', { name: 'Close' }).click()
  await inCalendar(/18 December/)
})
