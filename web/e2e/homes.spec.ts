import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, where: string, query = 'sample=centre&shared=0') => {
  await page.goto(`/?lang=en&${query}#/${where}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
}
const sheet = (page: Page) => page.getByRole('dialog')
const violations = async (page: Page) => (await new AxeBuilder({ page }).analyze()).violations

test.use({ contextOptions: { reducedMotion: 'reduce' } })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T09:00:00')) // a Sunday
})

test('one home until someone turns on two, and nothing is lost when it is off again', async ({ page }) => {
  await open(page, 'home', 'sample=flatmates&shared=0&as=ari')
  await page.getByRole('button', { name: /^Sam/ }).first().click()
  await expect(sheet(page).getByRole('heading', { name: 'Sam' })).toBeVisible()
  await expect(sheet(page).getByRole('button', { name: /^Lives in/ })).toHaveCount(0)
  await sheet(page).getByRole('button', { name: 'Close' }).click()

  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByRole('link', { name: 'The home', exact: true }).click()
  await page.getByRole('checkbox', { name: /two homes/ }).check()
  await page.getByLabel('First home').fill('Hill')
  await page.getByLabel('Second home').fill('hill')
  await expect(page.getByText('The two need different names.')).toBeVisible()
  await page.getByLabel('Second home').fill('River')
  await page.getByRole('button', { name: 'Save' }).click()
  expect(await violations(page)).toEqual([])

  await open(page, 'home', 'sample=flatmates&shared=0&as=ari')
  await expect(page.getByRole('region', { name: 'River' }).getByText('Nobody today')).toBeVisible()
  await page.getByRole('button', { name: /^Sam/ }).first().click()
  await sheet(page).getByRole('button', { name: 'Lives in…' }).click()
  await sheet(page).getByRole('button', { name: 'River' }).click()
  await sheet(page).getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('region', { name: 'River' }).getByText('Sam')).toBeVisible()

  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByRole('link', { name: 'The home', exact: true }).click()
  await page.getByRole('checkbox', { name: /two homes/ }).uncheck()
  await expect(page.getByLabel('First home')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByLabel('Second home')).toHaveValue('River')
})

test('a rhythm, and a day tapped into the other home', async ({ page }) => {
  await open(page, 'home')
  await expect(page.getByRole('region', { name: 'In town' }).getByRole('listitem')).toHaveCount(3)
  await expect(page.getByRole('region', { name: 'In town' })).toContainText('Bo until 20 December')
  await page
    .getByRole('button', { name: /^Bo/ })
    .or(page.getByRole('button', { name: /Bo$/ }))
    .first()
    .click()
  await sheet(page).getByRole('button', { name: 'Lives in: In town, By the river' }).click()
  await expect(sheet(page).getByRole('button', { name: 'A week each' })).toHaveAttribute('aria-pressed', 'true')
  const day = (name: string) => sheet(page).getByRole('button', { name })
  await day('Wednesday 23 December: By the river').click()
  await day('Thursday 24 December: By the river').click()
  await expect(day('Thursday 24 December: In town')).toBeVisible()
  expect(await violations(page)).toEqual([])
  await sheet(page).getByRole('button', { name: 'Save' }).click()
  await page.getByRole('link', { name: 'Calendar' }).click()
  await expect(page.getByRole('region', { name: 'Monday 21 December' })).toContainText(/Bo\s+to By the river/)
  await expect(page.getByRole('region', { name: 'Wednesday 23 December' })).toContainText(/Bo\s+to In town/)
  await expect(page.getByRole('region', { name: 'Thursday 24 December' })).toContainText('In town: Kai and Bo')
  expect(await violations(page)).toEqual([])
})

test('Today says it the day before, also in the kitchen, where it cannot be changed', async ({ page }) => {
  await open(page, 'today')
  await expect(page.getByRole('listitem').filter({ hasText: /Bo\s+to By the river/ })).toContainText('Tomorrow')
  await open(page, 'today', 'sample=centre&shared=1')
  await expect(page.getByRole('listitem').filter({ hasText: /Bo\s+to By the river/ })).toBeVisible()
  await open(page, 'home', 'sample=centre&shared=1')
  await page.getByRole('button', { name: /Bo/ }).first().click()
  await expect(sheet(page).getByRole('heading', { name: 'Bo' })).toBeVisible()
  await expect(sheet(page).getByRole('button', { name: /^Lives in/ })).toHaveCount(0)
})

test('a room is in one home, and Today has what there is to do where one is', async ({ page }) => {
  await open(page, 'today', 'sample=centre&shared=0&as=toni') // Toni lives by the river
  await expect(page.getByText('Rake the leaves')).toBeVisible()
  await expect(page.getByText('Cook', { exact: true })).toHaveCount(0)
  await open(page, 'today', 'sample=centre&shared=0&as=kai') // in town today
  await expect(page.getByText('Cook', { exact: true })).toBeVisible()
  await expect(page.getByText('Rake the leaves')).toHaveCount(0)

  await open(page, 'cleaning', 'sample=centre&shared=0&as=kai')
  await page.getByRole('button', { name: /^Garden By the river/ }).click()
  await sheet(page).getByRole('button', { name: 'Change the area' }).click()
  await sheet(page).getByRole('button', { name: 'In town' }).click()
  expect(await violations(page)).toEqual([])
  await sheet(page).getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('button', { name: /^Garden In town/ })).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: /^Garden By the river/ })).toBeVisible()
})

test('a shared screen is told where it is', async ({ page }) => {
  await open(page, 'today', 'sample=centre&shared=1')
  await expect(page.getByText('Rake the leaves')).toBeVisible()
  await expect(page.getByText('Cook', { exact: true })).toBeVisible()
  await open(page, 'settings', 'sample=centre&shared=1')
  await page.getByRole('group', { name: 'Where is this screen?' }).getByRole('button', { name: 'By the river' }).click()
  expect(await violations(page)).toEqual([])
  await open(page, 'today', 'sample=centre&shared=1')
  await expect(page.getByText('Rake the leaves')).toBeVisible()
  await expect(page.getByText('Cook', { exact: true })).toHaveCount(0)
})
