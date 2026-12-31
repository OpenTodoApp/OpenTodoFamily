import AxeBuilder from '@axe-core/playwright'
import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { expect, test as base, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { password, startHouse, type House, type OpenTodoPerson } from './house.ts'
import { share } from './share.ts'

const test = base.extend<{ house: House; home: House }>({
  // oxlint-disable-next-line no-empty-pattern -- Playwright wants the braces
  house: async ({}, give) => {
    const house = await startHouse()
    await give(house)
    await house.stop()
  },
  home: async ({ house }, give) => {
    await house.setUp()
    await give(house)
  },
})

const group = (page: Page, name: string) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name, exact: true }) })
    .or(page.getByRole('region', { name, exact: true }))
/** Opens the whole day on a phone, where it is a line of pills, and keeps trying until `check` passes. */
const inTheDay = (page: Page, check: () => Promise<void>) =>
  expect(async () => {
    const unfold = page.getByRole('button', { name: 'The day', expanded: false })
    if (await unfold.isVisible()) await unfold.click()
    await check()
  }).toPass({ timeout: 15_000 })
const audit = async (page: Page) =>
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0].html}`)).toEqual([])

const phone = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  locale: 'en-GB',
  reducedMotion: 'reduce' as const,
}
const tablet = {
  viewport: { width: 1180, height: 820 },
  hasTouch: true,
  locale: 'en-GB',
  reducedMotion: 'reduce' as const,
}

async function enter(
  browser: Browser,
  house: House,
  person: OpenTodoPerson,
  device: typeof phone = phone,
  shared = false,
  context?: BrowserContext,
) {
  const page = await (context ?? (await browser.newContext(device))).newPage()
  await page.goto(house.url)
  await page.getByLabel('Email').fill(person.email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  if (shared) await share(page)
  return page
}
async function toCleaning(page: Page) {
  await page.getByRole('link', { name: 'Home' }).click()
  await page.getByRole('link', { name: 'Cleaning' }).click()
}
async function addChore(page: Page, name: string, who?: string) {
  await page.getByRole('button', { name: 'Add something' }).click()
  await page.getByLabel('What?').fill(name)
  // A name such as "Dinner" would be a meal: here they are all chores.
  await page.getByRole('group', { name: 'What is it?' }).getByRole('button', { name: 'Chore' }).click()
  await page.getByRole('button', { name: 'Details' }).click()
  if (who) await page.getByRole('group', { name: 'Who?' }).getByRole('button', { name: who }).click()
  await page.getByRole('button', { name: 'Add', exact: true }).click()
}

test('from an empty server to Today, on a phone', async ({ browser, house }) => {
  const guest = await house.invite('Guest')
  const page = await (await browser.newContext(phone)).newPage()
  // Through a proxy the setup code is asked; from the home network it is not.
  const behind = { Origin: house.url, 'X-Forwarded-For': '203.0.113.9' }
  const start = (setupCode: string) => page.request.post(`${house.url}/api/setup/start`, { headers: behind, data: { setupCode } }) // prettier-ignore
  expect((await start('AAAA-BBBB-CCCC')).status()).toBe(401)
  expect((await start(await house.code())).status()).toBe(200)
  await page.goto(house.url)
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await audit(page)
  await page.getByLabel('Email').fill(house.ari.email)
  await page.getByLabel('Password').fill('wrong')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('alert')).toContainText('do not match')
  await audit(page)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('listitem')).toHaveText(['Chores', 'People', 'Shopping', 'Meals'])
  await expect(page.getByRole('checkbox', { name: 'Sam' })).toBeChecked()
  await page.getByRole('checkbox', { name: 'Guest' }).uncheck()
  await audit(page)
  await page.getByRole('button', { name: 'Connect' }).click()

  await expect(page.getByRole('heading', { name: 'Where shall we start?' })).toBeVisible()
  await page.getByRole('button', { name: 'Dishes', exact: true }).click()
  await page.getByRole('button', { name: 'Vacuum' }).click()
  await expect(group(page, 'Up for grabs').getByRole('listitem')).toHaveCount(2)
  await audit(page)

  const { projects } = await house.sam.call<{ projects: { name: string; workspace_id: string }[] }>('GET', '/projects')
  expect(projects.filter((p) => p.workspace_id === house.workspaceId).map((p) => p.name).sort()).toEqual(['Chores', 'Meals', 'People', 'Shopping']) // prettier-ignore
  const guests = await guest.call<{ projects: { workspace_id: string }[] }>('GET', '/projects')
  expect(guests.projects.filter((p) => p.workspace_id === house.workspaceId)).toEqual([])
  await page.getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('button', { name: 'Sam' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Guest' })).toHaveCount(0)
  expect(house.log()).not.toContain(password)
  expect(house.log()).not.toContain('otw_')
})

test('the thread: taken on a phone, ticked in OpenTodo, done on the tablet', async ({ browser, home }) => {
  const kitchen = await enter(browser, home, home.ari, tablet, true)
  const sams = await enter(browser, home, home.sam)
  await addChore(sams, 'Dishes')
  const began = Date.now()
  await expect(group(kitchen, 'Up for grabs')).toContainText('Dishes')
  expect(Date.now() - began).toBeLessThan(2000)
  await sams.getByRole('button', { name: 'I’ll take it: Dishes' }).click()
  await expect(group(sams, 'Yours today')).toContainText('Dishes')

  type Task = { id: string; title: string; assignee_id?: string }
  let task: Task | undefined
  await expect(async () => {
    const { tasks } = await home.sam.call<{ tasks: Task[] }>('GET', '/tasks')
    task = tasks.find((t) => t.title === 'Dishes')
    expect(task?.assignee_id).toBe(home.sam.id)
  }).toPass()
  await home.sam.call('PATCH', `/tasks/${task!.id}`, { completed_at: Date.now() })
  // Sam has nothing left, and steps aside to the row of faces.
  await expect(kitchen.getByText('All done today').locator('..').getByRole('img', { name: 'Sam' })).toBeVisible({
    timeout: 15_000,
  })
})

test('someone without an account, and changing a chore', async ({ browser, home }) => {
  const page = await enter(browser, home, home.ari)
  await page.getByRole('link', { name: 'Home' }).click()
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByLabel('Name').fill('sam')
  await expect(page.getByText('There is already one with this name.')).toBeVisible()
  await audit(page)
  await page.getByLabel('Name').fill('Bo')
  await page.getByRole('button', { name: 'Turtle' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Add' }).click()
  await expect(page.getByRole('button', { name: 'Without an account Bo', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Today' }).click()
  await addChore(page, 'Set the table', 'Bo')
  await expect(group(page, 'Everyone else').getByRole('button', { name: 'Bo' })).toBeVisible()
  await page
    .getByRole('listitem')
    .getByRole('button', { name: /^Set the table/ })
    .last()
    .click()
  await page.getByRole('button', { name: 'Change' }).click()
  await page.getByRole('dialog').getByLabel('Again').selectOption('Every day')
  await page.getByLabel('Done means').fill('Glasses too')
  await audit(page)
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('button', { name: 'Done: Set the table' }).click()
  await expect(group(page, 'Coming up')).toContainText('tomorrow')
  // It is shown before the server has it, and only lists are kept on the device until then.
  await expect(async () => {
    const { chores } = await page.evaluate(() => fetch('/api/household').then((r) => r.json()))
    expect(chores.find((c: { title: string }) => c.title === 'Set the table').doneAt).toBeTruthy()
  }).toPass()
  await page.reload()
  await expect(group(page, 'Coming up')).toContainText('Set the table')
  await page
    .getByRole('listitem')
    .getByRole('button', { name: /^Set the table/ })
    .last()
    .click()
  await expect(page.getByRole('dialog')).toContainText('Glasses too')
})

test('people: invited, added with the password, connected to a name, and moved out', async ({ browser, home }) => {
  const page = await enter(browser, home, home.ari)
  const sheet = page.getByRole('dialog')
  const add = page.getByRole('button', { name: 'Add', exact: true })
  await page.getByRole('link', { name: 'Home' }).click()

  // A name first, with something to look after.
  await add.click()
  await page.getByLabel('Name').fill('Bo')
  await page.getByRole('button', { name: 'Turtle' }).click()
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByRole('link', { name: 'Today' }).click()
  await addChore(page, 'Set the table', 'Bo')
  await page.getByRole('link', { name: 'Home' }).click()

  // A link for whoever has no account yet.
  await page.getByRole('button', { name: /Bo$/ }).click()
  await sheet.getByRole('button', { name: 'Connect an account' }).click()
  await sheet.getByRole('button', { name: 'Invite with a link' }).click()
  await sheet.getByLabel('Your OpenTodo password').fill('wrong')
  await sheet.getByRole('button', { name: 'Make the link' }).click()
  await expect(sheet.getByRole('alert')).toContainText('The password is not right')
  await audit(page)
  await sheet.getByLabel('Your OpenTodo password').fill(password)
  await sheet.getByRole('button', { name: 'Make the link' }).click()
  const link = await sheet.getByLabel('Link', { exact: true }).inputValue()
  expect(link).toContain('/invite/w/')
  await audit(page)
  await sheet.getByRole('button', { name: 'Close' }).click()
  const mia = await home.join('Mia', link)

  await page.getByRole('button', { name: /Bo$/ }).click()
  await sheet.getByRole('button', { name: 'Connect an account' }).click()
  await sheet.getByRole('button', { name: 'Mia' }).click({ timeout: 15_000 })
  await sheet.getByLabel('Your OpenTodo password').fill(password)
  await audit(page)
  await sheet.getByRole('button', { name: 'Connect an account' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Bo$/ })).toHaveCount(0)
  const mias = await enter(browser, home, mia)
  await expect(group(mias, 'Yours today')).toContainText('Set the table')

  // Moved out: the phone says so by itself, and nobody gets back in alone.
  await page.getByRole('button', { name: 'Mia', exact: true }).click()
  await sheet.getByRole('button', { name: 'Remove' }).click()
  await expect(mias.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await mias.getByLabel('Email').fill(mia.email)
  await mias.getByLabel('Password').fill(password)
  await mias.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(mias.getByRole('alert')).toContainText('not part of this home')

  // Back with one tap; someone who is not the owner may do it too.
  const sams = await enter(browser, home, home.sam)
  await sams.getByRole('link', { name: 'Home' }).click()
  await sams.getByRole('button', { name: 'Add', exact: true }).click()
  await sams.getByRole('dialog').getByRole('button', { name: 'Mia' }).click()
  await expect(sams.getByLabel('Your OpenTodo password')).toHaveCount(0)
  await sams.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Mia', exact: true })).toBeVisible()
  const guest = await home.invite('Guest')
  await sams.getByRole('button', { name: 'Add', exact: true }).click()
  await sams.getByRole('dialog').getByRole('button', { name: 'With an account' }).click({ timeout: 15_000 })
  await sams.getByRole('dialog').getByRole('button', { name: guest.name }).click()
  await expect(sams.getByText('Only Ari can add them')).toBeVisible()
  await expect(sams.getByRole('dialog').getByRole('button', { name: 'Add', exact: true })).toBeDisabled()
})

test('shopping: written on one phone, ticked on another, and undone', async ({ browser, home }) => {
  const [aris, sams] = [await enter(browser, home, home.ari), await enter(browser, home, home.sam)]
  for (const page of [aris, sams]) await page.getByRole('link', { name: 'Lists' }).click()
  await aris.getByLabel('What do we need?').fill('milk, 6 eggs and bread')
  await aris.keyboard.press('Enter')
  await aris.getByRole('checkbox', { name: 'bread' }).click() // before the server has named it
  await expect(group(sams, 'Dairy and eggs').getByRole('checkbox')).toHaveText([/milk/, /eggs.*6/])
  await expect(group(sams, 'In the cart')).toContainText('bread')
  await sams.getByRole('checkbox', { name: 'milk' }).click()
  await expect(group(aris, 'In the cart')).toContainText('milk')
  await sams.getByRole('button', { name: 'Undo' }).click()
  await expect(group(aris, 'Dairy and eggs')).toContainText('milk')
  await audit(aris)
})

test('shopping: two people want the milk, and the second is told whose it is', async ({ browser, home }) => {
  const [aris, sams] = [await enter(browser, home, home.ari), await enter(browser, home, home.sam)]
  for (const page of [aris, sams]) await page.getByRole('link', { name: 'Lists' }).click()
  await aris.getByLabel('What do we need?').fill('milk, bread')
  await aris.keyboard.press('Enter')
  const milk = (page: Page) => page.getByRole('checkbox', { name: /^milk/ })
  const pick = async (page: Page, name: string) => {
    await milk(page).click({ button: 'right' })
    await page.getByRole('group', { name: 'Who gets it?' }).getByRole('button', { name }).click()
  }
  await expect(milk(sams)).toBeVisible()
  // The news does not reach Sam's phone.
  const news = /\/api\/(events|household)$/
  await sams.route(news, (route) => route.abort())
  await sams.reload().catch(() => undefined)
  await expect(milk(sams)).toHaveAccessibleName('milk')
  await pick(aris, 'Ari')
  await expect(milk(aris)).toHaveAccessibleName('milk Ari gets it')
  await sams.unroute(news)
  await sams.route(/\/api\/events$/, (route) => route.abort())
  await pick(sams, 'Sam')
  await expect(sams.getByText('Someone else was first.')).toBeVisible()
  await expect(milk(sams)).toHaveAccessibleName('milk Ari gets it')
  // Now it is known, and a decision.
  await pick(sams, 'Sam')
  await sams.unroute(/\/api\/events$/)
  await expect(milk(aris)).toHaveAccessibleName('milk Sam gets it')
})

test('turns: done in OpenTodo, and someone without an account is away, said in the kitchen', async ({
  browser,
  home,
}) => {
  const kitchen = await enter(browser, home, home.ari, tablet, true)
  const aris = await enter(browser, home, home.ari)
  const sheet = aris.getByRole('dialog')
  await aris.getByRole('link', { name: 'Home' }).click()
  await aris.getByRole('button', { name: 'Add', exact: true }).click()
  await sheet.getByLabel('Name').fill('Bo')
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(aris.getByRole('button', { name: /Bo$/ })).toBeVisible()
  await aris.getByRole('link', { name: 'Today' }).click()
  await aris.getByRole('button', { name: 'Add something' }).click()
  await sheet.getByLabel('What?').fill('Bins')
  await sheet.getByRole('button', { name: 'Details' }).click()
  await sheet.getByLabel('Again').selectOption('Every day')
  for (const name of [/Ari/, /Bo/, /Sam/])
    await sheet.getByRole('group', { name: 'In turns' }).getByRole('button', { name }).click()
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()
  type Tasks = { tasks: { id: string; title: string; completed_at: number | null }[] }
  const bins = async () => (await home.ari.call<Tasks>('GET', '/tasks')).tasks.find((x) => x.title === 'Bins')!
  await expect(async () => expect(await bins()).toBeTruthy()).toPass()

  await home.ari.call('PATCH', `/tasks/${(await bins()).id}`, { completed_at: Date.now() })
  const next = aris.getByRole('listitem').filter({ hasText: 'Bins' })
  await expect(next.getByRole('img', { name: 'Bo' })).toBeVisible({ timeout: 45_000 })

  await kitchen.getByRole('link', { name: 'Home' }).click()
  await kitchen.getByRole('button', { name: /Bo$/ }).click()
  await kitchen.getByRole('button', { name: 'Bo is away' }).click()
  await kitchen.getByRole('button', { name: 'Save' }).click()
  await audit(kitchen)
  await expect(next.getByRole('img', { name: 'Sam' })).toBeVisible({ timeout: 15_000 })
  await expect(kitchen.getByRole('button', { name: /Bo.*Away/ })).toBeVisible()
})

test('a week from long ago is read again, and planned again', async ({ browser, home }) => {
  const { projects } = await home.ari.call<{ projects: { id: string; name: string }[] }>('GET', '/projects')
  const project_id = projects.find((p) => p.name === 'Meals')!.id
  const { sections } = await home.ari.call<{ sections: { id: string; name: string; project_id: string }[] }>('GET', '/sections') // prettier-ignore
  const section_id = sections.find((s) => s.project_id === project_id && s.name === 'Dinner')!.id
  const day = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)
  const weekday = (new Date().getUTCDay() + 6) % 7
  const monday = -weekday - 5 * 7
  for (const [i, title] of ['Lentils', 'Gnocchi', 'Lentils', 'Gnocchi', 'Lentils', 'Gnocchi', 'Lentils'].entries())
    await home.ari.call('POST', '/tasks', { title, project_id, section_id, due: { date: day(monday + i) } })

  const sams = await enter(browser, home, home.sam)
  const aris = await enter(browser, home, home.ari)
  for (const page of [sams, aris]) await page.getByRole('link', { name: 'Meals' }).click()
  const rows = (page: Page) => page.getByRole('region').filter({ hasNot: page.getByRole('region'), has: page.getByRole('heading', { level: 3 }) }) // prettier-ignore
  const back = sams.getByRole('button', { name: 'The week before' })
  for (let i = 0; i < 4; i++) await back.click()
  await sams.context().setOffline(true)
  await back.click()
  await expect(sams.getByText('This week cannot be shown without a network.')).toBeVisible()
  await audit(sams)
  await sams.context().setOffline(false)
  await sams.getByRole('button', { name: 'Try again' }).click()
  await expect(sams.getByRole('heading', { name: /^5 weeks ago/ })).toBeVisible()
  await expect(rows(sams)).toContainText(['Lentils', 'Gnocchi', 'Lentils', 'Gnocchi', 'Lentils', 'Gnocchi', 'Lentils'])
  await sams.getByRole('button', { name: 'Plan this week again' }).click()
  const there = weekday < 4 ? 'This week' : 'Next week'
  await expect(sams.getByRole('heading', { name: new RegExp(`^${there}`) })).toBeVisible()
  await expect(sams.getByRole('status')).toContainText('copied')
  if (weekday >= 4) await aris.getByRole('button', { name: 'The week after' }).click()
  await expect(rows(aris).last()).toContainText('Lentils', { timeout: 15_000 })
  // Cleared by one, undone by the same, and the other sees both.
  await sams.getByRole('button', { name: 'Copy or clear the week' }).click()
  await sams
    .getByRole('dialog')
    .getByRole('button', { name: /^Clear/ })
    .click()
  await expect(rows(aris).last()).not.toContainText('Lentils', { timeout: 15_000 })
  await sams.getByRole('button', { name: 'Undo' }).click()
  await expect(rows(aris).last()).toContainText('Lentils', { timeout: 15_000 })
  await sams.getByRole('button', { name: 'Copy or clear the week' }).click()
  await sams
    .getByRole('dialog')
    .getByRole('button', { name: /^Clear/ })
    .click()
})

test('meals: chosen in the kitchen, cooked from a recipe written in OpenTodo', async ({ browser, home }) => {
  const kitchen = await enter(browser, home, home.ari, tablet, true)
  const sams = await enter(browser, home, home.sam)
  const tonight = (page: Page) => page.getByRole('region', { name: 'Meals' }).getByRole('button', { name: /^Dinner/ })
  const { projects } = await home.ari.call<{ projects: { id: string; name: string }[] }>('GET', '/projects')
  const project_id = projects.find((p) => p.name === 'Meals')!.id
  await home.ari.call('POST', '/notes', {
    title: 'Baked pasta',
    project_id,
    description: 'As Grandma does.\n\n- 400 g pasta\n- cheese\n\nBake it.',
  })
  await sams.getByRole('link', { name: 'Meals' }).click()
  await sams.getByRole('link', { name: 'Recipes' }).click()
  await sams.getByRole('link', { name: 'Baked pasta' }).click({ timeout: 15_000 })
  await expect(sams.getByRole('article')).toContainText('As Grandma does.')
  await audit(sams)

  await tonight(kitchen).click()
  const sheet = kitchen.getByRole('dialog')
  await sheet.getByRole('button', { name: 'Baked pasta' }).click()
  await sheet.getByRole('button', { name: 'Sam' }).click()
  await sheet.getByRole('button', { name: 'Put on the shopping list' }).click()
  await sheet.getByRole('button', { name: 'Put on the shopping list' }).click()
  await sams.getByRole('link', { name: 'Today' }).click()
  // The day is a line of pills, or stays open when the dinner comes while it is being looked at.
  await inTheDay(sams, () => expect(tonight(sams)).toContainText('Baked pasta', { timeout: 1000 }))
  await expect(tonight(sams).getByRole('img', { name: 'Sam' })).toBeVisible()
  await sams.getByRole('link', { name: 'Lists' }).click()
  await expect(sams.getByRole('checkbox', { name: /pasta/ })).toContainText('400 g')

  // A recipe that was just written is still there after a reload, at the address the server gave it.
  await sams.getByRole('link', { name: 'Meals' }).click()
  await sams.getByRole('link', { name: 'Recipes' }).click()
  await sams.getByRole('button', { name: 'New recipe' }).click()
  await sams.getByLabel('Dish').fill('Soup')
  await sams.getByLabel('Ingredients').fill('2 leeks')
  await sams.getByRole('button', { name: 'Add', exact: true }).click()
  await sams.getByRole('link', { name: 'Soup' }).click()
  await expect(async () => {
    const { notes } = await home.sam.call<{ notes: { id: string; title: string; description: string }[] }>(
      'GET',
      '/notes',
    )
    const soup = notes.find((n) => n.title === 'Soup')!
    expect(soup.description).toBe('## Ingredients\n\n- 2 leeks')
    expect(sams.url()).toContain(soup.id)
  }).toPass()
  await sams.reload()
  await expect(sams.getByRole('article')).toContainText('2 leeks')

  // A meal of the home's own, planned for on another phone.
  await sams.goto(`${new URL(sams.url()).origin}/#/settings/home`)
  await sams.getByRole('button', { name: 'Breakfast, Lunch, Dinner' }).click()
  await sams.getByRole('dialog').getByRole('button', { name: 'Snack', exact: true }).click()
  await kitchen.getByRole('button', { name: 'Snack: choose' }).click({ timeout: 15_000 })
  await kitchen.getByLabel('What’s for snack?').fill('Apple')
  await kitchen.keyboard.press('Enter')
  await kitchen.keyboard.press('Escape')
  await expect(async () => {
    const { tasks } = await home.sam.call<{ tasks: { title: string; section_id: string | null }[] }>(
      'GET',
      `/tasks?project_id=${project_id}`,
    )
    const { sections } = await home.sam.call<{ sections: { id: string; name: string }[] }>('GET', '/sections')
    const at = tasks.find((x) => x.title === 'Apple')!.section_id
    expect(sections.find((x) => x.id === at)!.name).toBe('Snack')
  }).toPass()
})

test('an appointment: written on a phone, moved in the kitchen', async ({ browser, home }) => {
  const aris = await enter(browser, home, home.ari)
  const kitchen = await enter(browser, home, home.sam, tablet, true)
  for (const page of [aris, kitchen]) await page.goto(`${home.url}/#/calendar`)
  await aris.getByRole('button', { name: 'New appointment', exact: true }).click()
  const sheet = (page: Page) => page.getByRole('dialog')
  await sheet(aris).getByLabel('What?').fill('Train')
  await sheet(aris).getByRole('button', { name: 'Ari' }).click()
  await sheet(aris).getByLabel('Time').fill('18:15')
  await sheet(aris).getByRole('button', { name: 'Someone drops off or picks up' }).click()
  await sheet(aris).getByRole('group', { name: 'Who drops off?' }).getByRole('button', { name: 'Sam' }).click()
  await sheet(aris).getByRole('button', { name: 'Add' }).click()
  const train = (page: Page) => page.getByRole('main').getByRole('button', { name: /Train/ })
  await expect(train(kitchen)).toContainText(/18:15[^]*Sam drops off/, { timeout: 15_000 })
  await train(kitchen).click()
  await sheet(kitchen).getByLabel('Time').fill('19:00')
  await sheet(kitchen).getByRole('button', { name: 'Save' }).click()
  await expect(train(aris)).toContainText('19:00', { timeout: 15_000 })
  const { tasks } = await home.ari.call<{ tasks: { title: string; due: { time?: string } }[] }>('GET', '/tasks')
  expect(tasks.find((x) => x.title === 'Train')!.due.time).toBe('19:00')
  await train(aris).click()
  await sheet(aris).getByRole('button', { name: 'Remove' }).click()
  await expect(train(kitchen)).toHaveCount(0, { timeout: 15_000 })
  await aris.goto(`${home.url}/#/today`)
  await expect(aris.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  await expect(aris.getByText(/Drop off Ari/)).toHaveCount(0)
})

test('steps: begun on a phone, finished on the other', async ({ browser, home }) => {
  const [aris, sams] = [await enter(browser, home, home.ari), await enter(browser, home, home.sam)]
  await aris.getByRole('button', { name: 'Add something' }).click()
  await aris.getByLabel('What?').fill('Close the home')
  await aris.getByRole('button', { name: 'Details' }).click()
  await aris.getByRole('button', { name: 'Steps' }).click()
  await aris.getByRole('button', { name: 'Close the home' }).click()
  await aris.getByLabel('Steps').fill('Windows\nLights\nDoor')
  await aris.getByLabel('Again').selectOption('daily')
  await aris.getByRole('button', { name: 'Add', exact: true }).click()
  const chore = (page: Page) => page.getByRole('button', { name: /^Close the home/ })
  await expect(chore(sams)).toContainText('0 of 3 done', { timeout: 15_000 })
  await chore(aris).click()
  await aris.getByRole('button', { name: 'Step by step' }).click()
  for (const step of ['Windows', 'Lights']) {
    await expect(aris.getByRole('heading', { name: step })).toBeVisible()
    await aris.getByRole('button', { name: 'Done', exact: true }).press('Enter')
  }
  await expect(chore(sams)).toContainText('2 of 3 done', { timeout: 15_000 })
  await chore(sams).click()
  await sams.getByRole('button', { name: 'Step by step' }).click()
  await expect(sams.getByRole('heading', { name: 'Door' })).toBeVisible()
  await sams.getByRole('button', { name: 'Done', exact: true }).press('Enter')
  await expect(aris.getByText('Close the home: done')).toBeVisible({ timeout: 15_000 })
  const { tasks } = await home.ari.call<{ tasks: { title: string; completed_at: number | null; series_id?: string }[] }>('GET', '/tasks') // prettier-ignore
  const open = tasks.filter((x) => ['Windows', 'Lights', 'Door'].includes(x.title) && !x.series_id)
  expect(open.map((x) => !!x.completed_at)).toEqual([false, false, false])
})

test('two homes: turned on, a person given both, and another name', async ({ browser, home }) => {
  const [aris, sams] = [await enter(browser, home, home.ari), await enter(browser, home, home.sam)]
  const at = (page: Page, where: string) => page.evaluate((hash) => void (location.hash = hash), `#/${where}`)
  await at(aris, 'settings/home')
  await aris.getByRole('checkbox', { name: /two homes/ }).check()
  await aris.getByLabel('First home').fill('Hill')
  await aris.getByLabel('Second home').fill('River')
  await aris.getByRole('button', { name: 'Save' }).click()
  await at(sams, 'home')
  await expect(sams.getByRole('region', { name: 'River' })).toBeVisible({ timeout: 15_000 })
  await sams.getByRole('button', { name: /^Sam/ }).first().click()
  await sams.getByRole('button', { name: 'Lives in…' }).click()
  await sams.getByRole('button', { name: 'Both' }).click()
  await sams.getByRole('button', { name: 'A week each' }).click()
  await sams.getByRole('button', { name: 'Save' }).click()
  await at(aris, 'home')
  await expect(aris.getByRole('region', { name: 'Hill' })).toContainText(/Sam until/, { timeout: 15_000 })
  await at(aris, 'settings/home')
  await aris.getByLabel('First home').fill('Mill')
  await aris.getByRole('button', { name: 'Save' }).click()
  await expect(sams.getByRole('region', { name: 'Mill' })).toContainText(/Sam until/, { timeout: 15_000 })
  // A room by the river: what there is to do in it is nothing to Sam, who is at the mill this week.
  const act = (page: Page, action: object) =>
    page.evaluate(
      (a) => fetch('/api/actions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a) }).then((r) => r.json()), // prettier-ignore
      action,
    )
  const made = await act(aris, { type: 'addRooms', id: crypto.randomUUID(), rooms: [{ name: 'Boat house', holderIds: [], chores: [{ title: 'Dry the ropes', day: await aris.evaluate(() => new Date().toLocaleDateString('sv')), repeat: null }] }] }) // prettier-ignore
  await at(sams, 'today')
  await expect(sams.getByText('Dry the ropes')).toBeVisible({ timeout: 15_000 })
  const household = made.household ?? made
  const room = household.areas.find((a: { name: string }) => a.name === 'Boat house').id
  await act(aris, {
    type: 'changeArea',
    id: crypto.randomUUID(),
    area: room,
    name: 'Boat house',
    includes: '',
    home: 'b',
  })
  await expect(sams.getByText('Dry the ropes')).toHaveCount(0, { timeout: 15_000 })
  await act(aris, { type: 'removeArea', id: crypto.randomUUID(), area: room, chores: true })
  // Sam's bag for the river: written on Sam's phone, a chore on everyone's.
  await at(sams, 'home')
  await sams.getByRole('button', { name: /^Sam/ }).first().click()
  await sams.getByRole('button', { name: /^Lives in/ }).click()
  await sams.getByRole('button', { name: 'Something to bring' }).click()
  await sams.getByLabel('What to bring').fill('Charger\nBoots')
  await sams.getByRole('button', { name: 'Save' }).click()
  const bags = () => aris.evaluate(() => fetch('/api/household').then((r) => r.json()).then((h) => h.chores.filter((c: { ride?: { way: string } }) => c.ride?.way === 'bag'))) // prettier-ignore
  await expect.poll(async () => (await bags()).map((c: { title: string; steps: object[] }) => `${c.title}, ${c.steps.length}`), { timeout: 15_000 }).toEqual(['Sam: bag for the other home, 2']) // prettier-ignore
  await act(aris, { type: 'removeChore', id: crypto.randomUUID(), chore: (await bags())[0].id })
  // The other tests have one home.
  await at(sams, 'home')
  await at(aris, 'settings/home')
  await aris.getByRole('checkbox', { name: /two homes/ }).uncheck()
  await expect(sams.getByRole('region', { name: 'Mill' })).toHaveCount(0, { timeout: 15_000 })
})

test('calendars: added on a phone, seen in the kitchen', async ({ browser, home }) => {
  test.setTimeout(150_000) // chores go along within half a minute, and here they do it twice
  const aris = await enter(browser, home, home.ari)
  const settings = `${home.url}/#/settings/home`
  const { calendars } = await aris.evaluate(() => fetch('/api/household').then((r) => r.json()))
  if (!calendars) {
    if (process.env.CI) throw new Error('this OpenTodo does not share calendars')
    // An OpenTodo from before shared calendars: nothing speaks of them.
    await aris.goto(settings)
    await expect(aris.getByRole('heading', { name: 'Meals' })).toBeVisible()
    await expect(aris.getByText('Calendars')).toHaveCount(0)
    return
  }
  await home.ari.call('PUT', '/settings/calendar-feeds', { enabled: false })
  await aris.goto(settings)
  await expect(aris.getByText('Its owner can turn that on there')).toBeVisible({ timeout: 15_000 })
  await audit(aris)
  await home.ari.call('PUT', '/settings/calendar-feeds', { enabled: true })
  await expect(aris.getByRole('button', { name: 'New calendar' })).toBeVisible({ timeout: 15_000 })
  await aris.goto(home.url)
  let day = new Date().toLocaleDateString('sv').replaceAll('-', '')
  const school = createServer((r, answer) => {
    if (r.url !== '/bo.ics') return void answer.writeHead(404).end()
    const event = `BEGIN:VEVENT\r\nUID:1\r\nDTSTAMP:20260101T000000Z\r\nSUMMARY:Dentist\r\nDTSTART:${day}T153000\r\nDTEND:${day}T160000\r\nEND:VEVENT\r\n` // prettier-ignore
    answer.end(`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:test\r\n${event}END:VCALENDAR\r\n`)
  }).listen(0, '127.0.0.1')
  await once(school, 'listening')
  const at = `http://127.0.0.1:${(school.address() as AddressInfo).port}`
  await home.ari.call('PUT', '/settings/webhooks', { allowPrivate: true })

  await aris.getByRole('link', { name: 'Home' }).click()
  await aris.getByRole('button', { name: 'Add', exact: true }).click()
  await aris.getByLabel('Name').fill('Bo')
  await aris.getByRole('dialog').getByRole('button', { name: 'Add' }).click()
  const kitchen = await enter(browser, home, home.sam, tablet, true)
  await aris.goto(settings)
  await aris.getByRole('button', { name: 'New calendar' }).click()
  const sheet = aris.getByRole('dialog')
  await sheet.getByLabel('Address').fill(`${at}/wrong.ics`)
  await sheet.getByLabel('Name').fill('School')
  await sheet.getByRole('button', { name: 'Bo' }).click()
  await audit(aris)
  await sheet.getByRole('button', { name: 'Add' }).click()
  await expect(sheet.getByRole('alert')).toHaveText('No calendar could be read at this address.')
  await sheet.getByLabel('Address').fill(`${at}/bo.ics`)
  await sheet.getByRole('button', { name: 'Add' }).click()
  await expect(group(aris, 'Calendars').getByRole('button', { name: /^School/ })).toBeVisible()
  const events = (page: Page) => page.getByRole('list', { name: 'Calendars' })
  await expect(events(kitchen)).toContainText(/15:30\s*Dentist/, { timeout: 15_000 })
  await expect(events(kitchen).getByRole('img', { name: 'Bo' })).toBeVisible()
  await audit(kitchen)
  await aris.getByRole('link', { name: 'Today' }).click()
  await inTheDay(aris, () =>
    expect(aris.getByRole('region', { name: 'The day' })).toContainText('Dentist', { timeout: 1000 }),
  )

  // Who takes Bo there is said in the kitchen, and is a chore on that person's phone.
  await events(kitchen)
    .getByRole('button', { name: /Dentist/ })
    .click()
  const ride = kitchen.getByRole('dialog')
  await ride.getByRole('group', { name: 'Who drops off?' }).getByRole('button', { name: 'Ari' }).click()
  await ride.getByRole('group', { name: 'Who picks up?' }).getByRole('button', { name: 'Anyone' }).click()
  await audit(kitchen)
  await ride.getByRole('button', { name: 'Save' }).click()
  await expect(events(kitchen)).toContainText('Ari drops off')
  await expect(group(aris, 'Yours today')).toContainText('Drop off Bo: Dentist15:30', { timeout: 15_000 })
  await expect(group(aris, 'Up for grabs')).toContainText('Pick up Bo: Dentist16:00')

  // The appointment is moved to tomorrow, and the chores go along.
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  day = tomorrow.toLocaleDateString('sv').replaceAll('-', '')
  const { subscriptions } = await home.ari.call<{ subscriptions: { id: string }[] }>(
    'GET',
    '/calendar-feeds/subscriptions',
  )
  await home.ari.call('POST', `/calendar-feeds/subscriptions/${subscriptions[0].id}/refresh`, {})
  await expect(async () => {
    await aris.reload()
    await expect(group(aris, 'Coming up')).toContainText('Drop off Bo', { timeout: 1000 })
    await expect(group(aris, 'Yours today')).toHaveCount(0, { timeout: 1000 })
  }).toPass({ timeout: 40_000 })
  day = new Date().toLocaleDateString('sv').replaceAll('-', '')
  await home.ari.call('POST', `/calendar-feeds/subscriptions/${subscriptions[0].id}/refresh`, {})
  await expect(async () => {
    await aris.reload()
    await expect(group(aris, 'Yours today')).toContainText('Drop off Bo', { timeout: 1000 })
  }).toPass({ timeout: 40_000 })

  // Sam may say whose it is, and nothing else; nobody is told the address.
  const sams = await enter(browser, home, home.sam)
  await sams.goto(settings)
  await group(sams, 'Calendars')
    .getByRole('button', { name: /^School/ })
    .click()
  await expect(sams.getByRole('dialog').getByRole('button', { name: 'Remove' })).toHaveCount(0)
  expect(await sams.evaluate(() => fetch('/api/household').then((r) => r.text()))).not.toContain('bo.ics')
  expect(await aris.evaluate(() => JSON.stringify(localStorage))).not.toContain('bo.ics')

  await aris.goto(settings)
  await group(aris, 'Calendars')
    .getByRole('button', { name: /^School/ })
    .click()
  await sheet.getByRole('button', { name: 'Remove' }).click()
  await expect(events(kitchen)).toHaveCount(0, { timeout: 15_000 })
  await aris.getByRole('button', { name: 'Undo' }).click()
  await expect(events(kitchen)).toContainText('Dentist', { timeout: 15_000 })
  school.close()
})

test('sections: added and filled on one phone, removed and undone on another', async ({ browser, home }) => {
  const [aris, sams] = [await enter(browser, home, home.ari), await enter(browser, home, home.sam)]
  for (const page of [aris, sams]) await page.getByRole('link', { name: 'Lists' }).click()
  await aris.getByLabel('What do we need?').fill('milk, tahini')
  await aris.keyboard.press('Enter')
  await expect(group(aris, 'Other')).toContainText('tahini')
  await aris.getByRole('button', { name: 'Change', exact: true }).click()
  await aris.getByRole('button', { name: 'Aisles' }).click()
  await aris.getByLabel('New aisle').fill('For the cat')
  await aris.keyboard.press('Enter')
  await aris.getByRole('button', { name: 'For the cat: earlier' }).click() // before the server has named it
  await aris.getByLabel('Name of Dairy and eggs').fill('Fridge')
  await aris.keyboard.press('Enter')
  await aris.getByRole('button', { name: 'Close' }).click()
  await aris.getByRole('button', { name: 'Change “tahini”' }).click()
  await aris.getByRole('button', { name: 'For the cat' }).click()
  await expect(group(sams, 'For the cat')).toContainText('tahini')
  await expect(group(sams, 'Fridge')).toContainText('milk')
  await sams.getByRole('button', { name: 'Change', exact: true }).click()
  await sams.getByRole('button', { name: 'Aisles' }).click()
  await sams.getByRole('button', { name: 'Remove For the cat' }).click()
  await expect(group(aris, 'Other')).toContainText('tahini')
  await sams.getByRole('dialog').getByRole('button', { name: 'Undo' }).click()
  await expect(group(aris, 'For the cat')).toContainText('tahini')
})

test('OpenTodo goes away and comes back', async ({ browser, home }) => {
  const page = await enter(browser, home, home.sam)
  // It is shown before the server has it, and what the server never had is lost with OpenTodo.
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/actions') && r.ok())
  await addChore(page, 'Dishes')
  await saved
  await expect(page.getByRole('button', { name: 'Done: Dishes' })).toBeVisible()
  await home.stopOpenTodo()
  // Somebody else may be first to take it, so that does not wait. What is done is done.
  await page.getByRole('button', { name: 'I’ll take it: Dishes' }).click()
  await expect(page.getByText('Not saved: OpenTodo does not answer.')).toBeVisible()
  await expect(page.getByText('No connection. This may be out of date.')).toBeVisible()
  await expect(group(page, 'Up for grabs')).toContainText('Dishes')
  await page.getByRole('button', { name: 'Done: Dishes' }).click()
  await expect(page.getByText('No connection. This will be saved later.')).toBeVisible()
  await home.startOpenTodo()
  await expect(page.getByText('No connection.')).toHaveCount(0, { timeout: 15_000 })
  await expect(group(page, 'Done today')).toContainText('Dishes')
  const { tasks } = await home.sam.call<{ tasks: { title: string; completed_at?: number }[] }>('GET', '/tasks')
  expect(tasks.find((t) => t.title === 'Dishes')!.completed_at).toBeTruthy()
})

test('a lost phone is signed out from another device', async ({ browser, home }) => {
  const lost = await enter(browser, home, home.sam)
  const other = await enter(browser, home, home.sam, tablet)
  await other.getByRole('link', { name: 'Home' }).click()
  await other.getByRole('link', { name: 'Settings', exact: true }).click()
  await audit(other)
  await other.getByRole('button', { name: /^Sign out: / }).click()
  await expect(lost.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await other.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(other.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})

test('a shopping list deleted in OpenTodo is made again, and nothing else stops', async ({ browser, home }) => {
  const page = await enter(browser, home, home.ari)
  const { projects } = await home.ari.call<{ projects: { id: string; name: string }[] }>('GET', '/projects')
  await home.ari.call('DELETE', `/projects/${projects.find((p) => p.name === 'Shopping')!.id}`)
  await page.getByRole('link', { name: 'Lists' }).click()
  await expect(page.getByText('The shopping list is no longer in OpenTodo.')).toBeVisible({ timeout: 15_000 })
  await page.getByRole('link', { name: 'Today' }).click()
  await addChore(page, 'Dishes')
  await expect(group(page, 'Up for grabs')).toContainText('Dishes')
  await page.getByRole('link', { name: 'Lists' }).click()
  await page.getByRole('button', { name: 'Make it' }).click()
  await page.getByLabel('Email').fill(home.ari.email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('listitem').first()).toContainText('Ready')
  await page.getByRole('button', { name: 'Connect' }).click()
  await expect(page.getByLabel('What do we need?')).toBeVisible()
})

test('a whole trip to the store without a network', async ({ browser, home }) => {
  const context = await browser.newContext(phone)
  let page = await enter(browser, home, home.sam, phone, false, context)
  await page.getByRole('link', { name: 'Lists' }).click()
  const things = ['milk', 'eggs', 'bread', 'apples', 'rice', 'coffee', 'peas', 'soap', 'water', 'tofu']
  const field = page.getByLabel('What do we need?')
  await field.fill(things.join(', '))
  await page.keyboard.press('Enter')
  await expect(page.getByText('10 things')).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect(async () => expect(await page.evaluate(() => caches.keys())).toHaveLength(1)).toPass()
  await page.waitForTimeout(500)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText(/^No connection/)).toBeVisible()
  for (const name of things) {
    await page.waitForTimeout(500) // two taps in one place within half a second count as one
    await page.getByRole('checkbox', { name }).click()
  }
  /** It shows the last few until it is opened. */
  const inTheCart = async (p: Page) => {
    const cart = group(p, 'In the cart')
    const all = cart.getByRole('button', { name: '10 In the cart', expanded: false })
    if (await all.count()) await all.click()
    await expect(cart.getByRole('checkbox')).toHaveCount(10, { timeout: 15_000 })
  }
  await inTheCart(page)
  await field.fill('tahini')
  await page.keyboard.press('Enter')
  await expect(page.getByText('No connection. This will be saved later.')).toBeVisible()
  await audit(page)
  await page.close()

  const atHome = await enter(browser, home, home.ari)
  await atHome.getByRole('link', { name: 'Lists' }).click()
  await atHome.getByLabel('What do we need?').fill('lemons')
  await atHome.keyboard.press('Enter')
  await expect(atHome.getByText('11 things')).toBeVisible()

  page = await context.newPage()
  await page.goto(`${home.url}/#/lists`)
  await expect(async () => inTheCart(page)).toPass()
  await context.setOffline(false)
  for (const p of [page, atHome]) {
    await expect(async () => inTheCart(p)).toPass()
    await expect(p.getByText('2 things')).toBeVisible()
    await expect(p.getByText('No connection')).toHaveCount(0)
  }
  const { tasks } = await home.sam.call<{ tasks: { title: string; completed_at?: number }[] }>('GET', '/tasks')
  const done = (wanted: boolean) => tasks.filter((t) => !!t.completed_at === wanted).map((t) => t.title)
  expect(done(true).sort()).toEqual(things.toSorted())
  expect(
    done(false)
      .filter((t) => ['tahini', 'lemons'].includes(t))
      .sort(),
  ).toEqual(['lemons', 'tahini'])
})

test('chores ticked without a network are kept, and done once', async ({ browser, home }) => {
  const context = await browser.newContext(phone)
  let page = await enter(browser, home, home.sam, phone, false, context)
  for (const name of ['Water the plants', 'Feed the cat', 'Take out the bins']) {
    await addChore(page, name)
    await expect(page.getByRole('button', { name: `Done: ${name}` })).toBeVisible()
  }
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect(async () => expect(await page.evaluate(() => caches.keys())).toHaveLength(1)).toPass()
  await page.waitForTimeout(500)

  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Done: Water the plants' }).click()
  await expect(page.getByText('No connection. This will be saved later.')).toBeVisible()
  const ticked = Date.now()
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: 'Done: Feed the cat' }).click()
  await expect(group(page, 'Done today').getByText('Feed the cat')).toBeVisible()
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: 'Done: Take out the bins' }).click()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: 'Done: Take out the bins' })).toBeVisible()
  await audit(page)
  await page.close()

  // Somebody else does one of them meanwhile.
  const atHome = await enter(browser, home, home.ari)
  await atHome.getByRole('button', { name: 'Done: Feed the cat' }).click()
  await expect(group(atHome, 'Done today').getByText('Feed the cat')).toBeVisible()
  await atHome.waitForTimeout(4000) // so that the two times can be told apart

  page = await context.newPage()
  await page.goto(home.url)
  await expect(group(page, 'Done today').getByText('Water the plants')).toBeVisible()
  await context.setOffline(false)
  for (const p of [page, atHome]) {
    await expect(group(p, 'Done today').getByText('Water the plants')).toBeVisible({ timeout: 15_000 })
    await expect(group(p, 'Done today').getByText('Feed the cat')).toHaveCount(1)
    await expect(p.getByRole('button', { name: 'Done: Take out the bins' })).toBeVisible()
    await expect(p.getByText('No connection')).toHaveCount(0)
  }
  const { tasks } = await home.sam.call<{ tasks: { title: string; completed_at?: number }[] }>('GET', '/tasks')
  const at = (title: string) => tasks.find((t) => t.title === title)!.completed_at
  expect(Math.abs(at('Water the plants')! - ticked)).toBeLessThan(3000)
  expect(at('Take out the bins')).toBeFalsy()
})

test('a device keeps nothing after signing out, and shows nothing of a home it was never in', async ({
  browser,
  home,
}) => {
  const context = await browser.newContext(phone)
  const page = await enter(browser, home, home.sam, phone, false, context)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.getByRole('link', { name: 'Home' }).click()
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('family-home'))).toBeNull()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: /^No answer/ })).toBeVisible()
  await expect(page.getByText('Via Roma')).toHaveCount(0)
})

test('signed out while shopping waits: it is saved for the same person, and for nobody else', async ({
  browser,
  home,
}) => {
  const other = await enter(browser, home, home.sam, tablet)
  await other.getByRole('link', { name: 'Home' }).click()
  for (const [who, thing, saved] of [
    [home.ari, 'secret cake', false],
    [home.sam, 'tahini', true],
  ] as const) {
    const context = await browser.newContext(phone)
    const page = await enter(browser, home, home.sam, phone, false, context)
    await page.getByRole('link', { name: 'Lists' }).click()
    await context.setOffline(true)
    await page.getByLabel('What do we need?').fill(thing)
    await page.keyboard.press('Enter')
    await expect(page.getByText('No connection. This will be saved later.')).toBeVisible()
    await other.getByRole('link', { name: 'Settings', exact: true }).click()
    await other.getByRole('button', { name: /^Sign out: / }).click()
    await expect(other.getByRole('button', { name: /^Sign out: / })).toHaveCount(0)
    await other.getByRole('link', { name: 'Home', exact: true }).click()

    await context.setOffline(false)
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText(thing)).toHaveCount(0)
    await page.reload()
    await page.getByLabel('Email').fill(who.email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('link', { name: 'Lists' }).click()
    await expect(page.getByRole('checkbox', { name: thing })).toHaveCount(saved ? 1 : 0)
    const { tasks } = await home.sam.call<{ tasks: { title: string }[] }>('GET', '/tasks')
    expect(tasks.filter((t) => t.title === thing)).toHaveLength(saved ? 1 : 0)
  }
})

test('a role made for one person limits them and the tablet, and nobody else', async ({ browser, home }) => {
  const sams = await enter(browser, home, home.sam)
  const screen = await enter(browser, home, home.ari, tablet, true)
  const aris = await enter(browser, home, home.ari)
  await addChore(aris, 'Dishes')
  for (const page of [sams, screen]) await expect(page.getByRole('button', { name: 'Add something' })).toBeVisible()

  await aris.getByRole('link', { name: 'Home' }).click()
  await aris.getByRole('button', { name: 'Sam', exact: true }).click()
  await expect(aris.getByRole('group', { name: 'Drawing' })).toHaveCount(0)
  await aris.getByRole('button', { name: 'New role' }).click()
  await aris.getByRole('group', { name: 'Ready-made roles' }).getByRole('button', { name: 'Guest' }).click()
  await audit(aris)
  await aris.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
  await expect(aris.getByRole('button', { name: 'Sam Guest' })).toBeVisible()

  const offersChores = async (page: Page, offered: boolean) => {
    await page.getByRole('button', { name: 'Add something' }).click()
    await page.getByLabel('What?').fill('Milk')
    const kinds = page.getByRole('group', { name: 'What is it?' })
    await expect(kinds.getByRole('button', { name: 'Chore', exact: true })).toHaveCount(offered ? 1 : 0)
    await expect(kinds.getByRole('button', { name: 'Shopping' })).toBeVisible()
    await page.keyboard.press('Escape')
  }
  for (const page of [sams, screen]) await expect(async () => offersChores(page, false)).toPass()
  await sams.getByRole('button', { name: 'Dishes', exact: true }).click()
  await expect(sams.getByRole('button', { name: 'Change', exact: true })).toHaveCount(0)
  await sams.getByRole('button', { name: 'I’ll take it', exact: true }).click()
  await expect(group(sams, 'Yours today').getByText('Dishes')).toBeVisible()
  await sams.getByRole('link', { name: 'Home' }).click()
  await expect(sams.getByRole('button', { name: 'Add', exact: true })).toHaveCount(0)
  await sams.getByRole('link', { name: 'Cleaning' }).click()
  await expect(sams.getByText('There is no cleaning plan yet.')).toBeVisible()
  await expect(sams.getByRole('button', { name: 'Make the cleaning plan' })).toHaveCount(0)

  await aris.getByRole('button', { name: 'Sam Guest' }).click()
  await aris.getByRole('button', { name: 'Change “Guest”' }).click()
  await aris.getByRole('checkbox', { name: 'Chores and areas' }).check()
  await aris.getByRole('button', { name: 'Save' }).click()
  await expect(sams.getByRole('button', { name: 'Make the cleaning plan' })).toBeVisible()
  await offersChores(screen, true)
  await aris.getByRole('button', { name: 'Sam Guest' }).click()
  await audit(aris)
  await aris.getByRole('group', { name: 'Role' }).getByRole('button', { name: 'None' }).click()
  await aris.getByRole('button', { name: 'Close' }).click()
  await sams.getByRole('navigation').getByRole('link', { name: 'Home' }).click()
  await expect(sams.getByRole('button', { name: 'Add', exact: true })).toBeVisible()
})

test('a cleaning plan on two phones, done in turns', async ({ browser, home }) => {
  const sams = await enter(browser, home, home.sam)
  const aris = await enter(browser, home, home.ari)
  for (const page of [sams, aris]) await toCleaning(page)
  await aris.getByRole('button', { name: 'Make the cleaning plan' }).click()
  const sheet = aris.getByRole('dialog')
  for (const room of ['Kitchen', 'Bathroom']) await sheet.getByRole('button', { name: room, exact: true }).click()
  await sheet.getByRole('button', { name: 'Next' }).click()
  await sheet.getByRole('button', { name: 'Next' }).click()
  for (const name of ['Ari', 'Sam'])
    await sheet.getByRole('group', { name: 'Bathroom' }).getByRole('button', { name }).click()
  await sheet.getByRole('button', { name: 'Make the plan: 9 things' }).click()
  await aris.getByRole('button', { name: /^Bathroom/ }).click() // named before the server has answered
  await sheet.getByLabel('Another thing to do here').fill('Plants')
  await aris.keyboard.press('Enter')
  await expect(sheet.getByRole('listitem')).toHaveCount(5)

  await sams.getByRole('button', { name: /^Bathroom/ }).click()
  const there = sams.getByRole('dialog')
  await expect(there.getByRole('listitem')).toHaveCount(5)
  await there.getByRole('button', { name: 'Done: Shower' }).click()
  await expect(sheet.getByRole('listitem').filter({ hasText: 'Shower' })).toContainText('Done today')
  await sheet.getByLabel('How often: Shower').selectOption('Every 3 days')
  await expect(there.getByLabel('How often: Shower')).toHaveValue('3')
  await aris.reload()
  await aris.getByRole('button', { name: /^Kitchen/ }).click()
  await expect(aris.getByLabel('How often: Cooker hood')).toHaveValue('180')
})

test('a week each, set on one phone, kept by the server and seen on the other', async ({ browser, home }) => {
  const sams = await enter(browser, home, home.sam)
  const aris = await enter(browser, home, home.ari)
  await toCleaning(aris)
  await aris.getByRole('button', { name: 'Make the cleaning plan' }).click()
  const sheet = aris.getByRole('dialog')
  await sheet.getByRole('button', { name: 'Bathroom', exact: true }).click()
  await sheet.getByRole('button', { name: 'Next' }).click()
  await sheet.getByRole('button', { name: 'Next' }).click()
  for (const name of ['Sam', 'Ari'])
    await sheet.getByRole('group', { name: 'Bathroom' }).getByRole('button', { name }).click()
  await sheet.getByRole('button', { name: /^Make the plan/ }).click()
  await aris.getByRole('button', { name: /^Bathroom/ }).click()
  await sheet.getByRole('button', { name: 'Change who looks after it' }).click()
  await sheet.getByLabel('A week each').check()
  await sheet.getByRole('button', { name: 'Save' }).click()

  await sams.reload()
  await expect(sams.getByRole('status').filter({ hasText: 'This week it’s yours: Bathroom' })).toBeVisible()
  await toCleaning(sams)
  await sams.getByRole('button', { name: /^Bathroom/ }).click()
  await expect(sams.getByRole('dialog')).toContainText('This week Sam, then Ari')
  await aris.reload()
  await aris.getByRole('button', { name: /^Bathroom/ }).click()
  await expect(aris.getByRole('dialog')).toContainText('This week Sam, then Ari')
})

test('a birthday on two phones and in the kitchen', async ({ browser, home }) => {
  const sams = await enter(browser, home, home.sam)
  const screen = await enter(browser, home, home.ari, tablet, true)
  const aris = await enter(browser, home, home.ari)
  const soon = new Date(Date.now() + 5 * 86_400_000)
  const born = `${soon.getFullYear() - 30}-${String(soon.getMonth() + 1).padStart(2, '0')}-${String(soon.getDate()).padStart(2, '0')}`
  await aris.getByRole('link', { name: 'Home' }).click()
  await aris.getByRole('button', { name: 'Add a date' }).click()
  await aris.getByRole('group', { name: 'Whose?' }).getByRole('button', { name: 'Sam' }).click()
  await aris.getByLabel('Day of birth').fill(born)
  await aris.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
  for (const page of [sams, screen])
    await expect(page.getByRole('region', { name: 'Dates' })).toContainText('Sam’s birthdayturns 30In 5 days')

  await sams.getByRole('button', { name: /^Sam’s birthday/ }).click()
  await expect(sams.getByRole('button', { name: 'Remove' })).toBeVisible()
  await expect(sams.getByRole('button', { name: 'Ideas for the present' })).toHaveCount(0)
  await aris.getByRole('button', { name: /^Sam’s birthday/ }).click()
  await aris.getByRole('button', { name: 'Ideas for the present' }).click()
  await aris.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
  await expect(aris.getByRole('navigation', { name: 'Lists' })).toContainText('Present for Sam')
  await aris.reload()
  await aris.getByRole('link', { name: 'Home' }).click()
  await expect(aris.getByRole('button', { name: /^Sam’s birthday/ })).toBeVisible()
  await sams.getByRole('button', { name: 'Remove' }).click()
  await expect(screen.getByRole('region', { name: 'Dates' })).toHaveCount(0)
})

test('a surprise: two phones and the kitchen', async ({ browser, home }) => {
  const sams = await enter(browser, home, home.sam)
  const aris = await enter(browser, home, home.ari)
  const kitchen = await enter(browser, home, home.sam, tablet, true)
  for (const page of [sams, aris, kitchen]) await page.getByRole('link', { name: 'Lists' }).click()
  const chips = (page: Page) => page.getByRole('navigation', { name: 'Lists' }).getByRole('link')
  const sheet = sams.getByRole('dialog')

  await sams.getByRole('button', { name: 'New list' }).click()
  await audit(sams)
  await sheet.getByLabel('Name').fill('Present for Ari')
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()
  await sams.getByLabel('Add to the list').fill('book, scarf')
  await sams.keyboard.press('Enter')
  await sams.getByRole('checkbox', { name: 'book' }).click()
  await expect(group(sams, 'Done')).toContainText('book')
  await sams.reload()
  await expect(group(sams, 'Done')).toContainText('book')
  await audit(sams)
  for (const page of [aris, kitchen]) {
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Lists', level: 1 })).toBeVisible()
    await expect(chips(page)).toHaveText(['Shopping'])
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('Present')
  }

  // One for everyone needs the password, and a wrong one shares nothing.
  await sams.getByRole('button', { name: 'New list' }).click()
  await sheet.getByLabel('Name').fill('Bags')
  await sheet.getByRole('button', { name: 'Everyone' }).click()
  await sheet.getByLabel('Your OpenTodo password').fill('wrong-password-1')
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(sheet.getByRole('alert')).toHaveText('The password is not right.')
  await audit(sams)
  await sheet.getByLabel('Your OpenTodo password').fill(password)
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(sheet).toHaveCount(0)
  await sams.getByLabel('Add to the list').fill('socks')
  await sams.keyboard.press('Enter')
  for (const page of [aris, kitchen]) {
    await expect(chips(page)).toHaveText(['Shopping', 'Bags'])
    await page.getByRole('link', { name: 'Bags' }).click()
    await expect(page.getByRole('button', { name: 'Change “Bags”' })).toHaveCount(0)
  }
  await aris.getByRole('checkbox', { name: 'socks' }).click()
  for (const page of [sams, kitchen]) await expect(group(page, 'Done')).toContainText('socks')
  // The next trip: it is all to do again, once, for everyone.
  await kitchen.getByRole('button', { name: 'Use it again' }).click()
  for (const page of [aris, sams, kitchen]) {
    await expect(group(page, 'Done')).toHaveCount(0)
    await expect(page.getByRole('checkbox', { name: 'socks' })).toHaveCount(1)
  }
  await kitchen.getByRole('button', { name: 'Undo' }).click()
  for (const page of [aris, sams]) await expect(group(page, 'Done')).toContainText('socks')

  // Taken back: it goes from the other screens, and what was open there is Shopping again.
  await sams.getByRole('button', { name: 'Change “Bags”' }).click()
  await sheet.getByRole('button', { name: 'Only me' }).click()
  await sheet.getByLabel('Your OpenTodo password').fill(password)
  await sheet.getByRole('button', { name: 'Save' }).click()
  for (const page of [aris, kitchen]) {
    await expect(chips(page)).toHaveText(['Shopping'])
    await expect(page.getByLabel('What do we need?')).toBeVisible()
  }
  await expect(chips(sams)).toHaveCount(3)
})

test('what is typed on a new list stays when a slow server names it', async ({ browser, home }) => {
  const page = await enter(browser, home, home.sam)
  let release = () => {}
  const held = new Promise<void>((done) => (release = done))
  await page.route('**/api/actions', async (route) => {
    await held
    await route.continue()
  })
  await page.getByRole('link', { name: 'Lists' }).click()
  await page.getByRole('button', { name: 'New list' }).click()
  await page.getByLabel('Name').fill('Camping')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByLabel('Add to the list').fill('tent')
  const address = page.url()
  release()
  await expect(async () => expect(page.url()).not.toBe(address)).toPass()
  await expect(page.getByLabel('Add to the list')).toHaveValue('tent')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('checkbox', { name: 'tent' })).toBeVisible()
})

test('the first person creates the home and OpenTodo’s owner, then uses OpenTodo too', async ({ browser }) => {
  const house = await startHouse({ empty: true })
  try {
    const page = await (await browser.newContext(phone)).newPage()
    await page.goto(house.url)
    await expect(page.getByRole('heading', { name: 'Create the home' })).toBeVisible()
    await audit(page)
    await page.getByLabel('Your name').fill('Ari')
    await page.getByLabel('Email').fill('ari@example.com')
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Create the home' }).click()
    await expect(page.getByRole('listitem')).toHaveText(['Chores', 'People', 'Shopping', 'Meals'])
    await page.getByRole('button', { name: 'Connect' }).click()
    await expect(page.getByRole('heading', { name: 'Where shall we start?' })).toBeVisible()

    // The same account in OpenTodo, which now has its owner and asks nobody else for the token.
    const status = await (await fetch(`${house.openTodo}/api/v1/auth/status`)).json()
    expect(status.setupRequired).toBe(false)
    await page.goto(house.url)
    await page.getByRole('link', { name: 'Ari: settings' }).click()
    await page.getByRole('link', { name: 'The home', exact: true }).click()
    await expect(group(page, 'OpenTodo').getByRole('link', { name: 'Use OpenTodo too' })).toBeVisible()
    expect(house.log()).not.toContain(password)
    expect(house.log()).not.toContain('house-setup-token')
  } finally {
    await house.stop()
  }
})

test('installed without an address and with a code of one’s own', async ({ browser }) => {
  const house = await startHouse({ settings: { OTF_PUBLIC_URL: '', OTF_SETUP_CODE: 'our house, our code' } })
  try {
    const page = await (await browser.newContext(phone)).newPage()
    const from = (Origin: string, path: string, data: object) =>
      page.request.post(`${house.url}/api/${path}`, { headers: { Origin }, data })
    const who = { email: house.ari.email, password, device: 'Phone' }
    // Nothing but setup is open, and that needs the code.
    expect((await from(house.url, 'sign-in', who)).status()).toBe(403)
    expect((await from('https://evil.example', 'setup/start', { setupCode: 'AAAA-AAAA-AAAA' })).status()).toBe(401)
    expect(house.log()).not.toContain('our house')

    const behind = { Origin: house.url, 'X-Forwarded-For': '203.0.113.9' }
    expect((await page.request.post(`${house.url}/api/setup/start`, { headers: behind, data: { setupCode: 'our house, our code' } })).status()).toBe(200) // prettier-ignore
    await page.goto(house.url)
    await page.getByLabel('Email').fill(house.ari.email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Next' }).click()
    await page.getByRole('button', { name: 'Connect' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()

    // Now the address is fixed, also after a restart.
    for (const again of [false, true]) {
      if (again) await house.update()
      expect((await from('https://evil.example', 'setup/start', { setupCode: '' })).status()).toBe(403)
      expect((await from('https://evil.example', 'sign-in', who)).status()).toBe(403)
      expect((await from(house.url, 'sign-in', who)).status()).toBe(200)
    }
  } finally {
    await house.stop()
  }
})

test('OpenTodo is connected, moved and disconnected from the app', async ({ browser }) => {
  const house = await startHouse({ tellAddress: false })
  // The same OpenTodo at a second address.
  const { port } = new URL(house.openTodo)
  const moved = `http://localhost:${port}`
  try {
    const page = await (await browser.newContext(phone)).newPage()
    await page.addInitScript((code) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
      setInterval(() => canvas.getContext('2d')!.fillRect(0, 0, Math.random() * 64, 64), 50)
      navigator.mediaDevices.getUserMedia = async () => canvas.captureStream()
      window.BarcodeDetector = class {
        async detect() {
          return [{ rawValue: code }]
        }
      }
    }, house.openTodo)
    // From this computer the setup code is not asked: the one in the log is left for the sheets below.
    await house.code()
    const connect = async () => {
      await expect(page.getByRole('heading', { name: 'Where is your OpenTodo?' })).toBeVisible()
    }
    await page.goto(house.url)
    await connect()
    await audit(page)
    await page.getByLabel('Address of OpenTodo').fill('http://127.0.0.1:1')
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(page.getByRole('alert')).toContainText('There is no OpenTodo at this address')
    // The code OpenTodo shows in Settings, read by a camera that sees it at once.
    await page.getByRole('button', { name: 'Scan the code from OpenTodo' }).click()
    await expect(page.getByLabel('Address of OpenTodo')).toHaveValue(house.openTodo)
    await page.getByRole('button', { name: 'Next' }).click()
    await page.getByLabel('Email').fill(house.ari.email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Next' }).click()
    await page.getByRole('button', { name: 'Connect' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()

    await page.getByRole('link', { name: 'Ari: settings' }).click()
    await expect(page.getByText(house.ari.email)).toBeVisible()
    await page.getByRole('link', { name: 'The home', exact: true }).click()
    const card = group(page, 'OpenTodo')
    await expect(card).toContainText('Via Roma 12')
    await expect(card).toContainText(house.openTodo)
    await expect(card).toContainText(/Connected, version 1\.\d+/)

    await page.getByRole('button', { name: 'Change the address' }).click()
    const sheet = page.getByRole('dialog')
    await sheet.getByRole('button', { name: 'Next' }).click()
    await sheet.getByLabel('Address of OpenTodo').fill(moved)
    await audit(page)
    await sheet.getByLabel('Setup code').fill('AAAA-AAAA-AAAA')
    await sheet.getByRole('button', { name: 'Save' }).click()
    await expect(sheet.getByRole('alert')).toContainText('not the code')
    await sheet.getByLabel('Setup code').fill(await house.code())
    await sheet.getByRole('button', { name: 'Save' }).click()
    await expect(sheet).toHaveCount(0)
    await expect(card).toContainText(moved)

    await page.getByRole('button', { name: 'Disconnect' }).click()
    await sheet.getByRole('button', { name: 'Next' }).click()
    await sheet.getByLabel('Setup code').fill(await house.code())
    await sheet.getByRole('button', { name: 'Disconnect' }).click()
    // Back to the start, which asks no code on this computer.
    await connect()
    await expect(page.getByLabel('Address of OpenTodo')).toHaveValue(moved)
  } finally {
    await house.stop()
  }
})

test('a photo reaches every device, and nobody outside', async ({ browser, home }) => {
  const page = await enter(browser, home, home.ari)
  const sams = await enter(browser, home, home.sam)
  await page.getByRole('link', { name: 'Ari: settings' }).click()
  await page.getByRole('button', { name: /^Ari/ }).click()
  await page.getByRole('button', { name: 'Photo or drawing' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.locator('input[type=file]').setInputFiles('e2e/files/someone.png')
  await sheet.getByRole('button', { name: 'Use this' }).click()
  await sheet.getByRole('button', { name: 'Save' }).click()
  const mine = page.getByRole('link', { name: 'Today' })
  await mine.click()
  const photo = page.getByRole('link', { name: 'Ari: settings' }).locator('img')
  await expect(photo).toHaveAttribute('src', /^\/api\/photos\//)
  const address = (await photo.getAttribute('src'))!

  await sams.getByRole('link', { name: 'Home' }).click()
  const there = sams.getByRole('button', { name: /^Ari/ }).locator('img')
  await expect(there).toHaveAttribute('src', address, { timeout: 15_000 })
  await expect.poll(() => there.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(256)
  const stranger = await browser.newContext()
  expect((await stranger.request.get(new URL(address, page.url()).href)).status()).toBe(401)
  await stranger.close()

  // A photo that cannot be loaded leaves the drawing.
  await sams.route('**/api/photos/**', (r) => r.abort())
  await sams.reload()
  await expect(sams.getByRole('button', { name: /^Ari/ }).locator('svg').first()).toBeVisible()
})

test('the look of the home reaches every device', async ({ browser, home }) => {
  const page = await enter(browser, home, home.ari)
  const kitchen = await enter(browser, home, home.sam, tablet, true)
  const toned = kitchen.locator('html[data-tone]')
  await expect(toned).toHaveCount(0)
  await page.getByRole('link', { name: 'Ari: settings' }).click()
  await page.getByRole('link', { name: 'The home', exact: true }).click()
  await page.getByRole('button', { name: 'Honey' }).click()
  await expect(toned).toHaveCount(1, { timeout: 15_000 })
  await group(page, 'Your home').locator('input[type=file]').setInputFiles('e2e/files/evening.jpg')
  const picture = kitchen.locator('img.home-picture')
  await expect(picture).toHaveAttribute('src', /^\/api\/photos\/home\?v=/, { timeout: 15_000 })
  await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1600)
  await group(page, 'Your home').getByRole('button', { name: 'Remove' }).click()
  await expect(picture).toHaveCount(0, { timeout: 15_000 })
  await expect(toned).toHaveCount(1)
})

test('settings on the shared screen, and when the address is set on the server', async ({ browser, home }) => {
  const page = await enter(browser, home, home.ari)
  await page.getByRole('link', { name: 'Ari: settings' }).click()
  await page.getByRole('link', { name: 'The home', exact: true }).click()
  await expect(group(page, 'OpenTodo')).toContainText('OTF_OPENTODO_URL')
  await expect(page.getByRole('button', { name: 'Change the address' })).toHaveCount(0)
  await page.reload()
  await home.stopOpenTodo()
  await page.reload()
  await expect(group(page, 'OpenTodo')).toContainText('It does not answer')

  await home.startOpenTodo()
  const screen = await enter(browser, home, home.sam, tablet, true)
  await screen.getByRole('link', { name: 'Settings', exact: true }).click()
  await expect(screen.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await expect(screen.getByRole('heading', { level: 2 })).toHaveText([
    'Language',
    'Time format',
    'Light or dark',
    'This device is for',
    'When nobody touches it',
  ])
  await expect(screen.getByText(home.sam.email)).toHaveCount(0)
  await audit(screen)
  await screen.getByRole('link', { name: 'The home', exact: true }).click()
  await expect(screen.getByRole('heading', { level: 2 })).toHaveText(['Add a phone', 'Meals'])
  await expect(screen.getByRole('img', { name: /^QR code of / })).toBeVisible() // the code that adds a phone
  await screen.getByRole('link', { name: 'About', exact: true }).click()
  await expect(screen.getByRole('heading', { level: 2 })).toHaveText(['About', 'Support OpenTodo'])
  await screen.getByRole('link', { name: 'This screen', exact: true }).click()

  // Back to one person only with their account, and nothing of it before.
  await screen.getByRole('button', { name: 'Me', exact: true }).click()
  await screen.getByRole('dialog').getByRole('button', { name: 'Sign in' }).click()
  await expect(screen.getByLabel('Email')).toBeVisible()
  await expect(screen.getByRole('checkbox')).toHaveCount(0)
  await screen.getByLabel('Email').fill(home.ari.email)
  await screen.getByLabel('Password').fill(password)
  await screen.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(screen.getByRole('link', { name: 'Ari: settings' })).toBeVisible()
})

test('the other apps: in the settings of a phone, in the rail of a computer, not in the kitchen', async ({
  browser,
  home,
}) => {
  const apps = [
    { app: 'opentodo', url: 'https://todo.example.com' },
    { app: 'read', url: 'https://read.example.com' },
    { app: 'people', url: 'https://people.example.com' }, // not known to this version
  ]
  const withApps = async (device: typeof phone) => {
    const context = await browser.newContext(device)
    // What an OpenTodo with the list answers through the server (TestYourAppsInOpenTodo).
    await context.route('**/api/apps', (route) => route.fulfill({ json: { apps } }))
    return context
  }
  const links = (page: Page) => page.getByRole('navigation', { name: 'Your apps' }).getByRole('link')
  const onPhone = await enter(browser, home, home.ari, phone, false, await withApps(phone))
  await expect(links(onPhone)).toHaveCount(0)
  await onPhone.getByRole('link', { name: 'Ari: settings' }).click()
  await expect(links(onPhone)).toHaveText(['OpenTodo', 'OpenTodo Read'])
  await expect(links(onPhone).last()).toHaveAttribute('href', 'https://read.example.com')
  await audit(onPhone)

  const desk = { ...phone, viewport: { width: 1280, height: 800 }, hasTouch: false }
  const onDesk = await enter(browser, home, home.ari, desk, false, await withApps(desk))
  await expect(links(onDesk)).toHaveCount(2)
  await expect(onDesk.getByRole('link', { name: 'OpenTodo Read' })).toBeInViewport()
  await onDesk.getByRole('link', { name: 'Ari: settings' }).click()
  await expect(links(onDesk)).toHaveCount(2) // in the rail only
  await audit(onDesk)

  const kitchen = await enter(browser, home, home.ari, tablet, true, await withApps(tablet))
  await expect(links(kitchen)).toHaveCount(0)
  // Someone signed out, and the kitchen, learn nothing from the server itself.
  expect((await (await browser.newContext()).request.get(`${home.url}/api/apps`)).status()).toBe(401)
  expect(await (await kitchen.context().request.get(`${home.url}/api/apps`)).json()).toEqual({ apps: [] })
})

test('an icon opens the page it was saved from', async ({ browser, home }) => {
  const page = await enter(browser, home, home.sam)
  const browserSays = await page.context().newCDPSession(page)
  const manifest = async () => JSON.parse((await browserSays.send('Page.getAppManifest')).data!) // what it would install
  expect(await manifest()).toMatchObject({ id: '/', start_url: '/', name: 'OpenTodo Family' })
  await page.getByRole('link', { name: 'Meals' }).click()
  await expect.poll(manifest).toMatchObject({ id: '/?at=meals', start_url: '/#/meals', name: 'Meals' })
  const { installabilityErrors } = await browserSays.send('Page.getInstallabilityErrors')
  expect(installabilityErrors.map((e) => e.errorId).filter((e) => e !== 'in-incognito')).toEqual([])
  await page.goto('about:blank')
  await page.goto(`${home.url}/#/meals`)
  await expect(page.getByRole('heading', { name: 'Meals', level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Today' }).click()
  await expect.poll(manifest).toMatchObject({ id: '/', start_url: '/' })
})

test('a list of one’s own leaves the device when it becomes everyone’s', async ({ browser, home }) => {
  const page = await enter(browser, home, home.sam)
  await page.getByRole('link', { name: 'Lists' }).click()
  await page.getByRole('button', { name: 'New list' }).click()
  await page.getByLabel('Name').fill('Present for Ari')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByRole('link', { name: /Present for Ari/ })).toBeVisible()
  await share(page)
  await page.getByRole('link', { name: 'Lists' }).click()
  await expect(page.getByRole('link', { name: 'Shopping' })).toBeVisible()
  await expect(page.getByText('Present for Ari')).toHaveCount(0)
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('Present for Ari')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Shopping' })).toBeVisible()
  await expect(page.getByText('Present for Ari')).toHaveCount(0)
})

test('a link for Nonna, who has no account: she takes a chore, and the link is stopped', async ({ browser, home }) => {
  test.setTimeout(120_000)
  const aris = await enter(browser, home, home.ari)
  const sheet = aris.getByRole('dialog')
  await aris.getByRole('link', { name: 'Home' }).click()
  await aris.getByRole('button', { name: 'Add', exact: true }).click()
  await sheet.getByLabel('Name').fill('Nonna')
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()
  await aris.getByRole('link', { name: 'Today' }).click()
  await addChore(aris, 'Water the plants')
  await aris.getByRole('link', { name: 'Home' }).click()
  await aris.getByRole('button', { name: /Nonna$/ }).click()
  await sheet.getByRole('group', { name: 'Link for helping' }).getByRole('button', { name: 'A day' }).click()
  await sheet.getByRole('button', { name: 'Make the link' }).click()
  const link = await sheet.getByLabel('Link', { exact: true }).inputValue()
  expect(link).toMatch(/\/#\/helper\/[\w-]{40,}$/)
  await audit(aris)
  await aris.keyboard.press('Escape')

  const nonna = await (await browser.newContext(phone)).newPage()
  await nonna.goto(link)
  await expect(nonna.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  expect(nonna.url()).not.toContain('helper')
  await expect(nonna.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText(['Today', 'Lists'])
  await expect(nonna.getByRole('button', { name: 'Add something' })).toHaveCount(0)
  await nonna.getByRole('button', { name: 'I’ll take it: Water the plants' }).click()
  await expect(group(nonna, 'Yours today')).toContainText('Water the plants')
  await audit(nonna)
  await nonna.getByRole('link', { name: 'Lists' }).click()
  await nonna.getByLabel('What do we need?').fill('Milk')
  await nonna.keyboard.press('Enter')
  await expect(nonna.getByRole('checkbox', { name: 'Milk' })).toBeVisible()
  await expect(async () => {
    await nonna.reload()
    await expect(nonna.getByRole('checkbox', { name: 'Milk' })).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 15_000 })
  await nonna.getByRole('link', { name: /settings/ }).click()
  await expect(nonna.getByText(/^Hello Nonna! This link works until/)).toBeVisible()
  await audit(nonna)

  await aris.getByRole('link', { name: 'Today' }).click()
  // The only other one with something to do: the list is open already.
  await expect(aris.getByRole('list', { name: 'Nonna' })).toContainText('Water the plants', { timeout: 15_000 })
  await aris.getByRole('link', { name: 'Home' }).click()
  await aris.getByRole('button', { name: /Nonna$/ }).click()
  await expect(sheet).toContainText('Nonna’s link works until')
  await sheet.getByRole('button', { name: 'Stop the link' }).click()
  await expect(sheet.getByRole('button', { name: 'Make the link' })).toBeVisible()

  await nonna.reload()
  await expect(nonna.getByLabel('Email')).toBeVisible({ timeout: 15_000 })
  await nonna.goto(link)
  await expect(nonna.getByRole('heading', { name: 'This link does not work. Ask for a new one.' })).toBeVisible()
})

test('a reward, from the home’s list to a yes, and a chore of school days', async ({ browser, home }) => {
  const ari = await enter(browser, home, home.ari)
  await addChore(ari, 'Set the table', 'Sam')
  await ari.goto(`${home.url}/#/settings/home`)
  await ari.getByLabel('Count stars for chores').check()
  await ari.getByLabel('What you call them').fill('Tokens')
  await ari.getByLabel('What you call them').press('Enter')
  await ari.getByRole('group', { name: 'Whose wait for a yes' }).getByRole('button', { name: 'Sam' }).click()
  await ari.getByLabel('Rewards for stars').check()
  await ari.getByRole('button', { name: 'The home’s rewards' }).click()
  await ari.getByRole('button', { name: 'Add a reward' }).click()
  await ari.getByLabel('What?').fill('Stay up late')
  await ari.getByLabel('Price', { exact: true }).fill('1')
  await ari.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
  await expect(ari.getByRole('dialog').getByRole('listitem').first()).toContainText('Stay up late')
  await expect
    .poll(async () => (await (await ari.request.get(`${home.url}/api/household`)).json()).rewards?.list)
    .toMatchObject([{ name: 'Stay up late', stars: 1, icon: 'heart' }])

  // Sam cannot say yes, and has nothing to spend until someone does.
  const sam = await enter(browser, home, home.sam)
  await sam.getByRole('button', { name: 'Done: Set the table' }).click()
  await expect(sam.getByRole('status')).toContainText('waiting for a yes')
  await sam.getByRole('button', { name: /^Rewards/ }).click()
  await expect(sam.getByRole('dialog')).toContainText('1 to go')

  await ari.goto(`${home.url}/#/today`)
  await ari.reload()
  await ari.getByRole('button', { name: 'Yes: Set the table' }).click()
  await expect(ari.getByRole('status')).toContainText('Yes: Set the table')
  await expect
    .poll(async () => (await (await ari.request.get(`${home.url}/api/household`)).json()).stars.waiting ?? [])
    .toEqual([])

  await sam.reload()
  await expect(sam.getByRole('button', { name: /^Tokens/ })).toContainText('1 this week')
  await sam.getByRole('button', { name: /^Rewards/ }).click()
  await sam.getByRole('button', { name: 'Ask for it: Stay up late' }).click()
  await expect(sam.getByRole('button', { name: 'Take back: Stay up late' })).toBeVisible()
  await expect
    .poll(async () => (await (await sam.request.get(`${home.url}/api/household`)).json()).rewards.asked)
    .toHaveLength(1)

  await ari.reload()
  await ari.getByRole('button', { name: 'Yes: Sam, Stay up late' }).click()
  await expect(ari.getByText('Sam asks for')).toHaveCount(0)
  await sam.reload()
  await sam.getByRole('button', { name: /^Rewards/ }).click()
  await expect(sam.getByRole('dialog')).toContainText('0 to spend')
  await expect(sam.getByRole('dialog')).toContainText('Had')

  // Every day of the coming three weeks is a holiday: the chore waits for the first of its days after them.
  const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)
  await ari.goto(`${home.url}/#/settings/home`)
  await group(ari, 'Days without school').getByRole('button').first().click()
  await ari.getByRole('button', { name: 'Several days' }).click()
  await ari.getByLabel('From').fill(day(0))
  await ari.getByLabel('To', { exact: true }).fill(day(20))
  await ari.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
  await expect(ari.getByRole('dialog').getByRole('listitem')).toHaveCount(1)
  await ari.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await ari.goto(`${home.url}/#/today`)
  await ari.getByRole('button', { name: 'Add something' }).click()
  await ari.getByLabel('What?').fill('Pack the school bag')
  await ari.getByRole('group', { name: 'What is it?' }).getByRole('button', { name: 'Chore' }).click()
  await ari.getByRole('button', { name: 'Details' }).click()
  await ari.getByLabel('Again').selectOption('days')
  await ari.getByLabel('Not on days without school').check()
  await ari.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
  await expect
    .poll(async () => {
      const { chores } = await (await ari.request.get(`${home.url}/api/household`)).json()
      const bag = chores.find((c: { title: string }) => c.title === 'Pack the school bag')
      return bag && { rule: bag.repeat.rule, after: bag.day > day(20) && bag.day <= day(24) }
    })
    .toEqual({ rule: 'every weekday', after: true })

  // By number: with the holidays gone, today or the next school day is Day 2, and Day 2 is on it.
  const read = async () => (await (await ari.request.get(`${home.url}/api/household`)).json()) as Home
  type Home = { chores: { title: string; day: string }[]; stars: { total: Record<string, number>; taken?: unknown[] } }
  await ari.goto(`${home.url}/#/settings/home`)
  await group(ari, 'Days without school').getByRole('button').first().click()
  await ari
    .getByRole('dialog')
    .getByRole('button', { name: /^Remove/ })
    .click()
  await ari.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await group(ari, 'Days without school').getByRole('button').last().click()
  await ari.getByRole('checkbox', { name: /^Numbered school days/ }).check()
  await ari.getByRole('dialog').getByRole('button', { name: 'Day 2' }).click()
  await ari.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await ari.goto(`${home.url}/#/today`)
  await ari.getByRole('button', { name: 'Add something' }).click()
  await ari.getByLabel('What?').fill('Library books')
  await ari.getByRole('group', { name: 'What is it?' }).getByRole('button', { name: 'Chore' }).click()
  await ari.getByRole('button', { name: 'Details' }).click()
  await ari.getByLabel('Again').selectOption('school')
  await ari.getByRole('dialog').getByRole('button', { name: 'Day 2' }).click()
  await ari.getByRole('dialog').getByRole('button', { name: 'Day 1' }).click()
  await ari.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
  const weekend = [0, 6].includes(new Date().getDay())
  await expect
    .poll(async () => (await read()).chores.find((c) => c.title === 'Library books')?.day)
    .toBe(day(weekend ? (new Date().getDay() === 6 ? 2 : 1) : 0))

  // Stars by hand: two for something on no list, and one back.
  const before = Object.values((await read()).stars.total).reduce((a, b) => a + b, 0)
  await ari
    .getByRole('button', { name: /^Tokens/ })
    .first()
    .click()
  const stars = ari.getByRole('dialog')
  await stars.getByRole('button', { name: 'Give or take back: Sam' }).click()
  await stars.getByRole('button', { name: 'More stars' }).click()
  await stars.getByLabel('What for').fill('Emptied the dishwasher')
  await stars.getByRole('button', { name: 'Give' }).click()
  await stars.getByRole('button', { name: 'Give or take back: Sam' }).click()
  await stars.getByRole('button', { name: 'Take back' }).click()
  await stars.getByLabel('Why').fill('It was one')
  await stars.getByRole('button', { name: 'Take back' }).last().click()
  await expect(stars.getByText('It was one')).toBeVisible()
  await expect
    .poll(async () => {
      const { stars } = await read()
      return [Object.values(stars.total).reduce((a, b) => a + b, 0) - before, stars.taken?.length]
    })
    .toEqual([1, 1])
})
