import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, query: string, screen = 'today') => {
  const morning = new Date()
  morning.setHours(9, 30, 0, 0)
  await page.clock.setFixedTime(morning)
  await page.goto('about:blank')
  await page.goto(`/?lang=en&sample=generations&${query}#/${screen}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
  const fold = page.getByRole('button', { name: 'The day', expanded: false }).first()
  if (await fold.isVisible()) await fold.click()
}
const group = (page: Page, name: string) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name, exact: true }) })
    .or(page.getByRole('region', { name, exact: true }))
const event = (page: Page, title: string) =>
  page.getByRole('list', { name: 'Calendars' }).getByRole('listitem').filter({ hasText: title })
const audit = async (page: Page) =>
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([])
const choose = (page: Page, way: string, who: string) =>
  page.getByRole('dialog').getByRole('group', { name: way }).getByRole('button', { name: who }).click()

test.describe('Who takes, who picks up', () => {
  for (const [width, height, colorScheme] of [
    [390, 844, 'light'],
    [320, 640, 'dark'],
    [1280, 900, 'light'],
  ] as const)
    test(`two chores from an appointment: ${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await open(page, 'shared=0')
      await event(page, 'Dentist').getByRole('button').click()
      const sheet = page.getByRole('dialog', { name: 'Dentist' })
      await expect(sheet).toContainText('15:30 – 16:00 · 3 Green Street')
      await expect(sheet.getByRole('button', { name: 'Bo', exact: true })).toHaveCount(0)
      await choose(page, 'Who drops off?', 'Ari')
      await choose(page, 'Who picks up?', 'Anyone')
      await audit(page)
      await sheet.getByRole('button', { name: 'Save' }).click()
      await expect(sheet).toHaveCount(0)
      await expect(event(page, 'Dentist')).toContainText(/Ari drops off\s*Who picks up\?/)
      await expect(group(page, 'Yours today').getByRole('listitem').filter({ hasText: 'Drop off Bo: Dentist' })).toContainText('15:30') // prettier-ignore
      await expect(group(page, 'Up for grabs').getByRole('listitem').filter({ hasText: 'Pick up Bo: Dentist' })).toContainText('16:00') // prettier-ignore
      await audit(page)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

      // A change of plan: the same chore changes hands, and nobody has to pick up.
      await event(page, 'Dentist').getByRole('button').click()
      await choose(page, 'Who drops off?', 'Toni')
      await choose(page, 'Who picks up?', 'Anyone')
      await sheet.getByRole('button', { name: 'Save' }).click()
      await expect(event(page, 'Dentist')).toContainText('Toni drops off')
      await expect(page.getByText('Pick up Bo')).toHaveCount(0)
      const toni = group(page, 'Everyone else').getByRole('button', { name: 'Toni' })
      if (await toni.isVisible()) await toni.click()
      await expect(page.getByRole('button', { name: /^Drop off Bo/ })).toHaveCount(1)
      await page.getByRole('button', { name: 'Undo' }).click()
      await expect(event(page, 'Dentist')).toContainText(/Ari drops off\s*Who picks up\?/)
    })

  test('in the next days', async ({ page }) => {
    await open(page, 'shared=0', 'today/days')
    await event(page, 'Swimming').getByRole('button').click()
    await choose(page, 'Who drops off?', 'Ari')
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
    await expect(page.locator('main')).toContainText('Drop off Bo: Swimming')
    await expect(event(page, 'Swimming')).toContainText('Ari drops off')
  })

  test('not for bin days, nor for someone whose role may not change chores', async ({ page }) => {
    await open(page, 'shared=0')
    await expect(event(page, 'Glass bins')).toBeVisible()
    await expect(event(page, 'Glass bins').getByRole('button')).toHaveCount(0)
    await open(page, 'shared=0&as=luce')
    await expect(event(page, 'Appointment')).toContainText('Kai drops off')
    await expect(event(page, 'Appointment').getByRole('button')).toHaveCount(0)
  })
})
