import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { openNextOther } from './others'

const at = async (page: Page, hour: number, query: string, screen = 'today') => {
  const time = new Date()
  time.setHours(hour, 0, 0, 0)
  await page.clock.install({ time })
  await page.goto(`/?lang=en&${query}#/${screen}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
}
const lit = (page: Page) => page.locator('.scene [data-lit]')
/** Which drawings a part of the page shows, by their names. */
const drawn = (page: Page, where: string) =>
  page
    .locator(where)
    .first()
    .locator('use')
    .evaluateAll((all) => all.map((u) => u.getAttribute('href')!.split('#')[1]))

test.describe('The house on top of Today', () => {
  test('a window for each chore done, whoever did it, and Undo puts it out', async ({ page }) => {
    await at(page, 10, 'sample=generations&shared=0')
    await expect(lit(page)).toHaveCount(0)
    await page.getByRole('button', { name: 'Done: Hang the washing' }).click()
    await expect(lit(page)).toHaveCount(1)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(lit(page)).toHaveCount(0)
  })

  test('all of them when nothing is left, and unlit again the next day', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await at(page, 23, 'sample=river&shared=0')
    const ticks = page.getByRole('button', { name: /^Done:/ })
    for (let left = await ticks.count(); left > 0; left = await ticks.count()) {
      await page.clock.runFor(1000) // another tap, not the second half of a double one
      await ticks.first().click()
      await expect(ticks).toHaveCount(left - 1)
      if (left === 1) await openNextOther(page)
    }
    await expect(lit(page)).toHaveCount(8)
  })

  for (const [name, hour, colorScheme] of [
    ['by day', 10, 'light'],
    ['in the evening', 18, 'light'],
    ['in the dark', 23, 'dark'],
  ] as const)
    for (const [viewport, shared] of [
      [{ width: 320, height: 640 }, 0],
      [{ width: 390, height: 844 }, 0],
      [{ width: 1180, height: 820 }, 1],
      [{ width: 1440, height: 900 }, 0],
    ] as const)
      test(`${name} at ${viewport.width}: reads, and nothing to scroll sideways`, async ({ page }) => {
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
        await page.setViewportSize(viewport)
        await at(page, hour, `sample=generations&shared=${shared}`)
        expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([])
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
      })

  test('is only on Today', async ({ page }) => {
    await at(page, 10, 'sample=generations&shared=0')
    await expect(page.locator('.scene .window')).toHaveCount(8)
    await page.getByRole('link', { name: 'Calendar' }).click()
    await expect(page.getByRole('heading', { name: 'Calendar', level: 1 })).toBeVisible()
    await expect(page.locator('.scene .window')).toHaveCount(0)
  })
})

test.describe('Faces', () => {
  test('are happy once their part is done, and asleep at night', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await at(page, 10, 'sample=flatmates&shared=0')
    expect(await drawn(page, 'header a[href="#/settings"]')).toEqual(['cat', 'cat-awake'])
    await page.getByRole('button', { name: 'Done: Water the plants' }).click()
    await expect(page.getByRole('region', { name: 'Your part is done' })).toBeVisible()
    expect(await drawn(page, 'header a[href="#/settings"]')).toEqual(['cat', 'cat-happy'])
    await page.clock.runFor(12 * 3600_000 + 120_000)
    expect(await drawn(page, 'header a[href="#/settings"]')).toEqual(['cat', 'cat-asleep'])
  })

  test('a thing has no eyes, and things are offered first', async ({ page }) => {
    await at(page, 10, 'sample=generations&shared=0', 'settings')
    await page.getByRole('button', { name: /^Ari/ }).click()
    await page.getByRole('button', { name: 'Photo or drawing' }).click()
    const drawings = page.getByRole('dialog').getByRole('group', { name: 'Drawing' }).getByRole('button')
    await expect(drawings).toHaveCount(48)
    await expect(drawings.first()).toHaveAccessibleName('Leaf')
    await expect(drawings.first().locator('use')).toHaveCount(1)
    await expect(drawings.last().locator('use')).toHaveCount(2)
  })
})

test('Home is a house whose rooms open, and the others show what they have in Today', async ({ page }) => {
  await page.goto('/?sample=generations&lang=en&shared=0#/home')
  const rooms = page.getByRole('list', { name: 'Rooms and areas' }).getByRole('button')
  await expect(rooms).toHaveCount(5)
  await rooms.filter({ hasText: 'Bathroom' }).click()
  await expect(page.getByRole('dialog', { name: 'Bathroom' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: 'Today' }).click()
  const bo = page.getByRole('group', { name: 'Everyone else' }).getByRole('button', { name: 'Bo' })
  await expect(bo).toHaveAttribute('aria-expanded', 'false')
  await expect(bo.locator('svg').last()).toBeVisible()
  await expect(page.getByText('Set the table')).toHaveCount(0)
  await bo.click()
  await expect(page.getByText('Set the table')).toBeVisible()
  await bo.click()
  await expect(page.getByText('Set the table')).toHaveCount(0)
})

test('with motion, one place fades into the next', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/?sample=generations&lang=en&shared=0')
  for (const name of ['Calendar', 'Lists', 'Meals', 'Home']) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
  }
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Meals')
})
