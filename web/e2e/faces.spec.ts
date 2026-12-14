import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const audit = async (page: Page) =>
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([])
const me = (page: Page) => page.getByRole('link', { name: 'Ari: settings' })
const picture = 'e2e/files/someone.png'

/** Opens how Ari looks. */
async function looks(page: Page) {
  await page.goto('/?lang=en&sample=generations#/settings')
  await page.getByRole('button', { name: /^Ari/ }).click()
  await page.getByRole('button', { name: 'Photo or drawing' }).click()
  return page.getByRole('dialog', { name: 'Ari' })
}

for (const [width, height] of [
  [390, 844],
  [320, 640],
  [1280, 800],
] as const)
  for (const colorScheme of ['light', 'dark'] as const)
    test(`a photo is cut, kept and undone: ${width}, ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      const sheet = await looks(page)
      await audit(page)
      const chooser = page.waitForEvent('filechooser')
      await sheet.getByRole('button', { name: 'Choose a photo' }).click()
      await (await chooser).setFiles(picture)
      await expect(sheet.getByRole('button', { name: 'Use this' })).toBeEnabled()
      await audit(page)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
      await sheet.getByRole('button', { name: 'Use this' }).click()
      await audit(page)
      await sheet.getByRole('button', { name: 'Save' }).click()
      const photo = page.getByRole('button', { name: /^Ari/ }).locator('img')
      await expect(photo).toHaveAttribute('src', /^data:image\/jpeg/)
      expect(await photo.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([256, 256])
      await page.reload()
      await expect(photo).toBeVisible()
      await page.getByRole('link', { name: 'Today' }).click()
      await expect(me(page).locator('img')).toBeVisible()
    })

test('moving and enlarging change what is cut out, by mouse, keys and slider', async ({ page }) => {
  const sheet = await looks(page)
  await sheet.locator('input[type=file]').setInputFiles(picture)
  const area = sheet.getByRole('group', { name: /^The photo/ })
  const seen = () => area.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
  await expect(sheet.getByRole('button', { name: 'Use this' })).toBeEnabled()
  const first = await seen()
  await sheet.getByRole('slider').fill('2')
  await expect.poll(seen).not.toBe(first)
  const larger = await seen()
  const box = (await area.boundingBox())!
  await page.mouse.move(box.x + 100, box.y + 100)
  await page.mouse.down()
  await page.mouse.move(box.x + 60, box.y + 130)
  await page.mouse.up()
  await expect.poll(seen).not.toBe(larger)
  const moved = await seen()
  await page.mouse.move(box.x + 150, box.y + 150) // nothing is held any more
  expect(await seen()).toBe(moved)
  await area.focus()
  await page.keyboard.press('ArrowLeft')
  await expect.poll(seen).not.toBe(moved)
  // However far, the circle stays inside the picture.
  for (let i = 0; i < 80; i++) await page.keyboard.press('ArrowDown')
  const end = await seen()
  await page.keyboard.press('ArrowDown')
  expect(await seen()).toBe(end)
})

test('a photo is taken away again, and Undo brings it back', async ({ page }) => {
  let sheet = await looks(page)
  await sheet.locator('input[type=file]').setInputFiles(picture)
  await sheet.getByRole('button', { name: 'Use this' }).click()
  await sheet.getByRole('button', { name: 'Save' }).click()
  const mine = page.getByRole('button', { name: /^Ari/ })
  await expect(mine.locator('img')).toBeVisible()
  await mine.click()
  await page.getByRole('button', { name: 'Photo or drawing' }).click()
  sheet = page.getByRole('dialog', { name: 'Ari' })
  await expect(sheet.getByRole('group', { name: 'Drawing' })).toHaveCount(0)
  await sheet.getByRole('button', { name: 'Use a drawing' }).click()
  await sheet.getByRole('button', { name: 'Rainbow' }).click()
  await sheet.getByRole('button', { name: 'Save' }).click()
  await expect(mine.locator('img')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(mine.locator('img')).toBeVisible()
})

test('a file that is no picture changes nothing', async ({ page }) => {
  const sheet = await looks(page)
  await sheet
    .locator('input[type=file]')
    .setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a picture') })
  await expect(sheet.getByRole('alert')).toContainText('cannot be read as a picture')
  await sheet.getByRole('button', { name: 'Back' }).click()
  await expect(sheet.getByRole('group', { name: 'Drawing' }).getByRole('button')).toHaveCount(48)
})

test('someone new can have a photo from the start', async ({ page }) => {
  await page.goto('/?lang=en&sample=generations#/home')
  await page.getByRole('button', { name: 'Add', exact: true }).first().click()
  const sheet = page.getByRole('dialog')
  await sheet.getByRole('button', { name: 'Without an account' }).click()
  await sheet.getByLabel('Name').fill('Nino')
  await sheet.locator('input[type=file]').setInputFiles(picture)
  await sheet.getByRole('button', { name: 'Use this' }).click()
  await expect(sheet.getByLabel('Name')).toHaveValue('Nino')
  await sheet.getByRole('button', { name: 'Add', exact: true }).last().click()
  await expect(page.locator('main li, main button').filter({ hasText: 'Nino' }).locator('img').first()).toBeVisible()
})
