import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { openNextOther } from './others'

const open = (page: Page, query: string, screen = 'today') => page.goto(`/?lang=en&${query}#/${screen}`)
const group = (page: Page, name: string) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name, exact: true }) })
    .or(page.getByRole('region', { name, exact: true }))
const tablet = { width: 1180, height: 820 }
/** On a phone the day is one line until it is opened. */
const openDay = (page: Page) => page.getByRole('button', { name: 'The day', expanded: false }).first().click()

const toCleaning = async (page: Page) => {
  await page.getByRole('link', { name: 'Home' }).click()
  await page.getByRole('link', { name: 'Cleaning' }).click()
}

test.describe('The day beside the chores', () => {
  const morning = async (page: Page, hour = 9, midweek = false) => {
    const at = new Date()
    at.setHours(hour, 0, 0, 0)
    // From Sunday evening to Monday the week's card comes first on Today: a Wednesday is an ordinary day.
    if (midweek) at.setDate(at.getDate() + ((3 - at.getDay() + 7) % 7))
    await page.clock.setFixedTime(at)
  }
  const day = (page: Page) => page.getByRole('region', { name: 'The day' })

  test('on a phone it is a line of pills, and the first chore is in view', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await morning(page, 9, true)
    await open(page, 'sample=generations')
    await expect(page.getByRole('button', { name: /^Done: Pick up/ })).toBeInViewport({ ratio: 1 })
    const pills = page.getByRole('list', { name: 'The day' })
    for (const what of ['11:00 · Noor', 'Appointment', 'Dinner · Toni', 'Baked pasta', 'Glass bins'])
      await expect(pills).toContainText(what)
    await expect(page.getByText('Sandwiches')).toBeHidden()
    await audit(page)
  })

  test('what is over is no longer in the pills', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await morning(page, 22)
    await open(page, 'sample=generations')
    const pills = page.getByRole('list', { name: 'The day' })
    await expect(pills).toContainText('Baked pasta')
    await expect(pills).not.toContainText('Dentist')
  })

  test('with nothing planned there is nothing to open', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await open(page, 'sample=river')
    await expect(day(page).getByRole('button')).toHaveCount(3)
    await day(page).getByRole('button', { name: 'Dinner: choose' }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('textbox').fill('Soup')
    await page.keyboard.press('Enter')
    await expect(sheet).toContainText('Soup')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'The day', expanded: true })).toBeVisible()
    await expect(day(page)).toContainText('Soup')
  })

  test('in the kitchen the day is one line above the people, and opens', async ({ page }) => {
    await page.setViewportSize(tablet)
    await morning(page)
    await open(page, 'sample=generations&shared=1')
    await expect(page.getByRole('button', { name: 'Done: Set the table' })).toBeInViewport({ ratio: 1 })
    await expect(day(page).getByText('Dentist')).toBeHidden()
    await day(page).getByRole('button', { expanded: false }).click()
    await expect(day(page).getByText('Dentist')).toBeInViewport({ ratio: 1 })
  })

  test('the next days of rooms are only in Cleaning', async ({ page }) => {
    await open(page, 'sample=generations')
    await expect(group(page, 'Coming up').getByRole('listitem')).toHaveText([/Vacuum the hall/, /Bag for Judo/])
    await toCleaning(page)
    await expect(group(page, 'Coming up')).toContainText('Shower')
    await expect(group(page, 'Coming up')).not.toContainText('Vacuum the hall')
  })
})

test.describe('A free chore, suggested to one person', () => {
  const at = async (page: Page, hour: number) => {
    const t = new Date()
    t.setHours(hour, 0, 0, 0)
    await page.clock.setFixedTime(t)
  }
  const asked = (page: Page, chore: string) =>
    group(page, 'Up for grabs').getByRole('listitem').filter({ hasText: chore }).getByText('Can you take it?')

  test('from midday, each to one person, who alone sees it', async ({ page }) => {
    await at(page, 13)
    await open(page, 'sample=flatmates&as=ari')
    await expect(asked(page, 'Take the glass down')).toBeVisible()
    await expect(asked(page, 'Dishes')).toHaveCount(0)
    await expect(group(page, 'Up for grabs').getByRole('listitem').first()).toContainText('Take the glass down')
    await audit(page)
    await open(page, 'sample=flatmates&as=sam')
    await expect(asked(page, 'Dishes')).toBeVisible()
    await expect(asked(page, 'Take the glass down')).toHaveCount(0)
  })

  test('not in the morning, and never on the shared screen', async ({ page }) => {
    await at(page, 11)
    await open(page, 'sample=flatmates&as=ari')
    await expect(group(page, 'Up for grabs')).toContainText('Take the glass down')
    await expect(page.getByText('Can you take it?')).toHaveCount(0)
    await at(page, 13)
    await page.setViewportSize(tablet)
    await open(page, 'sample=flatmates&shared=1')
    await expect(page.getByText('Take the glass down')).toBeVisible()
    await expect(page.getByText('Can you take it?')).toHaveCount(0)
  })

  test('taken with one tap, and Undo', async ({ page }) => {
    await at(page, 13)
    await open(page, 'sample=flatmates&as=ari')
    await page.getByRole('button', { name: 'I’ll take it: Take the glass down' }).click()
    await expect(group(page, 'Yours today')).toContainText('Take the glass down')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(asked(page, 'Take the glass down')).toBeVisible()
  })

  test('"Not today" asks nothing, and stays until the next day', async ({ page }) => {
    await at(page, 13)
    await open(page, 'sample=flatmates&as=ari')
    await page.getByRole('button', { name: 'Not today: Take the glass down' }).click()
    await expect(page.getByText('Can you take it?')).toHaveCount(0)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(group(page, 'Up for grabs')).toContainText('Take the glass down')
    await page.reload()
    await expect(group(page, 'Up for grabs')).toContainText('Take the glass down')
    await expect(page.getByText('Can you take it?')).toHaveCount(0)
  })

  test('given back, it is not suggested back', async ({ page }) => {
    await at(page, 13)
    await open(page, 'sample=flatmates&as=ari')
    await page.getByRole('button', { name: /^Water the plants/ }).click()
    await page.getByRole('button', { name: 'I can’t today' }).click()
    await expect(group(page, 'Up for grabs')).toContainText('Water the plants')
    await expect(asked(page, 'Water the plants')).toHaveCount(0)
  })
})

test.describe('The week at a glance', () => {
  /** The next such weekday, at this hour: 0 is Sunday, 1 Monday. */
  const on = async (page: Page, weekday: number, hour: number) => {
    const t = new Date()
    t.setDate(t.getDate() + ((weekday - t.getDay() + 7) % 7 || 7))
    t.setHours(hour, 0, 0, 0)
    await page.clock.setFixedTime(t)
  }
  const card = (page: Page) => page.getByRole('region', { name: 'The week' })

  test('on Monday, at the top of Today: shapes without numbers, a sentence about the home, closed for the week', async ({
    page,
  }) => {
    await on(page, 1, 10)
    await open(page, 'sample=generations')
    await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText('The week')
    await expect(page.getByRole('img', { name: /^Thinking:/ })).toHaveAccessibleName(
      'Thinking: mostly Toni, a little Ari, and a little Noor',
    )
    await expect(card(page)).toContainText('the thinking was mostly in one place')
    await expect(card(page)).not.toContainText(/\d/)
    await audit(page)
    await page.getByRole('button', { name: 'Close the week' }).click()
    await expect(page.getByRole('heading', { name: 'The week' })).toHaveCount(0)
    await page.reload()
    await expect(page.getByRole('region', { name: 'Yours today' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'The week' })).toHaveCount(0)
  })

  test('from Sunday at six, and not on Wednesday, nor on the shared screen', async ({ page }) => {
    await on(page, 0, 17)
    await open(page, 'sample=generations')
    await expect(page.getByRole('region', { name: 'Yours today' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'The week' })).toHaveCount(0)
    await on(page, 0, 19)
    await page.reload()
    await expect(page.getByRole('heading', { name: 'The week' })).toBeVisible()
    await on(page, 3, 10)
    await page.reload()
    await expect(page.getByRole('region', { name: 'Yours today' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'The week' })).toHaveCount(0)
    await on(page, 1, 10)
    await page.setViewportSize(tablet)
    await open(page, 'sample=generations&shared=1')
    await expect(page.getByText('Set the table').first()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'The week' })).toHaveCount(0)
  })

  test('“I’ll take something” asks whoever looks after the room that weighed most', async ({ page }) => {
    await on(page, 1, 10)
    await open(page, 'sample=generations')
    await page.getByRole('button', { name: 'I’ll take something' }).click()
    await expect(page.getByRole('status')).toContainText('You offered to look after Pets')
    await expect(card(page)).toHaveCount(0)
    await toCleaning(page)
    await page.getByRole('button', { name: /^Pets/ }).click()
    await expect(page.getByRole('dialog')).toContainText('Waiting for Luce to answer')
    await page.getByRole('button', { name: 'Never mind' }).click()
    await expect(page.getByRole('dialog')).not.toContainText('Waiting')
  })

  test('“Thank you” is said once in Today of whoever it is for', async ({ page }) => {
    await on(page, 1, 10)
    await open(page, 'sample=generations')
    await page.getByRole('button', { name: 'Thank you' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Noor' }).click()
    await expect(page.getByRole('status')).toContainText('Said to Noor')
    await open(page, 'sample=generations&as=noor')
    await expect(page.getByText('Ari says thank you')).toBeVisible()
    await page.reload()
    await expect(card(page)).toBeVisible()
    await expect(page.getByText('Ari says thank you')).toHaveCount(0)
  })

  test('turned off in Settings, for the whole home', async ({ page }) => {
    await on(page, 1, 10)
    await open(page, 'sample=generations', 'settings/home')
    await page.getByLabel('Show the week').uncheck()
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(page.getByRole('region', { name: 'Yours today' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'The week' })).toHaveCount(0)
  })
})

test.describe('Today on a phone', () => {
  test('starts with what is mine, then what is anyone’s', async ({ page }) => {
    await open(page, 'sample=flatmates')
    await expect(page.getByRole('heading', { level: 2 })).toHaveText([
      'Ari, one thing left',
      'Up for grabs',
      'Everyone else',
      'Coming up',
    ])
    await expect(group(page, 'Yours today').getByRole('listitem')).toHaveCount(1)
  })

  test('a chore is taken, and Undo gives it back', async ({ page }) => {
    await open(page, 'sample=flatmates')
    await page.getByRole('button', { name: 'I’ll take it: Dishes' }).click()
    await expect(group(page, 'Yours today')).toContainText('Dishes')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(group(page, 'Up for grabs')).toContainText('Dishes')
  })

  test('a double tap ticks one chore, not the next one too', async ({ page }) => {
    await open(page, 'sample=generations')
    const mine = group(page, 'Yours today').getByRole('listitem')
    await expect(mine).toHaveCount(2)
    await mine.first().getByRole('button', { name: /^Done/ }).dblclick()
    await expect(mine).toHaveCount(1)
    await expect(group(page, 'Done today').getByRole('listitem')).toHaveCount(1)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(mine).toHaveCount(2)
    await expect(mine.first()).toContainText('parcel')
  })

  test('"I can’t today" asks nothing and names no one', async ({ page }) => {
    await open(page, 'sample=flatmates')
    await page.getByRole('button', { name: /^Water the plants/ }).click()
    await page.getByRole('button', { name: 'I can’t today' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(group(page, 'Up for grabs')).toContainText('Water the plants')
    await expect(page.getByRole('status')).not.toContainText('Ari')
  })

  test('late is plain words in the ordinary colour', async ({ page }) => {
    await open(page, 'sample=flatmates')
    const late = page.getByText('from yesterday')
    // As the day of a chore still to come.
    const ahead = group(page, 'Coming up').locator('li .text-soft').first()
    const colour = (l: typeof late) => l.evaluate((e) => getComputedStyle(e).color)
    expect(await colour(late)).toBe(await colour(ahead))
  })

  test('done is explained one tap away', async ({ page }) => {
    await open(page, 'sample=flatmates')
    await expect(page.getByText('sink empty')).toHaveCount(0)
    await page.getByRole('button', { name: /^Dishes/ }).click()
    await expect(page.getByRole('dialog')).toContainText('sink empty')
    await page.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: /^Take the glass down/ }).click()
    await expect(page.getByRole('dialog')).not.toContainText('Done means')
  })

  // Descriptions written in OpenTodo have several lines; an edit here must not join them.
  test('what done means keeps its lines', async ({ page }) => {
    await open(page, 'sample=flatmates')
    const chore = page.getByRole('button', { name: /^Dishes/ })
    const sheet = page.getByRole('dialog')
    await chore.click()
    await sheet.getByRole('button', { name: 'Change', exact: true }).click()
    await sheet.getByLabel('Done means').fill('Sink empty\nWorktop clean')
    await sheet.getByRole('button', { name: 'Save' }).click()
    await expect(sheet).toHaveCount(0)
    await chore.click()
    await expect(sheet.getByText('Sink empty')).toHaveJSProperty('innerText', 'Sink empty\nWorktop clean') // toHaveText ignores line breaks
    await sheet.getByRole('button', { name: 'Change', exact: true }).click()
    await expect(sheet.getByLabel('Done means')).toHaveValue('Sink empty\nWorktop clean')
  })

  test('what done means shows as it was written', async ({ page }) => {
    await open(page, 'sample=flatmates')
    const chore = page.getByRole('button', { name: /^Dishes/ })
    const sheet = page.getByRole('dialog')
    await chore.click()
    await sheet.getByRole('button', { name: 'Change', exact: true }).click()
    await sheet
      .getByLabel('Done means')
      .fill('Everything **in its place**\n- [x] sink\n- [ ] see the [guide](https://example.org/g)')
    await sheet.getByRole('button', { name: 'Save' }).click()
    await expect(sheet).toHaveCount(0)
    await chore.click()
    await expect(sheet.locator('strong')).toHaveText('in its place')
    await expect(sheet.getByRole('checkbox', { name: 'sink' })).toBeChecked()
    await expect(sheet.getByRole('checkbox', { name: 'sink' })).toBeDisabled()
    const guide = sheet.getByRole('link', { name: 'guide' })
    await expect(guide).toHaveAttribute('href', 'https://example.org/g')
    await expect(guide).toHaveAttribute('target', '_blank')
    await expect(sheet).not.toContainText('**')
    await audit(page)
    // What is changed is what was written, marks and all.
    await sheet.getByRole('button', { name: 'Change', exact: true }).click()
    await expect(sheet.getByLabel('Done means')).toHaveValue(/^Everything \*\*in its place\*\*\n- \[x\] sink/)
  })

  test('a chore needs only its name', async ({ page }) => {
    await open(page, 'sample=river')
    await page.getByRole('button', { name: 'Add something' }).click()
    await page.getByLabel('What?').fill('Fix the gate')
    await page.keyboard.press('Enter')
    await expect(group(page, 'Up for grabs')).toContainText('Fix the gate')
  })

  test('an empty day says so', async ({ page }) => {
    await open(page, 'sample=river')
    const tick = page.getByRole('button', { name: /^Done:/ })
    await tick.first().waitFor()
    for (let left = await tick.count(); left > 0; left = await tick.count()) {
      await tick.first().focus()
      await page.keyboard.press('Enter')
      await expect(tick).toHaveCount(left - 1)
      if (left === 1) await openNextOther(page)
    }
    await expect(page.getByText('All done for today.')).toBeVisible()
  })
})

test.describe('Shopping', () => {
  test('one line becomes three things, each in its aisle', async ({ page }) => {
    await page.goto('/?lang=it&sample=centre#/lists')
    await page.getByLabel('Cosa serve?').fill('latte, 6 uova e pane')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('checkbox')).toHaveCount(3)
    await expect(group(page, 'Latticini e uova').getByRole('checkbox')).toHaveText([/latte/, /uova.*6/])
    await page.getByLabel('Cosa serve?').fill('Latte')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('checkbox')).toHaveCount(3)
  })

  test('a double tap takes one thing', async ({ page }) => {
    await open(page, 'sample=generations', 'lists')
    await group(page, 'Fruit and veg').getByRole('checkbox').first().dblclick()
    await expect(group(page, 'In the cart').getByRole('checkbox')).toHaveCount(1)
    await expect(group(page, 'Fruit and veg').getByRole('checkbox')).toHaveCount(2)
  })

  test('an item is taught its aisle', async ({ page }) => {
    await open(page, 'sample=centre', 'lists')
    const field = page.getByLabel('What do we need?')
    await field.fill('tahini')
    await page.keyboard.press('Enter')
    await page.getByRole('main').getByRole('button', { name: 'Change', exact: true }).click()
    await page.getByRole('button', { name: 'Change “tahini”' }).click()
    await page.getByRole('button', { name: 'Cupboard' }).click()
    await page.getByRole('button', { name: 'Done', exact: true }).click()
    await page.getByRole('checkbox').click()
    await expect(group(page, 'In the cart')).toContainText('tahini')
    await field.fill('Tahini')
    await page.keyboard.press('Enter')
    await expect(group(page, 'Cupboard')).toContainText('tahini')
  })

  test('the aisles are the home’s own', async ({ page }) => {
    await open(page, 'sample=generations', 'lists')
    await page.getByRole('main').getByRole('button', { name: 'Change', exact: true }).click()
    await page.getByRole('button', { name: 'Aisles' }).click()
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByRole('listitem')).toHaveCount(9)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    const add = sheet.getByLabel('New aisle')
    await add.fill('bakery')
    await page.keyboard.press('Enter')
    await expect(sheet.getByRole('status')).toHaveText('There is already one with this name.')
    await add.fill('For the cat')
    await page.keyboard.press('Enter')
    await expect(sheet.getByRole('listitem')).toHaveCount(10)
    await sheet.getByRole('button', { name: 'For the cat: earlier' }).click()
    const veg = sheet.getByLabel('Name of Fruit and veg')
    await veg.fill('Market')
    await page.keyboard.press('Enter')
    await expect(sheet.getByLabel('Name of Market')).toBeVisible()
    await sheet.getByRole('button', { name: 'Remove Market' }).click()
    await page.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Done', exact: true }).click()
    await expect(group(page, 'Other').getByRole('checkbox')).toHaveCount(4) // one was there already
    await page.getByRole('main').getByRole('button', { name: 'Change', exact: true }).click()
    await page.getByRole('button', { name: 'Aisles' }).click()
    await sheet.getByRole('button', { name: 'Remove Bakery' }).click()
    await sheet.getByRole('button', { name: 'Undo' }).click()
    await expect(sheet.getByLabel('Name of Bakery')).toBeVisible()
    await page.reload()
    await page.getByRole('main').getByRole('button', { name: 'Change', exact: true }).click()
    await page.getByRole('button', { name: 'Aisles' }).click()
    await expect(sheet.getByRole('textbox').nth(7)).toHaveValue('For the cat')
  })

  test('two visitors have a home each', async ({ page, browser }) => {
    await open(page, 'sample=river', 'lists')
    await page.getByLabel('What do we need?').fill('a secret')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('checkbox', { name: 'a secret' })).toBeVisible()
    const other = await (await browser.newContext()).newPage()
    await open(other, 'sample=river', 'lists')
    await expect(other.getByRole('complementary', { name: 'Demo' })).toBeVisible()
    await expect(other.getByLabel('What do we need?')).toBeVisible()
    await expect(other.getByText('a secret')).toHaveCount(0)
    await other.context().close()
  })
})

test.describe('Areas', () => {
  test('one person asks, the other accepts', async ({ page }) => {
    await open(page, 'sample=flatmates&as=sam', 'cleaning')
    await page.getByRole('button', { name: /^Bathroom/ }).click()
    await page.getByRole('button', { name: 'Change who looks after it' }).click()
    const who = page.getByRole('group', { name: 'Who looks after it' })
    await who.getByRole('button', { name: 'Ari' }).click()
    await expect(page.getByRole('button', { name: 'Save' })).toBeVisible()
    await who.getByRole('button', { name: 'Sam' }).click()
    await audit(page)
    await page.getByRole('button', { name: 'Ask Ari' }).click()
    await expect(page.getByRole('dialog')).toContainText('Waiting for Ari')
    await page.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Change' }).click()
    await page.getByRole('group', { name: 'You are' }).getByRole('button', { name: 'Ari' }).click()
    await page.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(group(page, 'Everyone else')).toContainText('Clean the bathroom')
    await page.getByRole('button', { name: 'I will' }).click()
    await expect(group(page, 'Yours today')).toContainText('Clean the bathroom')
  })

  test('a room shows what was written, and the hand-over card its words', async ({ page }) => {
    await open(page, 'sample=flatmates&as=sam', 'cleaning')
    const sheet = page.getByRole('dialog')
    await page.getByRole('button', { name: /^Bathroom/ }).click()
    await sheet.getByRole('button', { name: 'Change the area' }).click()
    await sheet.getByLabel('What is in it').fill('**Shower**, [towels](https://example.org/t)')
    await sheet.getByRole('button', { name: 'Save' }).click()
    await expect(sheet).toHaveCount(0)
    await page.getByRole('button', { name: /^Bathroom/ }).click()
    await expect(sheet.locator('strong')).toHaveText('Shower')
    await expect(sheet.getByRole('link', { name: 'towels' })).toHaveAttribute('href', 'https://example.org/t')
    await sheet.getByRole('button', { name: 'Change who looks after it' }).click()
    const who = sheet.getByRole('group', { name: 'Who looks after it' })
    await who.getByRole('button', { name: 'Ari' }).click()
    await who.getByRole('button', { name: 'Sam' }).click()
    await page.getByRole('button', { name: 'Ask Ari' }).click()
    await page.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Change' }).click()
    await page.getByRole('group', { name: 'You are' }).getByRole('button', { name: 'Ari' }).click()
    await page.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(page.getByText('Shower, towels', { exact: true })).toBeVisible()
  })

  test('a week each: whose week it is first, said once in their Today, and back to one', async ({ page }) => {
    await open(page, 'sample=flatmates&as=ari', 'cleaning')
    await page.getByRole('button', { name: /^Bathroom/ }).click()
    await page.getByRole('button', { name: 'Change who looks after it' }).click()
    await expect(page.getByLabel('A week each')).toHaveCount(0)
    await page.getByRole('group', { name: 'Who looks after it' }).getByRole('button', { name: 'Ari' }).click()
    await page.getByLabel('A week each').check()
    await expect(page.getByRole('dialog')).toContainText('This week Sam, then Ari')
    await audit(page)
    await page.getByRole('button', { name: 'Save' }).click()
    await page.getByRole('button', { name: /^Bathroom/ }).click()
    await expect(page.getByRole('dialog')).toContainText('This week Sam, then Ari')
    await page.getByRole('button', { name: 'Close' }).click()

    await open(page, 'sample=flatmates&as=sam')
    await expect(page.getByRole('status').filter({ hasText: 'This week it’s yours: Bathroom' })).toBeVisible()
    await expect(group(page, 'Yours today')).toContainText('Clean the bathroom')
    await page.reload()
    await expect(group(page, 'Yours today')).toContainText('Clean the bathroom')
    await expect(page.getByText('This week it’s yours')).toHaveCount(0)

    await open(page, 'sample=flatmates&as=ari', 'cleaning')
    await page.getByRole('button', { name: /^Bathroom/ }).click()
    await page.getByRole('button', { name: 'Change who looks after it' }).click()
    await page.getByLabel('A week each').uncheck()
    await page.getByRole('button', { name: 'Save' }).click()
    await page.getByRole('button', { name: /^Bathroom/ }).click()
    await expect(page.getByRole('dialog')).not.toContainText('This week')
    await expect(page.getByRole('dialog')).toContainText('Sam')
  })

  test('a cleaning plan in three steps, and one Undo', async ({ page }) => {
    await open(page, 'sample=river', 'cleaning')
    await page.getByRole('button', { name: 'Make the cleaning plan' }).click()
    const sheet = page.getByRole('dialog')
    for (const room of ['Kitchen', 'Bathroom']) await sheet.getByRole('button', { name: room, exact: true }).click()
    await sheet.getByLabel('Another room').fill('Cellar')
    await page.keyboard.press('Enter')
    await audit(page)
    await sheet.getByRole('button', { name: 'Next' }).click()
    await sheet.getByRole('checkbox', { name: 'Oven' }).uncheck()
    await sheet.getByLabel('How often: Shower').selectOption('Every 3 days')
    await audit(page)
    await sheet.getByRole('button', { name: 'Next' }).click()
    for (const name of ['Kai', 'Toni'])
      await sheet.getByRole('group', { name: 'Bathroom' }).getByRole('button', { name }).click()
    await expect(sheet.getByRole('heading', { name: 'Bathroom · In turns' })).toBeVisible()
    await audit(page)
    await sheet.getByRole('button', { name: 'Back' }).click()
    await expect(sheet.getByRole('checkbox', { name: 'Oven' })).not.toBeChecked()
    await sheet.getByRole('button', { name: 'Next' }).click()
    await sheet.getByRole('button', { name: 'Make the plan: 8 things' }).click()
    await expect(page.getByRole('status')).toContainText('The plan is ready.')
    const rooms = group(page, 'Rooms and areas')
    await expect(rooms.getByRole('listitem')).toHaveCount(3)
    // The Undo line sits over the rooms for a few seconds: a keyboard opens the room without waiting for it.
    await rooms.getByRole('button', { name: /^Bathroom/ }).press('Enter')
    await expect(sheet.getByRole('listitem')).toHaveCount(4)
    await expect(sheet.getByLabel('How often: Shower')).toHaveValue('3')
    await sheet.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('button', { name: 'Make the cleaning plan' })).toBeVisible()
  })

  test('a room says when things were done, and takes more', async ({ page }) => {
    await open(page, 'sample=generations&as=toni', 'cleaning')
    const rooms = group(page, 'Rooms and areas')
    await rooms.getByRole('button', { name: /^Bathroom/ }).click()
    const sheet = page.getByRole('dialog')
    const row = (name: string) => sheet.getByRole('listitem').filter({ hasText: name }).first()
    await expect(row('Shower')).toContainText('Done 5 days ago')
    await sheet.getByRole('button', { name: 'Done: Shower' }).click()
    await expect(row('Shower')).toContainText('Done today')
    await sheet.getByLabel('How often: Mirror').selectOption('Every 3 days')
    await expect(sheet.getByRole('listitem').first()).toContainText('Mirror')
    await sheet.getByLabel('Another thing to do here').fill('Plants')
    await page.keyboard.press('Enter')
    await expect(row('Plants')).toContainText('Today')
    await audit(page)
    await sheet.getByRole('button', { name: /^Plants/ }).click()
    await expect(sheet.getByLabel('What?')).toHaveValue('Plants')
    await sheet.getByRole('button', { name: 'Close' }).click()
    await expect(row('Plants')).toBeVisible()
    await sheet.getByRole('button', { name: 'Close' }).click()
    await expect(rooms.getByRole('button', { name: /^Bathroom/ })).toContainText('2 things to do')
    await rooms.getByRole('button', { name: /^Bathroom/ }).click()
    await sheet.getByRole('button', { name: 'Change the area' }).click()
    await sheet.getByRole('button', { name: 'Remove' }).click()
    await expect(sheet).toContainText('It has 4 chores.')
    await sheet.getByRole('button', { name: 'Remove the chores too' }).click()
    await expect(rooms.getByRole('button', { name: /^Bathroom/ })).toHaveCount(0)
  })

  test('what is in a room keeps its lines', async ({ page }) => {
    await open(page, 'sample=generations', 'cleaning')
    const room = group(page, 'Rooms and areas').getByRole('button', { name: /^Bathroom/ })
    const sheet = page.getByRole('dialog')
    await room.click()
    await sheet.getByRole('button', { name: 'Change the area' }).click()
    await sheet.getByLabel('What is in it').fill('Shower and sink\nTowels')
    await sheet.getByRole('button', { name: 'Save' }).click()
    await expect(sheet).toHaveCount(0)
    await room.click()
    await expect(sheet.getByText('Shower and sink')).toHaveJSProperty('innerText', 'Shower and sink\nTowels') // toHaveText ignores line breaks
    await sheet.getByRole('button', { name: 'Change the area' }).click()
    await expect(sheet.getByLabel('What is in it')).toHaveValue('Shower and sink\nTowels')
  })

  test('who looks after a room changes when it is saved, with one Undo', async ({ page }) => {
    await open(page, 'sample=generations', 'cleaning')
    const room = group(page, 'Rooms and areas').getByRole('button', { name: /^Bathroom/ })
    const sheet = page.getByRole('dialog')
    const who = sheet.getByRole('group', { name: 'Who looks after it' })
    await room.click()
    await sheet.getByRole('button', { name: 'Change who looks after it' }).click()
    await who.getByRole('button', { name: 'Kai' }).click()
    await sheet.getByRole('button', { name: 'Close' }).click()
    await expect(sheet).not.toContainText('Kai')
    await sheet.getByRole('button', { name: 'Change who looks after it' }).click()
    await who.getByRole('button', { name: 'Kai' }).click()
    await who.getByRole('button', { name: 'Toni' }).click()
    await sheet.getByRole('button', { name: 'Save' }).click()
    await expect(room.getByRole('img')).toHaveCount(2)
    await expect(room.getByRole('img', { name: 'Kai' })).toBeVisible()
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(room.getByRole('img', { name: 'Kai' })).toHaveCount(0)
    await room.click()
    await expect(sheet).toContainText('Toni')
    await expect(sheet).toContainText('In turns')
  })

  test('what is to clean is in Today and in Cleaning', async ({ page }) => {
    await open(page, 'sample=generations', 'cleaning')
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText([
      'Today',
      'Calendar',
      'Lists',
      'Meals',
      'Home',
    ])
    const due = group(page, 'Today')
    await expect(due.getByRole('listitem')).toHaveCount(3)
    await expect(page.getByText('Take the bins out')).toHaveCount(0) // belongs to no room
    await due.getByRole('button', { name: 'Done: Hang the washing' }).click()
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(group(page, 'Done today')).toContainText('Hang the washing')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(group(page, 'Yours today')).toContainText('Hang the washing')
    await toCleaning(page)
    await expect(due.getByRole('listitem')).toHaveCount(3)
    await page.getByRole('navigation').getByRole('link', { name: 'Home' }).click()
    await expect(page.getByRole('heading', { name: 'Rooms and areas' })).toHaveCount(0)
  })

  test('cleaning on the shared tablet', async ({ page }) => {
    await page.setViewportSize(tablet)
    await open(page, 'sample=river&shared=1', 'cleaning')
    await expect(page.getByText('There is no cleaning plan yet.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Make the cleaning plan' })).toHaveCount(0)
    await page.goto('about:blank')
    await open(page, 'sample=generations&shared=1', 'cleaning')
    await page.getByRole('button', { name: 'Done: Empty the dishwasher' }).click()
    await page.getByRole('group', { name: 'Who did it?' }).getByRole('button', { name: 'Kai' }).click()
    await expect(group(page, 'Today').getByRole('listitem')).toHaveCount(2)
  })

  test('a home without areas hears nothing of them', async ({ page }) => {
    await open(page, 'sample=river')
    await page.getByRole('button', { name: 'Add something' }).click()
    await page.getByLabel('What?').fill('Bins')
    await page.getByRole('button', { name: 'Details' }).click()
    await page.getByText('More').click()
    await expect(page.getByText('Area', { exact: true })).toHaveCount(0)
  })
})

test.describe('Dates', () => {
  const inDays = (days: number, years = 0) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    d.setFullYear(d.getFullYear() - years)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }

  test('the nearest are in Today, three of them in the kitchen', async ({ page }) => {
    await open(page, 'sample=generations')
    const dates = page.getByRole('region', { name: 'Dates' }).getByRole('listitem')
    await expect(dates).toHaveText(['Bo’s school playIn 4 days', 'Luce’s birthdayturns 8In 12 days'])
    await page.setViewportSize(tablet)
    await page.goto('about:blank')
    await open(page, 'sample=generations&shared=1')
    await expect(dates).toHaveCount(3)
    await dates.filter({ hasText: 'Luce' }).getByRole('button').click()
    await expect(page.getByRole('button', { name: 'Ideas for the present' })).toHaveCount(0)
  })

  test('a birthday is added, changed and undone', async ({ page }) => {
    await open(page, 'sample=river', 'home')
    await page.getByRole('button', { name: 'Add a date' }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('group', { name: 'Whose?' }).getByRole('button', { name: 'Toni' }).click()
    await expect(sheet.getByLabel('Day of birth')).toHaveAccessibleDescription(/the next birthday/)
    await sheet.getByLabel('Day of birth').fill(inDays(2))
    await expect(sheet).toContainText('still to come')
    await expect(sheet.getByRole('button', { name: 'Add' })).toBeDisabled()
    await audit(page)
    await sheet.getByLabel('Day of birth').fill(inDays(1, 40))
    await sheet.getByRole('button', { name: 'Add' }).click()
    await expect(page.getByRole('status')).toContainText('Toni’s birthday: tomorrow')
    const dates = group(page, 'Dates')
    await expect(dates.getByRole('listitem')).toContainText('turns 40')
    await dates.getByRole('listitem').getByRole('button').click()
    await sheet.getByRole('button', { name: 'Something else' }).click()
    await sheet.getByLabel('What?').fill('The fair')
    await sheet.getByLabel('When?').fill(inDays(0))
    await audit(page)
    await sheet.getByRole('button', { name: 'Save' }).click()
    await expect(dates.getByRole('listitem')).toHaveText(/The fair.*Today$/)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(dates.getByRole('listitem')).toContainText('Toni’s birthday')
  })

  test('the list for a present leaves one person out', async ({ page }) => {
    await open(page, 'sample=generations', 'home')
    const birthday = (name: string) =>
      group(page, 'Dates').getByRole('button', { name: new RegExp(`^${name}’s birthday`) })
    await page.getByRole('button', { name: 'Show all (5)' }).click()
    await birthday('Ari').click()
    await expect(page.getByRole('button', { name: 'Ideas for the present' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Close' }).click()
    await birthday('Luce').click()
    await page.getByRole('button', { name: 'Ideas for the present' }).click()
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByLabel('Name')).toHaveValue('Present for Luce')
    await expect(sheet.getByRole('group', { name: 'Some' }).getByRole('button', { pressed: true })).toHaveText([
      'Noor',
      'Toni',
      'Kai',
    ])
    await sheet.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(page.getByText('Nothing here yet.')).toBeVisible()
    await page.getByRole('link', { name: 'Home' }).click()
    await birthday('Luce').click()
    await page.getByRole('button', { name: 'Ideas for the present' }).click()
    await expect(page).toHaveURL(/#\/lists\/./)
    // There was one for Toni already.
    await page.getByRole('link', { name: 'Home' }).click()
    await page.getByRole('button', { name: /^Show all/ }).click()
    await birthday('Toni').click()
    await page.getByRole('button', { name: 'Ideas for the present' }).click()
    await expect(page.getByRole('navigation', { name: 'Lists' }).locator('[aria-current]')).toContainText(
      'Present for Toni',
    )
  })
})

test.describe('Lists', () => {
  test('a surprise stays one', async ({ page }) => {
    await open(page, 'sample=flatmates', 'lists')
    await page.getByRole('link', { name: 'Only you see it Present for Sam' }).click()
    await expect(page.getByRole('checkbox')).toHaveCount(2)
    await page.reload()
    await expect(page.getByRole('checkbox', { name: 'Clay pot' })).toBeVisible()
    for (const who of ['as=sam', 'as=ari&shared=1']) {
      await page.goto('about:blank')
      await open(page, `sample=flatmates&${who}`, 'lists/gift')
      await expect(page.getByRole('navigation', { name: 'Lists' }).getByRole('link')).toHaveText(['Shopping'])
      await expect(page.getByText('Clay pot')).toHaveCount(0)
    }
  })

  test('a list is made, filled, shared and removed', async ({ page }) => {
    await open(page, 'sample=river', 'lists')
    await page.getByRole('button', { name: 'New list' }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByLabel('Name').fill('shopping')
    await expect(sheet.getByRole('button', { name: 'Add', exact: true })).toBeDisabled()
    await sheet.getByLabel('Name').fill('Bags')
    await sheet.getByRole('button', { name: 'Some' }).click()
    await expect(sheet.getByRole('button', { name: 'Add', exact: true })).toBeDisabled()
    await sheet.getByRole('button', { name: 'Noor' }).click()
    await sheet.getByRole('button', { name: 'Add', exact: true }).click()
    await page.getByLabel('Add to the list').fill('3 shirts, socks')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('checkbox')).toHaveText(['3 shirts', 'socks'])
    await page.getByRole('checkbox', { name: 'socks' }).click()
    await expect(group(page, 'Done')).toContainText('socks')
    await page.getByRole('button', { name: 'Change “3 shirts”' }).click()
    await sheet.getByLabel('What?').fill('Socks')
    await expect(sheet.getByRole('button', { name: 'Save' })).toBeDisabled()
    await expect(sheet).toContainText('There is already one with this name.')
    await audit(page)
    await sheet.getByLabel('What?').fill('4 shirts')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('checkbox', { name: '4 shirts' })).toBeVisible()
    await page.getByRole('button', { name: 'Undo' }).click()
    await page.getByRole('button', { name: 'Change “3 shirts”' }).click()
    await sheet.getByRole('button', { name: 'Remove' }).click()
    await expect(page.getByRole('checkbox')).toHaveCount(1)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('checkbox')).toHaveCount(2)
    await page.getByRole('button', { name: 'Sections' }).click()
    await sheet.getByLabel('New section').fill('Clothes')
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Change “3 shirts”' }).click()
    await sheet.getByLabel('What?').fill('5 shirts')
    await sheet.getByRole('button', { name: 'Clothes' }).click()
    await expect(group(page, 'Clothes')).toContainText('5 shirts')
    await page.getByRole('button', { name: 'Change “Bags”' }).click()
    await sheet.getByRole('button', { name: 'Remove' }).click()
    await expect(page.getByRole('link', { name: 'Bags' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('link', { name: 'Bags' })).toBeVisible()
  })
})

test.describe('Roles', () => {
  test('a ready-made role fills in the form, and everything can be changed', async ({ page }) => {
    await open(page, 'sample=river', 'home')
    await expect(page.getByText('Adult')).toHaveCount(0)
    const person = page.getByRole('button', { name: /^Toni/ })
    await person.click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('button', { name: 'New role' }).click()
    const ready = sheet.getByRole('group', { name: 'Ready-made roles' })
    await ready.getByRole('button', { name: 'Adult' }).click()
    await expect(sheet.getByRole('checkbox', { name: 'People and roles' })).toBeChecked()
    await ready.getByRole('button', { name: 'Child' }).click()
    await expect(sheet.getByRole('checkbox', { name: 'People and roles' })).not.toBeChecked()
    await sheet.getByLabel('Name').fill('Teenager')
    await sheet.getByRole('checkbox', { name: 'Chores and areas' }).check()
    await sheet.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(person).toContainText('Teenager')
  })
})

const audit = async (page: Page) => {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)))
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0].html}`)).toEqual([])
}

test.describe('People', () => {
  test('someone with an account is added, removed and back', async ({ page }) => {
    await open(page, 'sample=generations', 'home')
    const sheet = page.getByRole('dialog')
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    await audit(page)
    await sheet.getByRole('button', { name: 'Mia' }).click()
    await sheet.getByRole('button', { name: 'Add', exact: true }).click()
    const mia = page.getByRole('button', { name: 'Mia', exact: true })
    await mia.click()
    await audit(page)
    await sheet.getByRole('button', { name: 'Remove' }).click()
    await expect(mia).toHaveCount(0)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(mia).toBeVisible()
  })

  test('someone without an account gets one, and keeps what is theirs', async ({ page }) => {
    await open(page, 'sample=generations', 'home')
    const sheet = page.getByRole('dialog')
    await page.getByRole('button', { name: /^Without an account Luce/ }).click()
    await sheet.getByRole('button', { name: 'Connect an account' }).click()
    await audit(page)
    await sheet.getByRole('button', { name: 'Mia' }).click()
    await sheet.getByRole('button', { name: 'Connect an account' }).click()
    await expect(page.getByRole('button', { name: /^Mia Small hands/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /Luce/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Mia’s birthday/ })).toBeVisible()
    await toCleaning(page)
    await expect(page.getByRole('button', { name: /^Pets/ }).getByRole('img', { name: 'Mia' })).toBeVisible()
  })
})

test.describe('Turns and being away', () => {
  test('a chore goes around, and the next one has it when it is done', async ({ page }) => {
    await open(page, 'sample=flatmates')
    const sheet = page.getByRole('dialog')
    await page.getByRole('button', { name: 'Add something' }).click()
    await sheet.getByLabel('What?').fill('Bins')
    await sheet.getByRole('button', { name: 'Details' }).click()
    await expect(sheet.getByRole('group', { name: 'In turns' })).toHaveCount(0)
    await sheet.getByLabel('Again').selectOption('Every week')
    const turns = sheet.getByRole('group', { name: 'In turns' })
    await turns.getByRole('button', { name: /Ari/ }).click()
    await turns.getByRole('button', { name: /Sam/ }).click()
    await expect(sheet.getByRole('group', { name: 'Whose turn?' }).getByRole('button')).toHaveText(['Ari', 'Sam'])
    await audit(page)
    await sheet.getByRole('button', { name: 'Add', exact: true }).click()
    await page.getByRole('button', { name: 'Bins', exact: true }).click()
    await expect(sheet.getByRole('list', { name: 'In turns' }).getByRole('listitem')).toHaveText(['Ari', 'Sam'])
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Done: Bins' }).click()
    const next = group(page, 'Coming up').getByRole('listitem').filter({ hasText: 'Bins' })
    await expect(next.getByRole('img', { name: 'Sam' })).toBeVisible()
  })

  test('a daily chore counts from the day it is done, when someone wants that', async ({ page }) => {
    await open(page, 'sample=flatmates')
    const sheet = page.getByRole('dialog')
    const counts = sheet.getByRole('checkbox', { name: 'Count from the day it is done' })
    await page.getByRole('button', { name: 'Add something' }).click()
    await sheet.getByLabel('What?').fill('Bins')
    await sheet.getByRole('button', { name: 'Details' }).click()
    await expect(counts).toHaveCount(0)
    await sheet.getByLabel('Again').selectOption('Every day')
    await expect(counts).not.toBeChecked()
    await counts.check()
    await audit(page)
    await sheet.getByRole('button', { name: 'Add', exact: true }).click()
    await page.getByRole('button', { name: 'Bins', exact: true }).click()
    await sheet.getByRole('button', { name: 'Change', exact: true }).click()
    await expect(sheet.getByLabel('Again')).toHaveValue('daily')
    await expect(counts).toBeChecked()
  })

  test('a chore says who did it lately', async ({ page }) => {
    await open(page, 'sample=generations', 'cleaning')
    await page.getByRole('button', { name: 'Done: Feed the cat' }).click()
    await page.getByRole('button', { name: /^Feed the cat/ }).click()
    const lately = page.getByRole('dialog').getByRole('list', { name: 'Lately' })
    await expect(lately.getByRole('listitem')).toHaveCount(1)
    await expect(lately).toContainText('Luce')
    await expect(lately).toContainText('Done today')
    await audit(page)
  })

  test('what is yours is anyone’s while you are away', async ({ page }) => {
    await open(page, 'sample=flatmates')
    await expect(group(page, 'Yours today')).toContainText('Water the plants')
    await page.getByRole('link', { name: 'Home' }).click()
    await page.getByRole('button', { name: /^Ari/ }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('button', { name: 'I’m away' }).click()
    await audit(page)
    await sheet.getByRole('button', { name: 'Save' }).click()
    await audit(page)
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(group(page, 'Up for grabs')).toContainText('Water the plants')
    await page.getByRole('link', { name: 'Home' }).click()
    await page.getByRole('button', { name: /^Ari.*Away/ }).click()
    await sheet.getByRole('button', { name: 'I’m here again' }).click()
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(group(page, 'Yours today')).toContainText('Water the plants')
  })
})

test.describe('Meals', () => {
  const now = (page: Page) => page.getByRole('region', { name: 'Meals' })
  const tonight = (page: Page) => now(page).getByRole('button', { name: /^Dinner/ })
  /** The days of the week that is shown, Monday first. */
  const days = (page: Page) =>
    page.getByRole('region').filter({ has: page.getByRole('heading', { level: 3 }), hasNot: page.getByRole('region') })
  /** Next week is free to plan on whatever day these tests run. */
  const nextWeek = async (page: Page) => {
    await page.getByRole('button', { name: 'The week after' }).click()
    await expect(page.getByRole('heading', { name: /^Next week/ })).toBeVisible()
  }
  const plan = async (page: Page, day: number, mealtime: string, dish: string) => {
    // A day that has something keeps it behind its ⋯.
    const more = days(page)
      .nth(day)
      .getByRole('button', { name: /move, copy or clear/ })
    if (await more.isVisible()) {
      await more.click()
      await page.getByRole('dialog').getByRole('button', { name: 'Add a meal' }).click()
    } else await days(page).nth(day).getByRole('button', { name: /add a meal/ }).click() // prettier-ignore
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('button', { name: mealtime, exact: true }).click()
    await sheet.getByRole('textbox').fill(dish)
    await page.keyboard.press('Enter')
  }

  test('is chosen with one tap from what was not eaten for a while', async ({ page }) => {
    await open(page, 'sample=flatmates')
    await openDay(page)
    await tonight(page).click()
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByRole('listitem')).toHaveText(['Rice salad', 'Lentil curry'])
    await audit(page)
    await sheet.getByRole('button', { name: 'Rice salad' }).click()
    await sheet.getByRole('button', { name: 'Sam' }).click()
    await audit(page)
    await page.keyboard.press('Escape')
    await expect(tonight(page)).toContainText('Rice salad')
    await expect(tonight(page).getByRole('img', { name: 'Sam' })).toBeVisible()
    await tonight(page).click()
    await sheet.getByRole('button', { name: 'Remove' }).click()
    await expect(tonight(page)).toHaveAccessibleName('Dinner: choose')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(tonight(page)).toContainText('Rice salad')
  })

  test('what is missing goes on the shopping list', async ({ page }) => {
    await open(page, 'sample=generations')
    await openDay(page)
    await tonight(page).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('button', { name: 'Put on the shopping list' }).click()
    await expect(sheet).toContainText('pasta: on the list') // it was there
    await audit(page)
    await sheet.getByLabel('basil').uncheck()
    await sheet.getByRole('button', { name: 'Put on the shopping list' }).click()
    await page.getByRole('link', { name: 'Lists' }).click()
    await expect(page.getByRole('checkbox', { name: /passata/ })).toContainText('700 g')
    await expect(page.getByRole('checkbox', { name: /basil/ })).toHaveCount(0)
    await expect(page.getByRole('checkbox', { name: 'pasta' })).toHaveCount(1)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('checkbox', { name: /passata/ })).toHaveCount(0)
  })

  test('an evening without cooking asks nothing more', async ({ page }) => {
    // On a Saturday or a Sunday the demo has planned more of the week after.
    await page.clock.setFixedTime(new Date('2026-12-16T09:00:00')) // a Wednesday
    await open(page, 'sample=generations', 'meals')
    await nextWeek(page)
    await expect(days(page)).toHaveCount(7)
    await days(page)
      .nth(3)
      .getByRole('button', { name: /add a meal/ })
      .click()
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByRole('button', { name: 'Dinner' })).toHaveAttribute('aria-pressed', 'true')
    await audit(page)
    await sheet.getByRole('button', { name: 'Leftovers' }).click()
    await expect(sheet).not.toContainText('Who cooks?')
    await page.keyboard.press('Escape')
    await expect(days(page).nth(3)).toContainText('Leftovers')
  })

  test('a recipe is written, found, renamed and removed', async ({ page }) => {
    await open(page, 'sample=generations', 'meals')
    await nextWeek(page)
    await plan(page, 4, 'Dinner', 'Leek pie')
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('button', { name: 'Write the recipe' }).click()
    await sheet.getByLabel('Ingredients').fill('3 leeks\n4 eggs')
    await audit(page)
    await sheet.getByRole('button', { name: 'Add', exact: true }).click()
    await sheet.getByRole('link', { name: 'Recipe' }).click()
    await expect(page.getByRole('listitem').filter({ hasText: '3 leeks' })).toBeVisible()
    await audit(page)
    await page.getByRole('button', { name: 'Change “Leek pie”' }).click()
    await sheet.getByLabel('Dish').fill('frittata')
    await expect(sheet).toContainText('There is already one with this name.')
    await sheet.getByLabel('Dish').fill('Leek tart')
    await sheet.getByRole('button', { name: 'Save' }).click()
    await page.getByRole('link', { name: 'Recipes' }).click()
    await page.getByLabel('Find by name or ingredient').fill('leeks')
    const found = group(page, 'Recipes').getByRole('listitem')
    await expect(found).toHaveText(['Leek tart'])
    await found.getByRole('link').click()
    await page.getByRole('button', { name: 'Change “Leek tart”' }).click()
    await sheet.getByRole('button', { name: 'Remove' }).click()
    await expect(group(page, 'Recipes').getByRole('listitem')).toHaveCount(7)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(group(page, 'Recipes').getByRole('listitem')).toHaveCount(8)
    await page.getByRole('link', { name: 'Week', exact: true }).click()
    await nextWeek(page)
    await expect(days(page).nth(4)).toContainText('Leek tart')
  })

  test('a recipe shows as it was written, and buys the words', async ({ page }) => {
    await open(page, 'sample=generations', 'meals')
    await nextWeek(page)
    await plan(page, 4, 'Dinner', 'Leek pie')
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('button', { name: 'Write the recipe' }).click()
    await sheet.getByLabel('Ingredients').fill('200 g [chestnut flour](https://example.org/f)\n**3** leeks')
    await sheet.getByLabel('How it is made').fill('1. Cut the *leeks*.\n2. Bake.\n\n> Let it rest.')
    await sheet.getByRole('button', { name: 'Add', exact: true }).click()
    await sheet.getByRole('link', { name: 'Recipe' }).click()
    await expect(page.getByRole('link', { name: 'chestnut flour' })).toHaveAttribute('href', 'https://example.org/f')
    await expect(page.locator('li strong')).toHaveText('3')
    await expect(page.getByRole('listitem').filter({ hasText: 'Cut the leeks.' }).locator('em')).toHaveText('leeks')
    await expect(page.locator('blockquote')).toHaveText('Let it rest.')
    await audit(page)
    await page.getByRole('button', { name: 'Put on the shopping list' }).click()
    await sheet.getByRole('button', { name: 'Put on the shopping list' }).click()
    await page.getByRole('link', { name: 'Lists' }).click()
    await expect(page.getByRole('checkbox', { name: /chestnut flour/ })).toContainText('200 g')
    await expect(page.getByRole('checkbox', { name: /leeks/ })).not.toContainText('*')
    await expect(page.getByRole('checkbox', { name: /\[|\]\(/ })).toHaveCount(0)
  })

  test('a day is moved, copied and cleared at once', async ({ page }) => {
    await open(page, 'sample=flatmates', 'meals')
    await nextWeek(page)
    const sheet = page.getByRole('dialog')
    for (const [day, mealtime, dish] of [
      [0, 'Lunch', 'Rice'],
      [0, 'Dinner', 'Soup'],
      [1, 'Breakfast', 'Cake'],
    ] as const) {
      await plan(page, day, mealtime, dish)
      await page.keyboard.press('Escape')
    }
    const rows = days(page)
    const more = (day: number) => rows.nth(day).getByRole('button', { name: /move, copy or clear/ })
    const tuesday = (await rows.nth(1).getAttribute('aria-label'))!
    await more(0).click()
    await audit(page)
    await sheet.getByRole('button', { name: 'Move' }).click()
    await audit(page)
    await expect(sheet.getByRole('button', { name: tuesday })).toContainText('They swap')
    await sheet.getByRole('button', { name: tuesday }).click()
    await expect(rows.nth(0)).toContainText('Cake')
    await expect(rows.nth(0)).not.toContainText('Soup')
    await expect(rows.nth(1)).toContainText(/Rice.*Soup/)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(rows.nth(0)).toContainText(/Rice.*Soup/)
    await expect(rows.nth(1)).toContainText('Cake')

    await more(0).click()
    await sheet.getByRole('button', { name: 'Copy' }).click()
    await sheet.getByRole('button', { name: tuesday }).click()
    await expect(page.getByRole('status')).toContainText('2 meals copied')
    await expect(rows.nth(1)).toContainText(/Cake.*Rice.*Soup/)
    await more(1).click()
    await sheet.getByRole('button', { name: 'Clear' }).click()
    await expect(more(1)).toHaveCount(0)

    await page.getByRole('button', { name: 'Copy or clear the week' }).click()
    await sheet.getByRole('button', { name: 'Copy to the week after' }).click()
    await expect(page.getByRole('heading', { name: /^In 2 weeks/ })).toBeVisible()
    await expect(rows.nth(0)).toContainText(/Rice.*Soup/)
    await page.getByRole('button', { name: 'Copy or clear the week' }).click()
    await sheet.getByRole('button', { name: 'Clear the week' }).click()
    await expect(more(0)).toHaveCount(0)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(rows.nth(0)).toContainText(/Rice.*Soup/)
  })

  for (const viewport of [{ width: 390, height: 844 }, tablet])
    test(`a week that is over is planned again, at ${viewport.width}`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await open(page, `sample=generations&shared=${viewport === tablet ? 1 : 0}`, 'meals')
      const back = page.getByRole('button', { name: 'The week before' })
      await back.click()
      await back.click()
      await expect(page.getByRole('heading', { name: /^2 weeks ago/ })).toBeVisible()
      await audit(page)
      await expect(days(page).getByRole('button', { name: /^(Dinner|Lunch|Breakfast)/ })).toHaveCount(0)
      await page.getByRole('button', { name: 'Plan this week again' }).click()
      await expect(page.getByRole('heading', { name: /^(This|Next) week/ })).toBeVisible()
      await expect(page.getByRole('status')).toContainText(/meals? copied|Nothing was free/)
      await audit(page)
    })

  test('each meal has its own dish, and breakfast does not begin with lasagne', async ({ page }) => {
    await open(page, 'sample=generations')
    await openDay(page)
    await expect(now(page).getByRole('listitem')).toHaveText([/^Lunch/, /^Snack/, /^Dinner/])
    await now(page).getByRole('button', { name: 'Breakfast: choose' }).click()
    const sheet = page.getByRole('dialog')
    await expect(sheet).toContainText('Today · Breakfast')
    await sheet.getByRole('listitem').filter({ hasText: 'Porridge' }).getByRole('button').click()
    await page.keyboard.press('Escape')
    await expect(now(page).getByRole('listitem').first()).toContainText('Porridge')
    await audit(page)
  })

  test('the home says in Settings which meals it plans', async ({ page }) => {
    await open(page, 'sample=flatmates', 'settings/home')
    await page.getByRole('button', { name: 'Breakfast, Lunch, Dinner' }).click()
    const sheet = page.getByRole('dialog', { name: 'Meals' })
    await sheet.getByRole('button', { name: 'Remove Lunch' }).click()
    await sheet.getByRole('button', { name: 'Snack', exact: true }).click()
    await sheet.getByRole('button', { name: 'Snack: earlier' }).click()
    await sheet.getByLabel('Another meal').fill('Midnight')
    await page.keyboard.press('Enter')
    await sheet.getByLabel('Name of Breakfast').fill('Brunch')
    await page.keyboard.press('Enter')
    await audit(page)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Brunch, Snack, Dinner, Midnight' })).toBeVisible()
    await page.getByRole('link', { name: 'Today' }).click()
    await openDay(page)
    await expect(now(page).getByRole('button')).toHaveText(['Brunch', 'Snack', 'Dinner', 'Midnight'])
  })

  test('what was planned for a meal that is removed stays', async ({ page }) => {
    await open(page, 'sample=generations', 'settings/home')
    await page.getByRole('button', { name: /^Breakfast, Lunch/ }).click()
    const sheet = page.getByRole('dialog', { name: 'Meals' })
    await sheet.getByRole('button', { name: 'Remove Lunch' }).click()
    await page.keyboard.press('Escape')
    await page.getByRole('link', { name: 'Today' }).click()
    await openDay(page)
    await expect(now(page).getByRole('listitem')).toHaveText([/^Snack/, /^Dinner/, 'OtherSandwiches'])
  })
})

test.describe('Calendars', () => {
  const events = (page: Page) => page.getByRole('list', { name: 'Calendars' }).getByRole('listitem')

  test('say what there is today, whole days first, with whose it is', async ({ page }) => {
    await open(page, 'sample=generations')
    await openDay(page)
    await expect(events(page)).toHaveText([/All day.*Glass bins/, /11:00.*Appointment/, /15:30.*Dentist.*Green Street/])
    await expect(events(page).last().getByRole('img', { name: 'Bo' })).toBeVisible()
    await expect(events(page).first().getByRole('img')).toHaveCount(0)
  })

  test('a home without any says nothing', async ({ page }) => {
    await open(page, 'sample=river')
    await expect(group(page, 'Yours today')).toBeVisible()
    await expect(page.getByRole('list', { name: 'Calendars' })).toHaveCount(0)
  })

  test('whose one is, is said in Settings, and removing it can be undone', async ({ page }) => {
    await open(page, 'sample=generations', 'settings/home')
    const calendars = group(page, 'Calendars')
    await calendars.getByRole('button', { name: /^Bin days/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Kai' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
    await expect(calendars.getByRole('img', { name: 'Kai' })).toBeVisible()
    await calendars.getByRole('button', { name: /^Appointments/ }).click()
    await expect(page.getByRole('dialog').getByLabel('Name')).toHaveCount(0)
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Remove' })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await calendars.getByRole('button', { name: /^Bo’s school/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click()
    await expect(calendars.getByRole('button')).toHaveCount(2)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(calendars.getByRole('button')).toHaveCount(3)
  })
})

test.describe('The shared tablet', () => {
  test.use({ viewport: tablet })

  test('asks who did a chore that is anyone’s', async ({ page }) => {
    await open(page, 'sample=generations&shared=1')
    await page.getByRole('button', { name: 'Done: Empty the dishwasher' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Bo' }).click()
    await expect(page.getByRole('region', { name: 'Up for grabs' })).not.toContainText('Empty the dishwasher')
    await expect(page.getByRole('region', { name: 'Up for grabs' })).toContainText('Take the bins out')
  })

  test('forgets the question after ten seconds', async ({ page }) => {
    await page.clock.install()
    await open(page, 'sample=generations&shared=1')
    await page.getByRole('button', { name: 'Done: Empty the dishwasher' }).click()
    await page.clock.runFor(9_000)
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.clock.runFor(1_500)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Up for grabs' })).toContainText('Empty the dishwasher')
  })

  test('an area is accepted only with the right face', async ({ page }) => {
    await open(page, 'sample=generations&shared=1')
    // Under the people, not above them.
    await expect(page.getByText('Ari, Toni would like you')).toHaveCount(0)
    const line = page.getByRole('button', { name: '1 request for Ari' })
    await expect(line).toBeVisible()
    for (const [name, left] of [
      ['Kai', 1],
      ['Ari', 0],
    ] as const) {
      await line.click()
      await page.getByRole('dialog', { name: 'Requests' }).getByRole('button', { name: 'I will' }).click()
      await page.getByRole('dialog', { name: 'Who are you?' }).getByRole('button', { name }).click()
      if (left) await page.keyboard.press('Escape')
      await expect(line).toHaveCount(left)
    }
  })
})

test.describe('The demo', () => {
  test('sends nothing, and works without a network', async ({ page, context, baseURL }) => {
    const elsewhere: string[] = []
    page.on('request', (r) => !r.url().startsWith(baseURL!) && !r.url().startsWith('data:') && elsewhere.push(r.url()))
    await open(page, 'sample=flatmates')
    await expect(page.getByRole('button', { name: 'I’ll take it: Dishes' })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForLoadState('networkidle')
    await context.setOffline(true)
    await page.getByRole('button', { name: 'I’ll take it: Dishes' }).click()
    await page.getByRole('link', { name: 'Lists' }).click()
    await page.getByRole('checkbox').first().click()
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(group(page, 'Yours today')).toContainText('Dishes')
    expect(elsewhere).toEqual([])
  })

  test('keeps what was done after a reload, and starts again when asked', async ({ page }) => {
    await open(page, 'sample=flatmates')
    await page.getByRole('button', { name: 'I’ll take it: Dishes' }).click()
    await page.reload()
    await expect(group(page, 'Yours today')).toContainText('Dishes')
    await page.getByRole('button', { name: 'Change' }).click()
    await page.getByRole('button', { name: 'Start again' }).click()
    await expect(group(page, 'Up for grabs')).toContainText('Dishes')
  })

  test('opens even with a broken saved copy', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('family-demo-choice', '{"sample":"__proto__","as":7}'))
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })
})

for (const [kind, viewport, shared] of [
  ['phone', { width: 390, height: 844 }, 0],
  ['shared phone', { width: 390, height: 844 }, 1],
  ['tablet', tablet, 1],
  ['desktop', { width: 1440, height: 900 }, 0],
] as const)
  for (const colorScheme of ['light', 'dark'] as const)
    test.describe(`Everyone can use it: ${kind}, ${colorScheme}`, () => {
      test.use({ viewport, colorScheme, contextOptions: { reducedMotion: 'reduce' } })
      for (const sample of ['generations', 'crowd'])
        for (const screen of [
          'today',
          'calendar',
          'calendar/month',
          'lists',
          'cleaning',
          'meals',
          'meals/recipes',
          'home',
          'settings',
          'settings/home',
          'settings/about',
        ])
          test(`${sample} ${screen}`, async ({ page }) => {
            await open(page, `sample=${sample}&shared=${shared}`, screen)
            await page.getByRole('heading', { level: 1 }).waitFor()
            const audit = async () =>
              (await new AxeBuilder({ page }).analyze()).violations.map(
                (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`,
              )
            expect(await audit()).toEqual([])
            expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
            const small = await page.locator('button:visible, main a:visible, nav a:visible').evaluateAll((all) =>
              all
                .map((e) => ({ name: e.getAttribute('aria-label') ?? e.textContent, box: e.getBoundingClientRect() }))
                .filter(({ box }) => box.width < 43.5 || box.height < 43.5)
                .map(({ name, box }) => `${name} ${box.width}×${box.height}`),
            )
            expect(small).toEqual([])
            if (screen !== 'today') return
            const add = page.getByRole('button', { name: 'Add something' })
            await add.click()
            expect(await audit()).toEqual([])
            const sheet = page.getByRole('dialog')
            await sheet.getByRole('textbox').fill('lasagne on Friday')
            // Not everyone there may change chores, so their shared screen does not offer them.
            const chores = shared && sample === 'generations' ? 0 : 1
            await expect(sheet.getByRole('button', { name: 'Chore', exact: true })).toHaveCount(chores)
            expect(await audit()).toEqual([])
          })
    })

test.describe('Settings', () => {
  test('say who this is, and open from every screen', async ({ page }) => {
    for (const screen of ['today', 'lists', 'home']) {
      await open(page, 'sample=flatmates&as=sam', screen)
      await page.getByRole('link', { name: 'Sam: settings' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
      await expect(page.getByRole('button', { name: /^Sam/ })).toBeVisible()
    }
  })

  test('a device is for one person or for the whole home', async ({ page }) => {
    await open(page, 'sample=flatmates&as=sam', 'settings')
    await page.getByRole('button', { name: 'The whole home' }).click()
    await expect(page.getByRole('button', { name: /^Sam/ })).toHaveCount(0)
    await page.reload()
    await page.getByRole('button', { name: 'Me', exact: true }).click()
    await expect(page.getByRole('button', { name: /^Sam/ })).toBeVisible()
  })

  test('light or dark is kept on this device', async ({ page }) => {
    const background = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
    await page.emulateMedia({ colorScheme: 'light' })
    await open(page, 'sample=flatmates', 'settings')
    const light = await background()
    await page.getByRole('button', { name: 'Dark' }).click()
    const dark = await background()
    expect(dark).not.toBe(light)
    await page.reload()
    expect(await background()).toBe(dark)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.getByRole('button', { name: 'Light' }).click()
    expect(await background()).toBe(light)
    await page.getByRole('button', { name: 'Automatic' }).click()
    expect(await background()).toBe(dark)
  })

  test('the version, and where to support the project', async ({ page }) => {
    const elsewhere: string[] = []
    page.on('request', (r) => new URL(r.url()).hostname === '127.0.0.1' || elsewhere.push(r.url()))
    await open(page, 'sample=flatmates', 'settings/about')
    await expect(group(page, 'About')).toContainText(/Version\d+\.\d+\.\d+/)
    for (const [name, href] of [
      ['Buy me a coffee', 'https://buymeacoffee.com/pixari'],
      ['Sponsor on GitHub', 'https://github.com/sponsors/pixari'],
    ])
      await expect(page.getByRole('link', { name })).toHaveAttribute('href', href)
    if (!process.env.BASE_URL) expect(elsewhere).toEqual([])
  })
})
