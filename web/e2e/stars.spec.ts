import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Each person's stars (OpenSpec change chore-points): off at first, turned on in Settings for the whole home.
const open = (page: Page, query: string, screen = 'today') => page.goto(`/?lang=en&${query}#/${screen}`)
const wednesday = async (page: Page) => {
  const at = new Date()
  at.setHours(10, 0, 0, 0)
  at.setDate(at.getDate() + ((3 - at.getDay() + 7) % 7))
  await page.clock.setFixedTime(at)
}
const turnOn = async (page: Page, query = 'sample=generations') => {
  await open(page, query, 'settings/home')
  await page.getByLabel('Count stars for chores').check()
}
const audit = async (page: Page) => {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)))
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0].html}`)).toEqual([])
}

test('off at first: no word about stars anywhere', async ({ page }) => {
  await wednesday(page)
  await open(page, 'sample=generations')
  await expect(page.getByRole('region', { name: 'Yours today' })).toBeVisible()
  await expect(page.getByText(/stars?\b/i)).toHaveCount(0)
  await page.getByRole('button', { name: 'Add something' }).click()
  await page.getByLabel('What?').fill('Clean the oven')
  await page.getByRole('button', { name: 'Details' }).click()
  await expect(page.getByRole('dialog').getByRole('group', { name: 'Who?' })).toBeVisible()
  await expect(page.getByRole('dialog').getByText('Stars', { exact: true })).toHaveCount(0)
})

test('turned on: a value on the chore, the stars in the toast, in Today and in the sheet', async ({ page }) => {
  await wednesday(page)
  await turnOn(page)
  await page.getByRole('link', { name: 'Today' }).click()
  const row = page.getByRole('button', { name: /Your stars/ })
  await expect(row).toContainText('0 this week')

  // A chore worth three, done by me.
  await page.getByRole('button', { name: 'Add something' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('What').fill('Clean the oven')
  await form.getByRole('button', { name: 'Details' }).click()
  await form.getByRole('button', { name: 'More stars' }).click()
  await form.getByRole('button', { name: 'More stars' }).click()
  await expect(form.getByRole('status').or(form.locator('output'))).toContainText('3')
  await form.getByRole('button', { name: 'Ari', exact: true }).click()
  await form.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByRole('button', { name: 'Done: Clean the oven' }).click()
  await expect(page.getByRole('status')).toContainText('Clean the oven: done · 3 stars')
  await expect(row).toContainText('3 this week')

  // Undo takes them back.
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(row).toContainText('0 this week')

  // Everyone, in the home's order, three numbers each.
  await row.click()
  const sheet = page.getByRole('dialog', { name: 'Stars' })
  await expect(sheet.getByRole('listitem')).toHaveCount(6)
  await expect(sheet.getByRole('listitem').first()).toContainText('this week')
  await audit(page)
})

test('the kitchen tablet: no number on the columns, the sheet from the line below them', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 })
  await wednesday(page)
  await turnOn(page, 'sample=generations&shared=0')
  await open(page, 'sample=generations&shared=1')
  await expect(page.getByText(/\d+ stars?/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Stars' }).click()
  await expect(page.getByRole('dialog', { name: 'Stars' }).getByRole('listitem')).toHaveCount(6)
})
