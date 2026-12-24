import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, at: string, query = 'shared=0') => {
  await page.goto(`/?lang=en&sample=generations&${query}#/${at}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
}
const sheet = (page: Page) => page.getByRole('dialog')

test.use({ viewport: { width: 390, height: 844 }, contextOptions: { reducedMotion: 'reduce' } })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00')) // a Wednesday
})

test('the places never move, and + is on every screen', async ({ page }) => {
  await open(page, 'today')
  const places = () =>
    page
      .getByRole('navigation')
      .filter({ has: page.getByRole('link', { name: 'Calendar' }) })
      .getByRole('link')
      .evaluateAll((all) => all.map((a) => Math.round(a.getBoundingClientRect().x)))
  const first = await places()
  expect(first).toHaveLength(5)
  for (const at of ['calendar', 'lists', 'meals', 'home', 'cleaning', 'settings']) {
    await open(page, at)
    const add = page.getByRole('button', { name: /^(Add something|New appointment)$/ })
    await expect(add).toBeVisible()
    expect(await places()).toEqual(first)
  }
})

test('+ begins with what the screen is for, and an example says what it is itself', async ({ page }) => {
  await open(page, 'lists')
  await page.getByRole('button', { name: 'Add something' }).click()
  await sheet(page).getByRole('textbox').fill('something new')
  await expect(sheet(page).getByRole('button', { name: 'Shopping', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await sheet(page).getByRole('textbox').fill('')
  await sheet(page).getByRole('button', { name: /^Bins/ }).click()
  await expect(sheet(page).getByRole('button', { name: 'Chore', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('a chore can be finished from its sheet', async ({ page }) => {
  await open(page, 'today')
  await page.getByRole('button', { name: /^Hang the washing/ }).click()
  await sheet(page).getByRole('button', { name: 'Done', exact: true }).click()
  await expect(page.getByText('Hang the washing: done')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: /^Hang the washing/ })).toBeVisible()
})

test('what the day has opens from its pill', async ({ page }) => {
  await open(page, 'today')
  const pills = page.getByRole('list', { name: 'The day' })
  await pills.getByRole('button', { name: /^Dinner/ }).click()
  await expect(sheet(page).getByRole('group', { name: /cook/i })).toBeVisible()
  await page.keyboard.press('Escape')
  await pills.getByRole('button', { name: /Appointment|Visit/ }).click()
  // It says whose it is.
  await expect(sheet(page).getByText(/^Noor · 11:00/)).toBeVisible()
})

test('the field of Shopping stays where it is, and finishes the word', async ({ page }) => {
  await open(page, 'lists')
  const field = page.getByRole('textbox')
  await field.fill('something new')
  await field.press('Enter')
  await expect(page.getByRole('checkbox', { name: 'something new' })).toHaveCount(1)
  await expect(field).toBeInViewport()
  await field.fill('salt, 2 wat')
  await page.getByRole('button', { name: 'water' }).click()
  await expect(field).toHaveValue('')
  await expect(field).toBeFocused()
  await expect(page.getByRole('checkbox', { name: 'water 2' })).toHaveCount(1)
  await expect(page.getByRole('checkbox', { name: 'salt' })).toHaveCount(1)
})

test('the week of meals begins with today', async ({ page }) => {
  await open(page, 'meals')
  const monday = page.getByRole('region', { name: 'Monday 14 December' })
  await expect(monday).toBeHidden()
  await page.getByRole('button', { name: 'Earlier this week' }).click()
  await expect(monday).toBeVisible()
})

test('the table of meals has ideas too', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 })
  await open(page, 'meals', 'shared=1')
  const yes = page.getByRole('button', { name: /^Yes: / }).first()
  const dish = /^Yes: (.*), /.exec((await yes.getAttribute('aria-label'))!)![1]
  await yes.click()
  await expect(page.getByText(`${dish}: added`).or(page.getByText(`Added: ${dish}`))).toBeVisible()
})

test('the calendar has meals and chores as well, until told not to', async ({ page }) => {
  await open(page, 'calendar')
  const tomorrow = page.getByRole('region', { name: 'Thursday 17 December' })
  await expect(tomorrow.getByRole('button', { name: /^Clean the fridge/ })).toBeVisible()
  await expect(tomorrow.getByRole('button', { name: /^Leftovers/ })).toBeVisible()
  await tomorrow.getByRole('button', { name: /^Clean the fridge/ }).click()
  await expect(sheet(page).getByRole('heading', { name: 'Clean the fridge' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Meals and chores' }).click()
  await expect(tomorrow.getByRole('button', { name: /^Clean the fridge/ })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Meals and chores' })).toHaveAttribute('aria-pressed', 'false')
})
