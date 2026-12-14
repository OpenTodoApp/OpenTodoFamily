import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, query: string, screen = 'today') => {
  await page.goto(`/?lang=en&${query}#/${screen}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
}
const group = (page: Page, name: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true }) })
const at = (hour: number, minute = 0) => {
  const then = new Date()
  then.setHours(hour, minute, 0, 0)
  return then
}
const phone = { width: 390, height: 844 }
const tablet = { width: 1180, height: 820 }

/** Nothing for axe, nothing to scroll sideways, nothing too small for a finger. */
async function fine(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
}

test.describe('One at a time', () => {
  test.use({ viewport: phone, contextOptions: { reducedMotion: 'reduce' } })
  const start = async (page: Page, query = 'sample=generations') => {
    await open(page, query)
    await page.getByRole('button', { name: 'One at a time' }).click()
    return page.getByRole('dialog', { name: 'One at a time' })
  }

  for (const colorScheme of ['light', 'dark'] as const)
    test(`one after the other, to a calm end: ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme })
      const one = await start(page)
      await expect(one.getByRole('heading')).toHaveText('Pick up the parcel before the post office closes')
      await expect(one).not.toContainText('Hang the washing')
      await fine(page)
      await one.getByRole('button', { name: 'Done' }).click()
      await expect(one.getByRole('heading')).toHaveText('Hang the washing')
      await expect(one.getByRole('img', { name: '1 of 2 done' })).toBeVisible()
      await page.waitForTimeout(600) // another tap, not the second half of a double one
      await one.getByRole('button', { name: 'Done' }).click()
      await expect(one.getByRole('heading')).toHaveText('That was all of yours for today.')
      await fine(page)
      await one.getByRole('button', { name: 'Back to Today' }).click()
      await expect(group(page, 'Done today')).toContainText('Hang the washing')
      await expect(page.getByRole('heading', { name: 'Yours' })).toHaveCount(0)
    })

  test('a double tap does one', async ({ page }) => {
    const one = await start(page)
    await one.getByRole('button', { name: 'Done' }).dblclick()
    await expect(one.getByRole('heading')).toHaveText('Hang the washing')
  })

  test('Undo brings it back', async ({ page }) => {
    const one = await start(page)
    await one.getByRole('button', { name: 'Done' }).click()
    await one.getByRole('button', { name: 'Undo' }).click()
    await expect(one.getByRole('heading')).toHaveText(/^Pick up the parcel/)
    await expect(one.getByRole('img', { name: '0 of 2 done' })).toBeVisible()
  })

  test('later changes nothing, and not today makes it anyone’s', async ({ page }) => {
    const one = await start(page)
    await one.getByRole('button', { name: 'Later' }).click()
    await expect(one.getByRole('heading')).toHaveText('Hang the washing')
    await page.waitForTimeout(600)
    await one.getByRole('button', { name: 'Later' }).click()
    await expect(one.getByRole('heading')).toHaveText(/^Pick up the parcel/)
    await page.waitForTimeout(600)
    await one.getByRole('button', { name: 'I can’t today' }).click()
    await expect(one.getByRole('heading')).toHaveText('Hang the washing')
    await page.keyboard.press('Escape')
    await expect(group(page, 'Who can?')).toContainText('Pick up the parcel')
    await expect(group(page, 'Yours')).toContainText('Hang the washing')
  })

  test('is not for one chore, and not for a shared screen', async ({ page }) => {
    await open(page, 'sample=generations&shared=1')
    await expect(page.getByRole('button', { name: 'One at a time' })).toHaveCount(0)
    await open(page, 'sample=generations&shared=0')
    await page.getByRole('button', { name: 'Done: Hang the washing' }).click()
    await expect(page.getByRole('button', { name: 'One at a time' })).toHaveCount(0)
  })
})

test.describe('The next days', () => {
  const days = (page: Page) => page.locator('main section:has(> h2 > span)')

  for (const [viewport, shared] of [
    [phone, 0],
    [tablet, 1],
    [{ width: 320, height: 640 }, 0],
  ] as const)
    for (const sample of ['generations', 'crowd'])
      test(`${sample} at ${viewport.width}: seven days with all they have`, async ({ page }) => {
        await page.setViewportSize(viewport)
        await open(page, `sample=${sample}&shared=${shared}`)
        await page.getByRole('link', { name: 'Next days' }).click()
        await expect(days(page)).toHaveCount(7)
        await fine(page)
        if (sample !== 'generations') return
        const tomorrow = days(page).first()
        await expect(tomorrow.getByRole('heading')).toContainText('tomorrow')
        for (const what of ['Swimming', 'Leftovers', 'Clean the fridge']) await expect(tomorrow).toContainText(what)
        await expect(tomorrow.getByRole('img', { name: 'Toni' })).toBeVisible()
        await expect(days(page).nth(3)).toContainText('Bo’s school play')
        await expect(days(page).nth(5)).toContainText('Nothing planned')
        await expect(page.getByRole('button', { name: /^Done:/ })).toHaveCount(0)
        await page.getByRole('link', { name: 'Back to Today' }).click()
        await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
      })

  test('a chore opens as it does elsewhere', async ({ page }) => {
    await open(page, 'sample=generations', 'today/days')
    await page.getByRole('button', { name: /^Clean the fridge/ }).click()
    await expect(page.getByRole('dialog', { name: 'Clean the fridge' })).toBeVisible()
  })

  test('begins with the new tomorrow after midnight', async ({ page }) => {
    await page.clock.install({ time: at(23, 58) })
    await open(page, 'sample=generations', 'today/days')
    const first = await days(page).first().getByRole('heading').textContent()
    const second = await days(page).nth(1).locator('h2 span').last().textContent()
    await page.clock.runFor(180_000)
    await expect(days(page).first().getByRole('heading')).not.toHaveText(first!)
    await expect(days(page).first().getByRole('heading')).toContainText(second!)
    await expect(days(page)).toHaveCount(7)
  })
})

test.describe('The tablet at rest', () => {
  test.use({ viewport: tablet })
  const rest = (page: Page) => page.getByRole('dialog', { name: 'When nobody touches it' })
  const minutes = (n: number) => n * 60_000

  test('after three minutes it shows the day, and one touch only wakes it', async ({ page }) => {
    await page.clock.install({ time: at(9, 30) })
    await open(page, 'sample=generations&shared=1')
    await page.clock.runFor(minutes(2.5))
    await page.mouse.click(5, 5)
    await page.clock.runFor(minutes(2.5))
    await expect(rest(page)).toHaveCount(0)
    await page.clock.runFor(minutes(0.6))
    await expect(rest(page)).toContainText('9:35')
    for (const what of [
      '11:00',
      'Appointment',
      'Baked pasta',
      'Who can?Empty the dishwasherand 1 more',
      'Feed the cat',
    ])
      await expect(rest(page)).toContainText(what)
    await page.clock.runFor(minutes(1))
    await expect(rest(page)).toContainText('9:36')
    // Where the first chore has its tick.
    const tick = page.locator('button[aria-label="Done: Empty the dishwasher"]')
    const box = (await tick.boundingBox())!
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await expect(rest(page)).toHaveCount(0)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(tick).toBeVisible()
  })

  for (const colorScheme of ['light', 'dark'] as const)
    for (const viewport of [
      tablet,
      { width: 1024, height: 768 },
      { width: 800, height: 1280 },
      { width: 600, height: 960 },
    ])
      for (const sample of ['generations', 'crowd'])
        test(`${sample} fits ${viewport.width}×${viewport.height}, ${colorScheme}`, async ({ page }) => {
          await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
          await page.setViewportSize(viewport)
          await open(page, `sample=${sample}&shared=1`, 'settings')
          await page.getByRole('button', { name: 'Show it now' }).click()
          await expect(rest(page)).toBeVisible()
          await fine(page)
          expect(await rest(page).evaluate((d) => d.scrollHeight - d.clientHeight)).toBeLessThanOrEqual(6)
          await page.keyboard.press('Enter')
          await expect(rest(page)).toHaveCount(0)
        })

  test('never on one person’s device, nor on a phone', async ({ page }) => {
    await page.clock.install({ time: at(9, 30) })
    await open(page, 'sample=generations&shared=0')
    await page.clock.runFor(minutes(5))
    await expect(rest(page)).toHaveCount(0)
    await page.setViewportSize(phone)
    await open(page, 'sample=generations&shared=1', 'settings')
    await expect(page.getByRole('button', { name: 'Show it now' })).toBeHidden()
    await page.clock.runFor(minutes(5))
    await expect(rest(page)).toHaveCount(0)
  })

  test('says when all is done', async ({ page }) => {
    await open(page, 'sample=river&shared=1')
    const ticks = page.getByRole('button', { name: /^Done:/ })
    while (await ticks.count()) {
      await ticks.first().click()
      const asks = page.getByRole('button', { name: 'Someone else' })
      if (await asks.isVisible()) await asks.click()
      await page.waitForTimeout(600)
    }
    await page.getByRole('link', { name: 'Settings' }).click()
    await page.getByRole('button', { name: 'Show it now' }).click()
    await expect(rest(page)).toContainText('All done for today.')
  })

  test('stays on by day, until it is told not to', async ({ page }) => {
    await page.clock.install({ time: at(21, 58) })
    await page.addInitScript(() => {
      const held = { now: 0 }
      Object.assign(window, { held })
      const request = async () => {
        held.now++
        const lock = {
          released: false,
          release: async () => void (lock.released || ((lock.released = true), held.now--)),
        }
        return lock
      }
      Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
    })
    const held = () => page.evaluate(() => (window as unknown as { held: { now: number } }).held.now)
    await open(page, 'sample=generations&shared=1', 'settings')
    await expect.poll(held).toBe(1)
    const stays = page.getByRole('checkbox', { name: 'The screen stays on from 6 to 22' })
    await stays.uncheck()
    await expect.poll(held).toBe(0)
    await page.reload()
    await expect(stays).not.toBeChecked()
    expect(await held()).toBe(0)
    await stays.check()
    await expect.poll(held).toBe(1)
    await page.clock.runFor(minutes(3))
    await expect.poll(held).toBe(0)
  })
})
