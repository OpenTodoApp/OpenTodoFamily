import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, screen: string, query = '') => {
  await page.goto('about:blank')
  await page.goto(`/?lang=en&sample=generations${query || '&shared=0'}#/${screen}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
}
const home = (page: Page) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: 'Your home', exact: true }) })
const colourOf = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--act').trim())
const audit = async (page: Page) =>
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([])
const behind = (page: Page) => page.locator('img.home-picture')

test.describe('The look of the home', () => {
  for (const colorScheme of ['light', 'dark'] as const)
    test(`every colour can be chosen and is there at once next time: ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await open(page, 'settings/home')
      const choices = home(page).getByRole('group', { name: 'Colour' }).getByRole('button')
      await expect(choices).toHaveCount(10)
      const plain = await colourOf(page)
      const seen = new Set([plain])
      for (const choice of await choices.all()) {
        await choice.click()
        await expect(choice).toHaveAttribute('aria-pressed', 'true')
        seen.add(await colourOf(page))
        await audit(page)
      }
      expect(seen.size).toBe(10)
      await home(page).getByRole('button', { name: 'Sky' }).click()
      const sky = await colourOf(page)
      await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute('content', /^oklch/)
      await open(page, 'today')
      expect(await colourOf(page)).toBe(sky)
      await audit(page)
      await open(page, 'settings/home')
      await home(page).getByRole('button', { name: 'Green' }).click()
      expect(await colourOf(page)).toBe(plain)
      await page.getByRole('button', { name: 'Undo' }).click()
      await expect.poll(() => colourOf(page)).toBe(sky)
    })

  for (const colorScheme of ['light', 'dark'] as const)
    test(`the sky of Today is over every place: ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 390, height: 844 })
      const skies = new Set<string>()
      for (const screen of ['today', 'calendar', 'lists', 'cleaning', 'meals', 'home', 'settings']) {
        await open(page, screen)
        const sky = page.locator('.scene[aria-hidden]')
        await expect(sky).toHaveCount(1)
        skies.add(await sky.evaluate((e) => getComputedStyle(e).backgroundColor))
        await audit(page)
      }
      expect(skies.size).toBe(1)
    })

  for (const view of ['calendar', 'calendar/people'])
    test(`on the kitchen tablet the name of an appointment is on one line: ${view}`, async ({ page }) => {
      // A Thursday: both are in the same week.
      await page.clock.setFixedTime(new Date('2026-12-24T10:00:00'))
      await page.setViewportSize({ width: 1180, height: 820 })
      await open(page, view, '&shared=1')
      for (const name of ['Swimming', 'Appointment']) {
        const title = page.locator('main').getByText(name, { exact: true })
        const lines = await title.first().evaluate((e) => {
          const range = document.createRange()
          range.selectNodeContents(e)
          return new Set([...range.getClientRects()].filter((r) => r.width > 1).map((r) => r.top)).size
        })
        expect(lines).toBe(1)
      }
    })

  for (const colorScheme of ['light', 'dark'] as const)
    test(`a picture is behind the titles and fills the tablet at rest: ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 390, height: 844 })
      await open(page, 'settings/home')
      const chooser = page.waitForEvent('filechooser')
      await home(page).getByRole('button', { name: 'Choose a picture' }).click()
      await (await chooser).setFiles('e2e/files/evening.jpg')
      const shown = home(page).getByRole('img', { name: 'The picture of your home' })
      await expect(shown).toBeVisible()
      expect(await shown.evaluate((i: HTMLImageElement) => Math.max(i.naturalWidth, i.naturalHeight))).toBe(1600)
      for (const screen of ['today', 'calendar', 'lists', 'cleaning', 'meals', 'home']) {
        await open(page, screen)
        await expect(behind(page)).toBeVisible()
        await expect(page.locator('.scene[aria-hidden]')).toHaveCount(0)
        await audit(page)
        // It is gone where the small grey text begins.
        const melted = await behind(page).evaluate((i) => i.getBoundingClientRect().top + i.clientHeight * 0.78)
        const grey = await page.locator('main section h2, main [role=group]').first().boundingBox()
        if (grey) expect(grey.y).toBeGreaterThanOrEqual(melted - 1)
      }
      await page.setViewportSize({ width: 1180, height: 820 })
      await open(page, 'settings', '&shared=1')
      await expect(home(page)).toHaveCount(0)
      await page.getByRole('button', { name: 'Show it now' }).click()
      const rest = page.getByRole('dialog', { name: 'When nobody touches it' })
      await expect(rest.locator('img').first()).toBeVisible()
      await audit(page)
      await page.mouse.click(300, 300)
      await open(page, 'settings/home')
      await home(page).getByRole('button', { name: 'Remove' }).click()
      await expect(behind(page)).toHaveCount(0)
      await page.getByRole('button', { name: 'Undo' }).click()
      await expect(behind(page)).toBeVisible()
    })

  for (const colorScheme of ['light', 'dark'] as const)
    test(`a home can have nothing behind the titles: ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 390, height: 844 })
      const sky = page.locator('.scene[aria-hidden]')
      await open(page, 'settings/home')
      await home(page).locator('input[type=file]').setInputFiles('e2e/files/evening.jpg')
      await expect(behind(page)).toBeVisible()
      const choice = home(page).getByRole('checkbox', { name: 'Picture at the top of each page' })
      await choice.uncheck()
      for (const screen of ['today', 'calendar', 'lists', 'cleaning', 'meals', 'home', 'settings/home']) {
        await open(page, screen)
        await expect(behind(page)).toHaveCount(0)
        await expect(sky).toHaveCount(0)
        await audit(page)
      }
      // The picture is kept, for the tablet at rest and for when it is wanted again.
      await expect(home(page).getByRole('img', { name: 'The picture of your home' })).toBeVisible()
      await choice.check()
      await expect(behind(page)).toBeVisible()
      await page.getByRole('button', { name: 'Undo' }).click()
      await expect(behind(page)).toHaveCount(0)
      await home(page).getByRole('button', { name: 'Remove' }).click()
      await expect(sky).toHaveCount(0)
      await choice.check()
      await expect(sky).toHaveCount(1)
    })

  test('is not for someone whose role may not change people', async ({ page }) => {
    await open(page, 'settings/home', '&shared=0&as=luce')
    await expect(page.getByRole('link', { name: 'The home', exact: true })).toBeVisible()
    await expect(home(page)).toHaveCount(0)
  })

  test('a file that is no picture changes nothing', async ({ page }) => {
    await open(page, 'settings/home')
    await home(page)
      .locator('input[type=file]')
      .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('no') })
    await expect(home(page).getByRole('alert')).toContainText('cannot be read')
    await expect(behind(page)).toHaveCount(0)
  })
})
