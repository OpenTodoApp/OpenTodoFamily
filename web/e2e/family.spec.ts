import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const open = (page: Page, query: string, screen = 'today') => page.goto(`/?lang=en&${query}#/${screen}`)
const group = (page: Page, name: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true }) })
const tablet = { width: 1180, height: 820 }

test.describe('Today on a phone', () => {
  test('starts with what is mine, then what is anyone’s', async ({ page }) => {
    await open(page, 'sample=flatmates')
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Yours', 'Who can?', 'Also today', 'Next days'])
    await expect(group(page, 'Yours').getByRole('listitem')).toHaveCount(1)
  })

  test('a chore is taken, and Undo gives it back', async ({ page }) => {
    await open(page, 'sample=flatmates')
    await page.getByRole('button', { name: 'I’ll take it: Dishes' }).click()
    await expect(group(page, 'Yours')).toContainText('Dishes')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(group(page, 'Who can?')).toContainText('Dishes')
  })

  test('a double tap ticks one chore, not the next one too', async ({ page }) => {
    await open(page, 'sample=generations')
    const mine = group(page, 'Yours').getByRole('listitem')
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
    await expect(group(page, 'Who can?')).toContainText('Water the plants')
    await expect(page.getByRole('status')).not.toContainText('Ari')
  })

  test('late is plain words in the ordinary colour', async ({ page }) => {
    await open(page, 'sample=flatmates')
    const late = page.getByText('from yesterday')
    const date = page.locator('header p')
    const colour = (l: typeof late) => l.evaluate((e) => getComputedStyle(e).color)
    expect(await colour(late)).toBe(await colour(date))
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

  test('a chore needs only its name', async ({ page }) => {
    await open(page, 'sample=river')
    await page.getByRole('button', { name: 'New chore' }).click()
    await page.getByLabel('What?').fill('Fix the gate')
    await page.keyboard.press('Enter')
    await expect(group(page, 'Who can?')).toContainText('Fix the gate')
  })

  test('an empty day says so', async ({ page }) => {
    await open(page, 'sample=river')
    const tick = page.getByRole('button', { name: /^Done:/ })
    await tick.first().waitFor()
    for (let left = await tick.count(); left > 0; left--) {
      await tick.first().focus()
      await page.keyboard.press('Enter')
      await expect(tick).toHaveCount(left - 1)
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
    await expect(group(page, 'Taken').getByRole('checkbox')).toHaveCount(1)
    await expect(group(page, 'Fruit and veg').getByRole('checkbox')).toHaveCount(2)
  })

  test('an item is taught its aisle', async ({ page }) => {
    await open(page, 'sample=centre', 'lists')
    const field = page.getByLabel('What do we need?')
    await field.fill('tahini')
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: 'Where tahini goes' }).click()
    await page.getByRole('button', { name: 'Cupboard' }).click()
    await page.getByRole('checkbox').click()
    await expect(group(page, 'Taken')).toContainText('tahini')
    await field.fill('Tahini')
    await page.keyboard.press('Enter')
    await expect(group(page, 'Cupboard')).toContainText('tahini')
  })

  test('the aisles are the home’s own', async ({ page }) => {
    await open(page, 'sample=generations', 'lists')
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
    await expect(group(page, 'Other').getByRole('checkbox')).toHaveCount(4) // one was there already
    await page.getByRole('button', { name: 'Aisles' }).click()
    await sheet.getByRole('button', { name: 'Remove Bakery' }).click()
    await sheet.getByRole('button', { name: 'Undo' }).click()
    await expect(sheet.getByLabel('Name of Bakery')).toBeVisible()
    await page.reload()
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
    await expect(other.getByText('A demo of your own')).toBeVisible()
    await expect(other.getByLabel('What do we need?')).toBeVisible()
    await expect(other.getByText('a secret')).toHaveCount(0)
    await other.context().close()
  })
})

test.describe('Areas', () => {
  test('one person asks, the other accepts', async ({ page }) => {
    await open(page, 'sample=flatmates&as=sam', 'home')
    await page.getByRole('button', { name: /^Bathroom/ }).click()
    await page.getByRole('group', { name: 'Hand it to' }).getByRole('button', { name: 'Ari' }).click()
    await expect(page.getByRole('dialog')).toContainText('Waiting for Ari')
    await page.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Change' }).click()
    await page.getByRole('group', { name: 'You are' }).getByRole('button', { name: 'Ari' }).click()
    await page.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(group(page, 'Also today')).toContainText('Clean the bathroom')
    await page.getByRole('button', { name: 'I will' }).click()
    await expect(group(page, 'Yours')).toContainText('Clean the bathroom')
  })

  test('a home without areas hears nothing of them', async ({ page }) => {
    await open(page, 'sample=river')
    await page.getByRole('button', { name: 'New chore' }).click()
    await page.getByText('More').click()
    await expect(page.getByText('Area', { exact: true })).toHaveCount(0)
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
    await page.getByRole('button', { name: 'Take off 3 shirts' }).click()
    await expect(page.getByRole('checkbox')).toHaveCount(1)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('checkbox')).toHaveCount(2)
    await page.getByRole('button', { name: 'Sections' }).click()
    await sheet.getByLabel('New section').fill('Clothes')
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Where 3 shirts goes' }).click()
    await sheet.getByRole('button', { name: 'Clothes' }).click()
    await expect(group(page, 'Clothes')).toContainText('3 shirts')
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
    await expect(page.getByRole('button', { name: /^Mia/ })).toContainText('Small hands')
    await expect(page.getByRole('button', { name: /Luce/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Pets/ }).getByRole('img', { name: 'Mia' })).toBeVisible()
  })
})

test.describe('Turns and being away', () => {
  test('a chore goes around, and the next one has it when it is done', async ({ page }) => {
    await open(page, 'sample=flatmates')
    const sheet = page.getByRole('dialog')
    await page.getByRole('button', { name: 'New chore' }).click()
    await sheet.getByLabel('What?').fill('Bins')
    await sheet.getByText('More', { exact: true }).click()
    await expect(sheet.getByRole('group', { name: 'In turns' })).toHaveCount(0)
    await sheet.getByRole('button', { name: 'Every week' }).click()
    const turns = sheet.getByRole('group', { name: 'In turns' })
    await turns.getByRole('button', { name: /Ari/ }).click()
    await turns.getByRole('button', { name: /Sam/ }).click()
    await expect(sheet.getByRole('group', { name: 'Whose turn?' }).getByRole('button')).toHaveText(['Ari', 'Sam'])
    await audit(page)
    await sheet.getByRole('button', { name: 'Add', exact: true }).click()
    await page.getByRole('button', { name: 'Bins', exact: true }).click()
    await expect(sheet).toContainText('Then Sam')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Done: Bins' }).click()
    const next = group(page, 'Next days').getByRole('listitem').filter({ hasText: 'Bins' })
    await expect(next.getByRole('img', { name: 'Sam' })).toBeVisible()
  })

  test('what is yours is anyone’s while you are away', async ({ page }) => {
    await open(page, 'sample=flatmates')
    await expect(group(page, 'Yours')).toContainText('Water the plants')
    await page.getByRole('link', { name: 'Home' }).click()
    await page.getByRole('button', { name: /^Ari/ }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('button', { name: 'I’m away' }).click()
    await audit(page)
    await sheet.getByRole('button', { name: 'Save' }).click()
    await audit(page)
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(group(page, 'Who can?')).toContainText('Water the plants')
    await page.getByRole('link', { name: 'Home' }).click()
    await page.getByRole('button', { name: /^Ari.*Away/ }).click()
    await sheet.getByRole('button', { name: 'I’m here again' }).click()
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(group(page, 'Yours')).toContainText('Water the plants')
  })
})

test.describe('Meals', () => {
  const now = (page: Page) => page.getByRole('region', { name: 'Meals' })
  const tonight = (page: Page) => now(page).getByRole('button', { name: /^Dinner/ })
  /** The days that can be planned, today first. */
  const days = (page: Page) => page.getByRole('region').filter({ has: page.getByRole('heading', { level: 2 }) })
  const dinner = (page: Page, day: number) =>
    days(page)
      .nth(day)
      .getByRole('button', { name: /^Dinner/ })

  test('is chosen with one tap from what was not eaten for a while', async ({ page }) => {
    await open(page, 'sample=flatmates')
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
    await open(page, 'sample=generations', 'meals')
    await expect(page.getByRole('button', { name: /^Dinner/ })).toHaveCount(7)
    await dinner(page, 2).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('button', { name: 'Leftovers' }).click()
    await expect(sheet).not.toContainText('Who cooks?')
    await page.keyboard.press('Escape')
    await expect(dinner(page, 2)).toContainText('Leftovers')
  })

  test('a recipe is written, found, renamed and removed', async ({ page }) => {
    await open(page, 'sample=generations', 'meals')
    await dinner(page, 4).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByLabel('What’s for dinner?').fill('Leek pie')
    await page.keyboard.press('Enter')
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
    await expect(dinner(page, 4)).toContainText('Leek tart')
    await page.getByLabel('Find by name or ingredient').fill('leeks')
    const found = group(page, 'Recipes').getByRole('listitem')
    await expect(found).toHaveText(['Leek tart'])
    await found.getByRole('link').click()
    await page.getByRole('button', { name: 'Change “Leek tart”' }).click()
    await sheet.getByRole('button', { name: 'Remove' }).click()
    await expect(group(page, 'Recipes').getByRole('listitem')).toHaveCount(7)
    await expect(dinner(page, 4)).toContainText('Leek tart')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(group(page, 'Recipes').getByRole('listitem')).toHaveCount(8)
  })

  test('each meal has its own dish, and breakfast does not begin with lasagne', async ({ page }) => {
    await open(page, 'sample=generations')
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
    await open(page, 'sample=flatmates', 'settings')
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
    await expect(now(page).getByRole('button')).toHaveText(['Brunch', 'Snack', 'Dinner', 'Midnight'])
  })

  test('what was planned for a meal that is removed stays', async ({ page }) => {
    await open(page, 'sample=generations', 'settings')
    await page.getByRole('button', { name: /^Breakfast, Lunch/ }).click()
    const sheet = page.getByRole('dialog', { name: 'Meals' })
    await sheet.getByRole('button', { name: 'Remove Lunch' }).click()
    await page.keyboard.press('Escape')
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(now(page).getByRole('listitem')).toHaveText([/^Snack/, /^Dinner/, 'OtherSandwiches'])
  })
})

test.describe('Calendars', () => {
  const events = (page: Page) => page.getByRole('region', { name: 'Calendars' }).getByRole('listitem')

  test('say what there is today, whole days first, with whose it is', async ({ page }) => {
    await open(page, 'sample=generations')
    await expect(events(page)).toHaveText([/All day.*Glass bins/, /11:00.*Appointment/, /15:30.*Dentist.*Green Street/])
    await expect(events(page).last().getByRole('img', { name: 'Bo' })).toBeVisible()
    await expect(events(page).first().getByRole('img')).toHaveCount(0)
  })

  test('a home without any says nothing', async ({ page }) => {
    await open(page, 'sample=river')
    await expect(group(page, 'Yours')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Calendars' })).toHaveCount(0)
  })

  test('whose one is, is said in Settings, and removing it can be undone', async ({ page }) => {
    await open(page, 'sample=generations', 'settings')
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
    await expect(group(page, 'Done today').getByRole('img', { name: 'Bo' })).toBeVisible()
  })

  test('forgets the question after ten seconds', async ({ page }) => {
    await page.clock.install()
    await open(page, 'sample=generations&shared=1')
    await page.getByRole('button', { name: 'Done: Empty the dishwasher' }).click()
    await page.clock.runFor(9_000)
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.clock.runFor(1_500)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(group(page, 'Who can?')).toContainText('Empty the dishwasher')
  })

  test('an area is accepted only with the right face', async ({ page }) => {
    await open(page, 'sample=generations&shared=1')
    const request = page.getByText('Ari, Toni would like you')
    for (const [name, left] of [
      ['Kai', 1],
      ['Ari', 0],
    ] as const) {
      await page.getByRole('button', { name: 'I will' }).click()
      await page.getByRole('dialog').getByRole('button', { name }).click()
      await expect(request).toHaveCount(left)
    }
  })
})

test.describe('The demo', () => {
  test('sends nothing, and works without a network', async ({ page, context, baseURL }) => {
    const elsewhere: string[] = []
    page.on('request', (r) => !r.url().startsWith(baseURL!) && !r.url().startsWith('data:') && elsewhere.push(r.url()))
    await open(page, 'sample=flatmates')
    await page.evaluate(() => document.fonts.ready)
    await context.setOffline(true)
    await page.getByRole('button', { name: 'I’ll take it: Dishes' }).click()
    await page.getByRole('link', { name: 'Lists' }).click()
    await page.getByRole('checkbox').first().click()
    await page.getByRole('link', { name: 'Today' }).click()
    await expect(group(page, 'Yours')).toContainText('Dishes')
    expect(elsewhere).toEqual([])
  })

  test('keeps what was done after a reload, and starts again when asked', async ({ page }) => {
    await open(page, 'sample=flatmates')
    await page.getByRole('button', { name: 'I’ll take it: Dishes' }).click()
    await page.reload()
    await expect(group(page, 'Yours')).toContainText('Dishes')
    await page.getByRole('button', { name: 'Change' }).click()
    await page.getByRole('button', { name: 'Start again' }).click()
    await expect(group(page, 'Who can?')).toContainText('Dishes')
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
        for (const screen of ['today', 'lists', 'meals', 'home', 'settings'])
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
            const add = page.getByRole('button', { name: 'New chore' })
            // Not everyone there may change chores, so their shared screen does not offer it.
            if (shared && sample === 'generations') return expect(add).toHaveCount(0)
            await add.click()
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
    await open(page, 'sample=flatmates', 'settings')
    await expect(group(page, 'About')).toContainText(/Version\d+\.\d+\.\d+/)
    for (const [name, href] of [
      ['Buy me a coffee', 'https://buymeacoffee.com/pixari'],
      ['Sponsor on GitHub', 'https://github.com/sponsors/pixari'],
    ])
      await expect(page.getByRole('link', { name })).toHaveAttribute('href', href)
    if (!process.env.BASE_URL) expect(elsewhere).toEqual([])
  })
})
