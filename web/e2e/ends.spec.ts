import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { openNextOther } from './others'

const open = async (page: Page, query: string, screen = 'today') => {
  await page.goto(`/?lang=en&${query}#/${screen}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
}
const group = (page: Page, name: string) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name, exact: true }) })
    .or(page.getByRole('region', { name, exact: true }))
const audit = async (page: Page) =>
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([])

test.describe('A list is used again', () => {
  for (const colorScheme of ['light', 'dark'] as const)
    test(`from what is ticked, with one Undo: ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.emulateMedia({ colorScheme })
      await open(page, 'sample=generations', 'lists/bags')
      await expect(page.getByText('3 things')).toBeVisible()
      await audit(page)
      await group(page, 'Done').getByRole('button', { name: 'Use it again' }).click()
      await expect(page.getByText('5 things')).toBeVisible()
      await expect(group(page, 'Done')).toHaveCount(0)
      await page.getByRole('button', { name: 'Undo' }).click()
      await expect(page.getByText('3 things')).toBeVisible()
      await expect(group(page, 'Done').getByRole('listitem')).toHaveCount(2)
    })

  test('what was ticked days ago waits behind one button', async ({ page }) => {
    await page.clock.setFixedTime(new Date(Date.now() - 72 * 3_600_000))
    await open(page, 'sample=generations', 'lists/bags')
    await page.getByRole('checkbox', { name: 'Chargers' }).click()
    await expect(group(page, 'Done').getByRole('listitem')).toHaveCount(3)
    await page.clock.setFixedTime(new Date())
    await page.getByRole('link', { name: 'Shopping' }).click()
    await page.getByRole('link', { name: 'Bags for the sea' }).click()
    await expect(group(page, 'Done').getByRole('listitem')).toHaveCount(0)
    await audit(page)
    await page.getByRole('button', { name: 'Show all (3)' }).click()
    await expect(group(page, 'Done').getByRole('listitem')).toHaveCount(3)
    await page.getByRole('link', { name: 'Shopping' }).click()
    await page.getByRole('link', { name: 'Bags for the sea' }).click()
    await group(page, 'Done').getByRole('button', { name: 'Use it again' }).click()
    await expect(page.getByText('5 things')).toBeVisible()
  })

  test('when all of it is done; Shopping does not offer it', async ({ page }) => {
    await open(page, 'sample=generations', 'lists/bags')
    for (const what of ['Food for the cat', 'Chargers', 'Playing cards']) {
      await page.getByRole('checkbox', { name: what }).click()
      await expect(group(page, 'Done')).toContainText(what)
      await page.waitForTimeout(550) // another tap, not the second half of a double one
    }
    await expect(page.getByText('All done.')).toBeVisible()
    await audit(page)
    await page.getByRole('button', { name: 'Use it again' }).click()
    await expect(page.getByText('5 things')).toBeVisible()
    await page.getByRole('link', { name: 'Shopping' }).click()
    await expect(page.getByRole('button', { name: 'Use it again' })).toHaveCount(0)
  })
})

test.describe('A good end', () => {
  test('the circle fills before the row goes, and a double tap does one', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await open(page, 'sample=generations')
    const tick = page.getByRole('button', { name: 'Done: Hang the washing' })
    await tick.evaluate((button) => {
      const seen = new MutationObserver(() => {
        if (button.querySelector('.pops')) document.body.dataset.popped = 'yes'
      })
      seen.observe(button, { subtree: true, attributes: true, childList: true })
    })
    await tick.dblclick()
    await expect(group(page, 'Done today').getByRole('listitem')).toHaveCount(1)
    await expect(page.locator('body')).toHaveAttribute('data-popped', 'yes')
    await expect(group(page, 'Yours today')).toContainText('Pick up the parcel')
  })

  for (const [kind, viewport, shared] of [
    ['phone', { width: 390, height: 844 }, 0],
    ['tablet', { width: 1180, height: 820 }, 1],
  ] as const)
    for (const colorScheme of ['light', 'dark'] as const)
      test(`the day ends with the faces of who did something: ${kind}, ${colorScheme}`, async ({ page }) => {
        await page.setViewportSize(viewport)
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
        await open(page, `sample=river&shared=${shared}`)
        const ticks = page.locator('main').getByRole('button', { name: /^Done:/ })
        while (await ticks.count()) {
          const left = await ticks.count()
          await ticks.first().click()
          const asks = page.getByRole('dialog').getByRole('button', { name: 'Noor' })
          if (shared && (await asks.isVisible())) await asks.click()
          await expect(ticks).toHaveCount(left - 1)
          await page.waitForTimeout(550)
          if (left === 1) await openNextOther(page)
        }
        const end = page.locator('main div').filter({ has: page.getByText('All done for today.', { exact: true }) })
        await expect(end.last().getByRole('img')).toHaveCount(shared ? 3 : 2)
        await audit(page)
      })
})
