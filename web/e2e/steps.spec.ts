import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, query: string) => {
  await page.goto(`/?lang=en&shared=0&${query}#/today`)
  await page.getByRole('heading', { level: 1 }).waitFor()
}
const sheet = (page: Page) => page.getByRole('dialog')

test.use({ contextOptions: { reducedMotion: 'reduce' } })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00')) // a Wednesday
})

test('a chore with steps goes one by one, and the last step finishes it', async ({ page }) => {
  await open(page, 'sample=flatmates&as=sam')
  const chore = page.getByRole('button', { name: /^Clean the bathroom/ })
  await expect(chore).toContainText('2 of 5 done')
  await page.getByRole('button', { name: 'One at a time' }).click()
  await expect(sheet(page).getByRole('heading', { name: 'Shower' })).toBeVisible()
  await expect(sheet(page).getByText('Clean the bathroom')).toBeVisible()
  await expect(sheet(page).getByRole('img', { name: '2 of 5 done' })).toBeVisible()
  await sheet(page).getByRole('button', { name: 'Done' }).press('Enter')
  await expect(sheet(page).getByRole('heading', { name: 'Toilet' })).toBeVisible()
  await sheet(page).getByRole('button', { name: 'Undo' }).click()
  await expect(sheet(page).getByRole('heading', { name: 'Shower' })).toBeVisible()
  for (const step of ['Shower', 'Toilet', 'Floor']) {
    await expect(sheet(page).getByRole('heading', { name: step })).toBeVisible()
    await sheet(page).getByRole('button', { name: 'Done' }).press('Enter')
  }
  await expect(sheet(page).getByText('That was all of yours for today.')).toBeVisible()
  await sheet(page).getByRole('button', { name: 'Undo' }).click()
  await expect(sheet(page).getByRole('heading', { name: 'Floor' })).toBeVisible()
})

test('its sheet has the steps in any order', async ({ page }) => {
  await open(page, 'sample=flatmates&as=sam')
  await page.getByRole('button', { name: /^Clean the bathroom/ }).click()
  const steps = sheet(page).getByRole('list', { name: 'Steps' })
  await expect(steps.getByRole('listitem')).toHaveCount(5)
  await steps.getByRole('checkbox', { name: 'Floor' }).check({ force: true })
  await expect(steps.getByRole('checkbox', { checked: true })).toHaveCount(3)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await sheet(page).getByRole('button', { name: 'Step by step' }).click()
  await expect(sheet(page).getByRole('heading', { name: 'Shower' })).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  for (let i = 0; i < 2; i++) await sheet(page).getByRole('button', { name: 'Done' }).press('Enter')
  await expect(sheet(page).getByText('Clean the bathroom: done')).toBeVisible()
})

test('ready-made steps, changed, and gone again', async ({ page }) => {
  await open(page, 'sample=flatmates&as=ari')
  await page.getByRole('button', { name: 'Add something' }).click()
  await sheet(page).getByLabel('What?').fill('Close the home')
  await sheet(page).getByRole('button', { name: 'Details' }).click()
  await sheet(page).getByRole('button', { name: 'Steps' }).click()
  await sheet(page).getByRole('button', { name: 'Close the home' }).click()
  await expect(sheet(page).getByLabel('What?')).toHaveValue('Close the home')
  await sheet(page).getByLabel('Steps').fill('Windows\nLights\n\nLights\nLock the door')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await sheet(page).getByRole('button', { name: 'Add', exact: true }).click()
  const chore = page.getByRole('button', { name: /^Close the home/ })
  await expect(chore).toContainText('0 of 3 done')
  await chore.click()
  await sheet(page).getByRole('button', { name: 'Change', exact: true }).click()
  await sheet(page).getByLabel('Steps').fill('')
  await sheet(page).getByRole('button', { name: 'Save' }).click()
  await expect(chore).not.toContainText('done')
})
