import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, query: string, at = 'calendar') => {
  await page.goto(`/?lang=en&shared=0&${query}#/${at}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
}
const entry = (page: Page, name: RegExp) => page.getByRole('main').getByRole('button', { name })
const sheet = (page: Page) => page.getByRole('dialog')

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00')) // a Wednesday
})

test('time format can be changed offline and is kept after reload', async ({ page, context }) => {
  await open(page, 'sample=flatmates&as=ari')
  const climb = entry(page, /Climbing/)
  await expect(climb).toContainText('19:00')

  const format = page.getByRole('group', { name: 'Time format' })
  const twelve = format.getByRole('button', { name: '12-hour' })
  const twentyFour = format.getByRole('button', { name: '24-hour' })
  await page.locator('header a[href="#/settings"]').click()
  await expect(twentyFour).toHaveAttribute('aria-pressed', 'true')
  await context.setOffline(true)
  await twelve.click()
  await twelve.click()
  await expect(twelve).toHaveAttribute('aria-pressed', 'true')
  await context.setOffline(false)
  await page.getByRole('link', { name: 'Calendar' }).click()
  await expect(climb).toContainText('7:00 PM')
  await page.reload()
  await expect(climb).toContainText('7:00 PM')
  await climb.click()
  await expect(sheet(page).getByLabel('Time', { exact: true })).toHaveValue('19:00')
  await sheet(page).getByRole('button', { name: 'Close' }).click()

  await page.locator('header a[href="#/settings"]').click()
  await twentyFour.click()
  await page.getByRole('link', { name: 'Calendar' }).click()
  await expect(climb).toContainText('19:00')
})

test('flatmates write an appointment, change it, and take it back', async ({ page }) => {
  await open(page, 'sample=flatmates&as=ari')
  await page.getByRole('button', { name: 'New appointment', exact: true }).last().click()
  await sheet(page).getByLabel('What?').fill('Train to Mum')
  await sheet(page).getByRole('button', { name: 'Ari' }).click()
  await sheet(page).getByLabel('When?').fill('2026-12-17')
  await sheet(page).getByLabel('Time').fill('18:15')
  await sheet(page).getByLabel('Where').fill('Central station')
  // Nobody is asked who takes whom until they want to say it.
  await expect(sheet(page).getByText('Who drops off?')).toHaveCount(0)
  await sheet(page).getByRole('button', { name: 'Someone drops off or picks up' }).click()
  await sheet(page).getByRole('group', { name: 'Who drops off?' }).getByRole('button', { name: 'Sam' }).click()
  await sheet(page).getByRole('button', { name: 'Add' }).click()
  const train = entry(page, /Train to Mum/)
  await expect(train).toContainText('18:15')
  await expect(train).toContainText('Ari · Central station')
  await expect(train).toContainText('Sam drops off')

  await train.click()
  await sheet(page).getByLabel('Time').fill('19:00')
  await sheet(page).getByRole('button', { name: 'Save' }).click()
  await expect(train).toContainText('19:00')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(train).toContainText('18:15')

  await train.click()
  await sheet(page).getByRole('button', { name: 'Remove' }).click()
  await expect(train).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(train).toBeVisible()
})

test('what repeats is there every week, and changes as a whole', async ({ page }) => {
  await open(page, 'sample=flatmates&as=ari')
  await expect(entry(page, /Climbing/)).toContainText('19:00')
  await page.getByRole('button', { name: 'The week after' }).click()
  await entry(page, /Climbing/)
    .first()
    .click()
  await expect(sheet(page).getByText('This changes every time it comes.')).toBeVisible()
  await sheet(page).getByLabel('When?').fill('2026-12-26') // a Saturday instead of the Friday
  await sheet(page).getByRole('button', { name: 'Save' }).click()
  await page.getByRole('button', { name: 'The week before' }).click()
  await expect(page.getByRole('region', { name: 'Saturday 19 December' })).toContainText('Climbing')
  await expect(page.getByRole('region', { name: 'Friday 18 December' })).not.toContainText('Climbing')
})

test('a month, and one of its days', async ({ page }) => {
  await open(page, 'sample=generations')
  await page.getByRole('link', { name: 'Month' }).click()
  await expect(page.getByRole('heading', { name: 'December 2026' })).toBeVisible()
  await page.getByRole('button', { name: /^Thursday 31 December/ }).click()
  await expect(page.getByRole('region', { name: 'Thursday 31 December' })).toContainText('Choir')
  await page.getByRole('button', { name: 'Later' }).click()
  await expect(page.getByRole('heading', { name: 'January 2027' })).toBeVisible()
})

test('seven days side by side on the shared tablet, and one person', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 })
  await open(page, 'sample=generations&shared=1')
  await expect(page.getByRole('region', { name: /December$/ })).toHaveCount(7)
  await page.getByRole('button', { name: 'Only Kai' }).click()
  await expect(page.getByRole('button', { name: 'Only Kai' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /^New appointment: Sunday/ }).click()
  await sheet(page).getByLabel('What?').fill('Lunch together')
  await sheet(page).getByRole('button', { name: 'Add' }).click()
  await expect(page.getByRole('region', { name: 'Sunday 20 December' })).toContainText('Lunch together')
})

test('Today has the appointments of the day, and Cleaning is in Home', async ({ page }) => {
  await open(page, 'sample=flatmates&as=ari', 'today/days')
  await page.getByRole('button', { name: /Internet technician/ }).click()
  await expect(sheet(page).getByLabel('What?')).toHaveValue('Internet technician')
  await sheet(page).getByRole('button', { name: 'Close' }).click()
  await page.getByRole('link', { name: 'Home' }).click()
  await page.getByRole('link', { name: 'Cleaning' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cleaning')
  await page.getByRole('main').getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Home')
})

for (const [kind, width, height, shared] of [
  ['phone', 390, 844, 0],
  ['tablet', 1180, 820, 1],
] as const)
  for (const scheme of ['light', 'dark'] as const)
    test(`${kind}, ${scheme}: readable, and nothing sticks out`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ colorScheme: scheme })
      for (const at of ['calendar', 'calendar/people', 'calendar/month']) {
        await open(page, `sample=generations&shared=${shared}`, at)
        await page.getByRole('heading', { name: 'December 2026' }).waitFor()
        await page.getByRole('region', { name: 'Wednesday 16 December' }).waitFor()
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
      }
    })

test('an appointment that is a meal says what there is to eat', async ({ page }) => {
  await open(page, 'sample=generations')
  const add = async (title: string, time: string) => {
    await page.getByRole('button', { name: 'New appointment', exact: true }).last().click()
    await sheet(page).getByLabel('What?').fill(title)
    await sheet(page).getByLabel('Time').fill(time)
    await sheet(page).getByRole('button', { name: 'Add' }).click()
  }
  await add('Family dinner', '18:30')
  await add('Dinner with Noor', '21:00')
  const dish = 'Baked pasta'
  await expect(entry(page, /Family dinner/).first()).toContainText(dish)
  await expect(entry(page, /Dinner with Noor/).first()).not.toContainText(dish)
  // On the kitchen tablet the whole day opens above the columns.
  await page.setViewportSize({ width: 1180, height: 820 })
  await page.goto('/?lang=en&sample=generations&shared=1#/today')
  const day = page.getByRole('region', { name: 'The day' })
  await day.getByRole('button', { expanded: false }).click()
  await expect(day.getByRole('button', { name: /Family dinner/ })).toContainText(dish)
})

test('a week with a column for each person', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 })
  await open(page, 'sample=generations&shared=1')
  await page.getByRole('link', { name: 'People' }).click()
  const cell = (day: string, name: string) =>
    page.getByRole('region', { name: day }).getByRole('group', { name, exact: true })
  const wednesday = 'Wednesday 16 December'
  await expect(cell(wednesday, 'Bo')).toContainText('Dentist')
  await expect(cell(wednesday, 'Luce')).not.toContainText('Dentist')
  // Who takes someone has it in their own column, and what is everyone's is in nobody's.
  await expect(cell(wednesday, 'Kai')).toContainText('Drops off Noor')
  await expect(page.getByRole('region', { name: wednesday })).toContainText('Glass bins')
  for (const name of ['Bo', 'Noor']) await expect(cell(wednesday, name)).not.toContainText('Glass bins')

  // An empty place knows the day and the person; one for two people is in both columns, and one Undo takes it back.
  await page.getByRole('button', { name: 'New appointment: Luce, Thursday 17 December' }).click()
  await expect(sheet(page).getByLabel('When?')).toHaveValue('2026-12-17')
  await expect(sheet(page).getByRole('button', { name: 'Luce' })).toHaveAttribute('aria-pressed', 'true')
  await sheet(page).getByRole('button', { name: 'Ari' }).click()
  await sheet(page).getByLabel('What?').fill('Cinema')
  await sheet(page).getByRole('button', { name: 'Add' }).click()
  for (const name of ['Luce', 'Ari']) await expect(cell('Thursday 17 December', name)).toContainText('Cinema')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('main').getByText('Cinema')).toHaveCount(0)

  await expect(cell(wednesday, 'Bo')).not.toContainText('Set the table')
  await page.getByRole('button', { name: 'Meals and chores' }).click()
  await expect(cell(wednesday, 'Bo')).toContainText('Set the table')
  await page.getByRole('button', { name: 'The week after' }).click()
  await expect(cell('Friday 25 December', 'Bo')).toContainText('Judo')
})

test('the People calendar uses the chosen format for appointments and rides', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 })
  await page.goto('/?lang=en&sample=generations&shared=1#/calendar/people')
  const wednesday = page.getByRole('region', { name: 'Wednesday 16 December' })
  const bo = wednesday.getByRole('group', { name: 'Bo', exact: true })
  const kai = wednesday.getByRole('group', { name: 'Kai', exact: true })
  await expect(bo).toContainText('15:30 Dentist')
  await expect(kai).toContainText('11:00 Drops off Noor')

  await page.locator('header a[href="#/settings"]').click()
  await page.getByRole('group', { name: 'Time format' }).getByRole('button', { name: '12-hour' }).click()
  await page.getByRole('link', { name: 'Calendar' }).click()
  await page.getByRole('link', { name: 'People' }).click()
  await expect(bo).toContainText('3:30 PM Dentist')
  await expect(kai).toContainText('11:00 AM Drops off Noor')
})

test('on a phone the first column is one’s own, and the names stay in sight', async ({ page }) => {
  await open(page, 'sample=generations&as=kai', 'calendar/people')
  const names = page.getByRole('main').getByRole('heading', { level: 3 })
  await expect(names.first()).toHaveText('Kai')
  await expect(names).toHaveCount(6)
  await names.last().scrollIntoViewIfNeeded()
  await expect(names.last()).toBeInViewport()
  await page.getByRole('region', { name: 'Sunday 20 December' }).scrollIntoViewIfNeeded()
  await expect(names.last()).toBeInViewport()
})
