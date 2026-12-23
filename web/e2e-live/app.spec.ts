import { expect, test } from '@playwright/test'
import { password, startHouse, type House } from './house.ts'

let house: House
test.beforeAll(async () => {
  house = await startHouse()
  await house.setUp()
})
test.afterAll(() => house.stop())

// The app on a phone draws the bar itself (app-shells). Its side of the bridge is played here; the apps test theirs.
test('in the app on a phone, the bar is the app’s', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'en-GB',
    reducedMotion: 'reduce',
  })
  await context.addInitScript(() => {
    const told: string[] = []
    const shown: string[] = []
    Object.assign(window, { told, shown })
    window.familyShell = {
      bridge: 1,
      platform: 'ios',
      app: '1.0.0',
      capabilities: ['screen', 'notify', 'server', 'bar', 'shopping'],
      painted: () => {},
      keepScreenOn: () => {},
      allowNotifications: async () => 'denied',
      scheduleDaily: () => {},
      notify: () => {},
      clearNotifications: () => {},
      backgroundDone: () => {},
      changeServer: () => {},
      places: (json) => void told.push(json),
      shopping: (json) => void shown.push(json),
    }
  })
  const page = await context.newPage()
  await page.goto(house.url)
  await page.getByLabel('Email').fill(house.ari.email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()

  const last = () => page.evaluate(() => JSON.parse((window as unknown as { told: string[] }).told.at(-1)!))
  await expect.poll(last).toMatchObject({
    places: [
      { id: 'today', label: 'Today' },
      { id: 'calendar', label: 'Calendar' },
      { id: 'lists', label: 'Lists' },
      { id: 'meals', label: 'Meals' },
      { id: 'home', label: 'Home' },
    ],
    current: 'today',
    add: 'Add something',
    colours: { bar: '#ffffff', ink: '#17191c' },
    dark: false,
  })
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Add something' })).toHaveCount(0) // the app's + is beside its bar
  await page.evaluate(() => dispatchEvent(new CustomEvent('family-intent', { detail: { kind: 'newChore' } })))
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // The app opens a place as its bar is tapped.
  await page.evaluate(() => (location.hash = '#/lists'))
  await expect(page.getByRole('heading', { level: 1, name: 'Lists' })).toBeVisible()
  await expect.poll(async () => (await last()).current).toBe('lists')
  expect((await last()).add).toBeUndefined()
  await page.evaluate(() => (location.hash = '#/settings'))
  await expect.poll(async () => (await last()).current).toBe(null)

  // The bar follows the page's look.
  await page.evaluate(() => (document.documentElement.dataset.look = 'dark'))
  await expect.poll(async () => (await last()).dark).toBe(true)
  await context.close()
})

// Shopping drawn by the app: the page sends what to show and does what the person asks there.
test('in the app on a phone, Shopping is the app’s', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'en-GB',
    reducedMotion: 'reduce',
  })
  await context.addInitScript(() => {
    const shown: string[] = []
    Object.assign(window, { shown })
    window.familyShell = {
      bridge: 1,
      platform: 'android',
      app: '1.0.0',
      capabilities: ['screen', 'notify', 'server', 'bar', 'shopping'],
      painted: () => {},
      keepScreenOn: () => {},
      allowNotifications: async () => 'denied',
      scheduleDaily: () => {},
      notify: () => {},
      clearNotifications: () => {},
      backgroundDone: () => {},
      changeServer: () => {},
      places: () => {},
      shopping: (json) => void shown.push(json),
    }
  })
  const page = await context.newPage()
  await page.goto(house.url)
  await page.getByLabel('Email').fill(house.ari.email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  const last = () =>
    page.evaluate(() => {
      const all = (window as unknown as { shown: string[] }).shown
      return all.length ? (all.at(-1) ? JSON.parse(all.at(-1)!) : '') : undefined
    })
  const intent = (detail: object) =>
    page.evaluate((d) => dispatchEvent(new CustomEvent('family-intent', { detail: d })), detail)
  const names = async () =>
    ((await last()).sections as { items: { name: string }[] }[]).flatMap((s) => s.items.map((i) => i.name))

  await page.evaluate(() => (location.hash = '#/lists'))
  await expect.poll(last).toMatchObject({ title: 'Shopping', words: { add: 'What do we need?', undo: 'Undo' } })
  // Family's own: the home's name and the faces of who lives there.
  const view = (await last()) as { home: string; faces: { letter: string; hue: string }[] }
  expect(view.home).not.toBe('')
  expect(view.faces.length).toBeGreaterThan(0)
  expect(view.faces[0]).toMatchObject({ letter: expect.stringMatching(/^.$/u), hue: expect.stringMatching(/^[a-z]+$/) })

  await intent({ kind: 'add', line: 'milk, 6 eggs' })
  await expect.poll(names).toEqual(expect.arrayContaining(['milk', 'eggs']))
  const milk = ((await last()).sections as { items: { id: string; name: string }[] }[])
    .flatMap((s) => s.items)
    .find((i) => i.name === 'milk')!
  await intent({ kind: 'tick', id: milk.id, on: true })
  await expect.poll(async () => (await last()).ticked.map((i: { name: string }) => i.name)).toEqual(['milk'])
  await expect.poll(async () => (await last()).notice).toMatchObject({ text: 'milk: in the cart', undo: true })
  await intent({ kind: 'undo' })
  await expect.poll(async () => (await last()).ticked).toEqual([])
  await intent({ kind: 'nonsense' }) // dropped

  // The page's own screen, for the aisles; and a list opens in the page.
  await intent({ kind: 'page' })
  await expect.poll(last).toBe('')
  await expect(page.getByLabel('What do we need?')).toBeVisible()
  await page.evaluate(() => (location.hash = '#/today'))
  await page.evaluate(() => (location.hash = '#/lists'))
  await expect.poll(async () => (await last())?.title).toBe('Shopping')
  await page.evaluate(() => (location.hash = '#/today'))
  await expect.poll(last).toBe('')
  await context.close()
})

// Today drawn by the app: the chores of the day in words, ticked and taken there through the page's own actions.
test('in the app on a phone, Today is the app’s', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'en-GB',
    reducedMotion: 'reduce',
  })
  await context.addInitScript(() => {
    const shown: string[] = []
    Object.assign(window, { shown })
    window.familyShell = {
      bridge: 1,
      platform: 'ios',
      app: '1.0.0',
      capabilities: ['screen', 'notify', 'server', 'bar', 'shopping', 'today'],
      painted: () => {},
      keepScreenOn: () => {},
      allowNotifications: async () => 'denied',
      scheduleDaily: () => {},
      notify: () => {},
      clearNotifications: () => {},
      backgroundDone: () => {},
      changeServer: () => {},
      places: () => {},
      shopping: () => {},
      today: (json) => void shown.push(json),
    }
  })
  const page = await context.newPage()
  await page.goto(house.url)
  await page.getByLabel('Email').fill(house.ari.email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  type View = {
    title: string
    groups: { take: boolean; mine?: boolean; rows: { id: string; name: string }[] }[]
    done: { name: string }[]
  }
  const last = () =>
    page.evaluate(() => {
      const all = (window as unknown as { shown: string[] }).shown
      return all.length ? (all.at(-1) ? (JSON.parse(all.at(-1)!) as unknown) : '') : undefined
    }) as Promise<View | '' | undefined>
  const intent = (detail: object) =>
    page.evaluate((d) => dispatchEvent(new CustomEvent('family-intent', { detail: d })), detail)
  const rows = async () => {
    const view = await last()
    return view ? view.groups.flatMap((g) => g.rows) : []
  }

  // The day's name, as the page's title, with its house and Ari's face (OpenSpec change native-lived-in).
  await expect.poll(last).toMatchObject({
    title: expect.stringMatching(/^[A-Z][a-z]+day$/),
    words: { take: 'I’ll take it', undo: 'Undo' },
    me: { name: expect.stringMatching(/^Ari/), hue: expect.stringMatching(/^[a-z]+$/) },
    scene: { lit: expect.any(Number), evening: expect.any(Boolean) },
  })
  await intent({ kind: 'newChore' })
  await page.getByLabel('What?').fill('Water the basil')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect.poll(async () => (await rows()).map((r) => r.name)).toContain('Water the basil')
  // Mine come first, as tiles; each chore has a drawing, even when none fits.
  expect(((await last()) as View).groups[0].mine).toBe(true)
  expect((await rows()).find((r) => r.name === 'Water the basil')).toMatchObject({
    picture: { key: expect.any(String) },
  })

  // A tap on the name opens its sheet in the page; closed, the app's Today again.
  const basil = async () => (await rows()).find((r) => r.name === 'Water the basil')!
  await intent({ kind: 'chore', id: (await basil()).id })
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect.poll(last).toBe('')
  await page.keyboard.press('Escape')
  await expect.poll(async () => (await rows()).map((r) => r.name)).toContain('Water the basil')

  await intent({ kind: 'tick', id: (await basil()).id, on: true })
  await expect.poll(async () => ((await last()) as View).done.map((d) => d.name)).toContain('Water the basil')
  await expect.poll(last).toMatchObject({ notice: { undo: true } })
  await intent({ kind: 'undo' })
  await expect.poll(async () => (await rows()).map((r) => r.name)).toContain('Water the basil')
  await context.close()
})
