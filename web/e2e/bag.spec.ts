import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, query: string, at: string) => {
  await page.goto(`/?lang=en&shared=0&${query}#/${at}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
}
const go = (page: Page, at: string) => page.evaluate((hash) => void (location.hash = hash), `#/${at}`)
const sheet = (page: Page) => page.getByRole('dialog')

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00')) // a Wednesday
})

test('what to bring is a chore the day before, with a tick for each thing', async ({ page }) => {
  await open(page, 'sample=flatmates&as=ari', 'calendar')
  await page.getByRole('button', { name: 'New appointment', exact: true }).last().click()
  await sheet(page).getByLabel('What?').fill('Weekend at Mum’s')
  await sheet(page).getByRole('button', { name: 'Ari' }).click()
  await sheet(page).getByLabel('When?').fill('2026-12-17')
  // Nobody is asked until they want to say it.
  await expect(sheet(page).getByLabel('What to bring')).toHaveCount(0)
  await sheet(page).getByRole('button', { name: 'Something to bring' }).click()
  await sheet(page).getByLabel('What to bring').fill('Charger\nPresent')
  await sheet(page).getByRole('button', { name: 'Add' }).click()
  const weekend = page.getByRole('main').getByRole('button', { name: /Weekend at Mum/ })
  await expect(weekend).toContainText('Bring: Charger, Present')

  await go(page, 'today')
  await page.getByRole('button', { name: /^Bag for Weekend at Mum’s/ }).click()
  await sheet(page).getByRole('checkbox', { name: 'Charger' }).check({ force: true })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /^Bag for Weekend at Mum’s/ })).toContainText('1 of 2 done')

  // Nothing to bring after all, and Undo.
  await go(page, 'calendar')
  await weekend.click()
  await sheet(page).getByLabel('What to bring').fill('')
  await sheet(page).getByRole('button', { name: 'Save' }).click()
  await expect(weekend).not.toContainText('Bring')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(weekend).toContainText('Bring: Charger, Present')
})

test('what is in another calendar can have a bag too', async ({ page }) => {
  await open(page, 'sample=generations&as=ari', 'calendar')
  const swimming = page.getByRole('main').getByRole('button', { name: /Swimming/ }).first() // prettier-ignore
  await swimming.click()
  await sheet(page).getByRole('button', { name: 'Something to bring' }).click()
  await sheet(page).getByLabel('What to bring').fill('Towel')
  await sheet(page).getByRole('button', { name: 'Save' }).click()
  await expect(swimming).toContainText('Bring: Towel')
})

test('a bag for the other home', async ({ page }) => {
  await open(page, 'sample=centre&as=kai', 'home')
  const bag = async () => {
    await page
      .getByRole('button', { name: /^Bo/ })
      .or(page.getByRole('button', { name: /Bo$/ }))
      .first()
      .click()
    await sheet(page)
      .getByRole('button', { name: /^Lives in/ })
      .click()
    return sheet(page).getByLabel('What to bring')
  }
  await expect(await bag()).toHaveValue('Teddy\nCharger\nExercise books')
  const found = await new AxeBuilder({ page }).analyze()
  expect(found.violations.map((v) => v.id)).toEqual([])
  await sheet(page).getByLabel('What to bring').fill('Teddy')
  await sheet(page).getByRole('button', { name: 'Save' }).click()
  await expect(await bag()).toHaveValue('Teddy')

  // No rhythm, no next time to get ready for.
  await sheet(page).getByRole('button', { name: 'In town' }).first().click()
  await expect(sheet(page).getByLabel('What to bring')).toHaveCount(0)
  await sheet(page).getByRole('button', { name: 'Save' }).click()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(await bag()).toHaveValue('Teddy')
})
