import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const sheet = (page: Page) => page.getByRole('dialog')
/** Opens the form of a new chore, or of one that is there. */
async function add(page: Page, title: string) {
  await page.getByRole('button', { name: 'Add something' }).click()
  await sheet(page).getByLabel('What?').fill(title)
  await sheet(page).getByRole('button', { name: 'Details' }).click()
}
async function change(page: Page, title: string) {
  await page.getByRole('button', { name: title, exact: true }).click()
  await sheet(page).getByRole('button', { name: 'Change', exact: true }).click()
}
const number = (page: Page) => sheet(page).getByRole('spinbutton', { name: 'How many' })
const unit = (page: Page) => sheet(page).getByLabel('days, weeks, months')

test.use({ contextOptions: { reducedMotion: 'reduce' } })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00')) // a Wednesday
  await page.goto('/?lang=en&shared=0&sample=flatmates#/today')
  await page.getByRole('heading', { level: 1 }).waitFor()
})

test('a chore comes back every ten days, from the day it is done', async ({ page }) => {
  await add(page, 'Descale the kettle')
  await sheet(page).getByLabel('Again').selectOption('Every…')
  await expect(number(page)).toHaveValue('3')
  await expect(unit(page)).toHaveValue('week')
  await number(page).fill('10')
  await unit(page).selectOption('days')
  await sheet(page).getByRole('checkbox', { name: 'Count from the day it is done' }).check()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await sheet(page).getByRole('button', { name: 'Add', exact: true }).click()

  await change(page, 'Descale the kettle')
  await expect(sheet(page).getByLabel('Again')).toHaveValue('custom')
  await expect(number(page)).toHaveValue('10')
  await expect(unit(page)).toHaveValue('day')
  await expect(sheet(page).getByRole('checkbox', { name: 'Count from the day it is done' })).toBeChecked()
})

test('months go by the calendar, and a number that says nothing is not saved', async ({ page }) => {
  await add(page, 'Smoke alarms')
  await sheet(page).getByLabel('Again').selectOption('Every…')
  await unit(page).selectOption('months')
  await expect(sheet(page).getByRole('checkbox', { name: 'Count from the day it is done' })).toHaveCount(0)
  for (const wrong of ['', '0', '1.5', '1000']) {
    await number(page).fill(wrong)
    await sheet(page).getByRole('button', { name: 'Add', exact: true }).click()
    await expect(number(page)).toBeVisible()
  }
  await number(page).fill('6')
  await sheet(page).getByRole('button', { name: 'Add', exact: true }).click()
  await expect(sheet(page)).toHaveCount(0)

  await change(page, 'Smoke alarms')
  await expect(number(page)).toHaveValue('6')
  await expect(unit(page)).toHaveValue('month')
})
