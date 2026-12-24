import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// The home's own name for stars, stars that wait for a yes, rewards and school days (OpenSpec changes stars-own-name,
// stars-wait-for-a-yes, rewards and school-days).
const open = (page: Page, query: string, screen = 'today') =>
  page.goto(`/?lang=en&sample=generations&${query}#/${screen}`)
const wednesday = async (page: Page) => {
  const at = new Date()
  at.setHours(10, 0, 0, 0)
  at.setDate(at.getDate() + ((3 - at.getDay() + 7) % 7))
  await page.clock.setFixedTime(at)
}
const audit = async (page: Page) => {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)))
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0].html}`)).toEqual([])
}
const today = (page: Page) => page.getByRole('link', { name: 'Today' }).click()
const close = (page: Page) => page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()

test('a reward is asked for on the tablet, once the stars are there, and had with a yes', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 })
  await wednesday(page)
  await open(page, 'shared=0', 'settings/home')
  await page.getByLabel('Count stars for chores').check()
  await page.getByLabel('What you call them').fill('Tokens')
  await page.getByLabel('What you call them').press('Enter')
  await page.getByRole('group', { name: 'Whose wait for a yes' }).getByRole('button', { name: 'Bo' }).click()
  await page.getByLabel('Rewards for stars').check()
  await page.getByRole('button', { name: 'The home’s rewards' }).click()
  await page.getByRole('button', { name: /Ice cream together/ }).click()
  await page.getByRole('button', { name: 'Add a reward' }).click()
  await page.getByLabel('What?').fill('Stay up late')
  await page.getByLabel('Price', { exact: true }).fill('1')
  await audit(page)
  await page.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByRole('dialog').getByRole('listitem').first()).toContainText('Stay up late')
  await audit(page)
  await close(page)
  await audit(page)

  // On the tablet Bo does a chore, and its stars wait.
  await open(page, 'shared=1')
  const column = page.getByRole('region', { name: 'Bo' })
  await column.getByRole('listitem').getByRole('button').first().click()
  await expect(page.getByRole('status')).toContainText('waiting for a yes')
  await page.getByRole('button', { name: 'Tokens' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Rewards for Bo' }).click()
  const sheet = page.getByRole('dialog', { name: 'Rewards for Bo' })
  await expect(sheet).toContainText(/waits? for a yes/)
  await expect(sheet.getByRole('button', { name: /Ask for it/ })).toHaveCount(0)
  await audit(page)

  // On their own phone, someone else says yes.
  await open(page, 'shared=0')
  await expect(page.getByRole('region', { name: 'Really done?' })).toBeVisible()
  await audit(page)
  await page.getByRole('button', { name: /^Yes: / }).click()
  await expect(page.getByRole('region', { name: 'Really done?' })).toHaveCount(0)

  await open(page, 'shared=1')
  await page.getByRole('button', { name: 'Tokens' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Rewards for Bo' }).click()
  await sheet.getByRole('button', { name: 'Ask for it: Stay up late' }).click()
  await expect(sheet.getByRole('button', { name: 'Take back: Stay up late' })).toBeVisible()

  await open(page, 'shared=0')
  await expect(page.getByText('Bo asks for')).toBeVisible()
  await audit(page)
  await page.getByRole('button', { name: 'Yes: Bo, Stay up late' }).click()
  await expect(page.getByText('Bo asks for')).toHaveCount(0)
})

test('"Not yet" gives the chore back', async ({ page }) => {
  await wednesday(page)
  await open(page, 'shared=0', 'settings/home')
  await page.getByLabel('Count stars for chores').check()
  await page.getByRole('group', { name: 'Whose wait for a yes' }).getByRole('button', { name: 'Bo' }).click()
  await open(page, 'shared=1')
  const first = page.getByRole('region', { name: 'Bo' }).getByRole('listitem').getByRole('button').first()
  const title = (await first.locator('span.block').first().textContent())!
  await first.click()
  await expect(page.getByRole('status')).toContainText('waiting for a yes')
  await open(page, 'shared=0')
  await page.getByRole('button', { name: `Not yet: ${title}` }).click()
  await expect(page.getByRole('status')).toContainText(`${title}: to do again`)
  await open(page, 'shared=1')
  await expect(page.getByRole('region', { name: 'Bo' })).toContainText(title)
})

test('a chore on certain days, left out on days without school', async ({ page }) => {
  await wednesday(page)
  await open(page, 'shared=0', 'settings/home')
  const holidays = page.getByRole('region', { name: 'Days without school' }).getByRole('button').first()
  await holidays.click()
  const day = (n: number) =>
    page.evaluate((d) => {
      const at = new Date(Date.now() + d * 86_400_000)
      return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`
    }, n)
  await page.getByRole('button', { name: 'Several days' }).click()
  await page.getByLabel('From').fill(await day(0))
  await page.getByLabel('To', { exact: true }).fill(await day(3))
  await page.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(1)
  await audit(page)
  await close(page)

  await today(page)
  await page.getByRole('button', { name: 'Add something' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('What').fill('Pack the school bag')
  await form.getByRole('button', { name: 'Details' }).click()
  await form.getByLabel('Again').selectOption('On certain days')
  await expect(form.getByRole('button', { name: 'Friday' })).toHaveAttribute('aria-pressed', 'true')
  await expect(form.getByRole('button', { name: 'Sunday' })).toHaveAttribute('aria-pressed', 'false')
  await form.getByLabel('Not on days without school').check()
  await audit(page)
  await form.getByRole('group', { name: 'Who?' }).getByRole('button', { name: 'Ari' }).click()
  await form.getByRole('button', { name: 'Add', exact: true }).click()
  // Wednesday to Saturday are holidays: Monday is its first day.
  await expect(page.getByRole('region', { name: 'Yours today' })).not.toContainText('Pack the school bag')
  await expect(page.getByText('Pack the school bag').last()).toBeVisible()
})
