import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, query: string, screen = 'today') => {
  await page.goto(`/?lang=en&${query}#/${screen}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
}
const group = (page: Page, name: string) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name, exact: true }) })
    .or(page.getByRole('region', { name, exact: true }))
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
      await expect(page.getByRole('region', { name: 'Yours today' })).toHaveCount(0)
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
    await expect(group(page, 'Up for grabs')).toContainText('Pick up the parcel')
    await expect(group(page, 'Yours today')).toContainText('Hang the washing')
  })

  test('is not for one chore of one’s own', async ({ page }) => {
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
        await open(page, `sample=${sample}&shared=${shared}`, 'today/days')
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

  test('the resting clock distinguishes noon from midnight in 12-hour time', async ({ page }) => {
    await page.clock.setFixedTime(at(12))
    await open(page, 'sample=generations&shared=1', 'settings')
    await page.getByRole('group', { name: 'Time format' }).getByRole('button', { name: '12-hour' }).click()
    const show = page.getByRole('button', { name: 'Show it now' })
    await show.click()
    await expect(rest(page).getByText('12:00 PM', { exact: true })).toBeVisible()
    await expect(rest(page).getByText('Glass bins', { exact: true })).toBeVisible() // what lasts all day, by name
    await rest(page).press('Escape')
    await page.clock.setFixedTime(at(0))
    await show.click()
    await expect(rest(page).getByText('12:00 AM', { exact: true })).toBeVisible()
  })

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
      'Up for grabsEmpty the dishwasherand 1 more',
      'Feed the cat',
    ])
      await expect(rest(page)).toContainText(what)
    await page.clock.runFor(minutes(1))
    await expect(rest(page)).toContainText('9:36')
    // Where the first chore is, which is its tick.
    const tick = page.getByRole('button', { name: 'Done: Set the table' })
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

test.describe('The kitchen tablet, for everyone', () => {
  test.use({ viewport: tablet, contextOptions: { reducedMotion: 'reduce' } })
  const columns = (page: Page) =>
    page.locator('main section[aria-labelledby^="col-"]:not([aria-labelledby="col-anyone"])')
  const names = async (page: Page) =>
    await columns(page).evaluateAll((all) =>
      all.map((s) => document.getElementById(s.getAttribute('aria-labelledby')!)!.textContent),
    )

  test('a large column for each person, those without an account first', async ({ page }) => {
    await open(page, 'sample=generations&shared=1')
    expect((await names(page)).slice(0, 2)).toEqual(['Bo', 'Luce'])
    const row = page.getByRole('button', { name: 'Done: Set the table' })
    expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(64)
    const size = (where: ReturnType<Page['getByText']>) =>
      where.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    expect(await size(page.getByText('Set the table', { exact: true }))).toBeGreaterThanOrEqual(20)
    // Requests are under the people, and a request is no longer the first thing there.
    await expect(page.getByText('Ari, Toni would like you')).toHaveCount(0)
    await fine(page)
  })

  test('someone with nothing left keeps their place until the tablet rests, then joins the row of faces', async ({
    page,
  }) => {
    await page.clock.install()
    await open(page, 'sample=generations&shared=1')
    const before = await names(page)
    await page.getByRole('button', { name: 'Done: Feed the cat' }).click()
    await page.clock.runFor(1000)
    await expect(columns(page).filter({ hasText: 'Luce' })).toContainText('All done')
    expect(await names(page)).toEqual(before)
    await page.clock.runFor(3 * 60_000)
    await expect(columns(page).filter({ hasText: 'Luce' })).toHaveCount(0)
    await expect(page.getByText('All done today').locator('..').getByRole('img', { name: 'Luce' })).toBeVisible()
  })

  test('a face goes through their chores one at a time, and back to everyone', async ({ page }) => {
    await page.clock.install()
    await open(page, 'sample=generations&shared=1')
    await page.getByRole('button', { name: /^Bo .*One at a time/ }).click()
    const one = page.getByRole('dialog', { name: 'Bo: one at a time' })
    await expect(one.getByRole('heading', { name: 'Set the table' })).toBeVisible()
    await expect(one.getByRole('button', { name: 'Later' })).toHaveCount(0)
    await one.getByRole('button', { name: 'Done', exact: true }).click()
    await expect(one.getByRole('heading', { name: 'All done, Bo' })).toBeVisible()
    await fine(page)
    await page.clock.runFor(8_500)
    await expect(one).toHaveCount(0)
    await expect(columns(page).filter({ hasText: 'Bo' })).toContainText('All done')
  })

  test('the home chooses the order, with Undo', async ({ page }) => {
    await page.setViewportSize(phone)
    await open(page, 'sample=generations&shared=0', 'home')
    await page.getByRole('button', { name: 'Order on the kitchen tablet' }).click()
    const sheet = page.getByRole('dialog', { name: 'Order on the kitchen tablet' })
    await expect(sheet.getByRole('listitem').first()).toContainText('Bo')
    await sheet.getByRole('button', { name: 'Move Bo later' }).click()
    await expect(sheet.getByRole('listitem').first()).toContainText('Luce')
    await sheet.getByRole('button', { name: 'Undo' }).click()
    await expect(sheet.getByRole('listitem').first()).toContainText('Bo')
    await sheet.getByRole('button', { name: 'Move Bo later' }).click()
    await expect(sheet.getByRole('listitem').first()).toContainText('Luce')
    await expect(sheet.getByRole('button', { name: 'Move Luce earlier' })).toBeDisabled()
    await fine(page)
    await page.setViewportSize(tablet)
    await open(page, 'sample=generations&shared=1')
    expect((await names(page)).slice(0, 2)).toEqual(['Luce', 'Bo'])
  })

  test('a chore of another day says since when, and one of today does not', async ({ page }) => {
    await page.setViewportSize(tablet)
    await open(page, 'sample=flatmates&shared=1')
    await expect(page.getByRole('button', { name: /Take the glass down/ })).toContainText('from yesterday')
    await expect(page.getByRole('button', { name: /Dishes/ })).not.toContainText('from')
    await fine(page)
  })

  test('a picture is guessed, and can be chosen', async ({ page }) => {
    await page.setViewportSize(phone)
    await open(page, 'sample=generations&shared=0')
    const change = async () => {
      await page.getByRole('button', { name: /^Hang the washing/ }).click()
      await page.getByRole('dialog', { name: 'Hang the washing' }).getByRole('button', { name: 'Change' }).click()
      return page.getByRole('dialog', { name: 'Change the chore' })
    }
    let form = await change()
    await expect(form.getByText('Guessed from the title.')).toBeVisible()
    await form.getByRole('button', { name: 'Plants' }).click()
    await expect(form.getByRole('button', { name: 'Plants' })).toHaveAttribute('aria-pressed', 'true')
    await expect(form.getByText('Chosen for this chore.')).toBeVisible()
    await form.getByRole('button', { name: 'Save' }).click()
    await expect(form).toHaveCount(0)
    form = await change()
    await expect(form.getByRole('button', { name: 'Plants' })).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Undo' }).click()
    form = await change()
    await expect(form.getByText('Guessed from the title.')).toBeVisible()
    await form.getByRole('button', { name: 'Plants' }).click()
    await form.getByRole('button', { name: 'Guess it from the title' }).click()
    await expect(form.getByText('Guessed from the title.')).toBeVisible()
  })
})
