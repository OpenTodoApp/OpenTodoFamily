import { expect, test } from '@playwright/test'

// The demo in the app (OpenSpec change native-lived-in): tried from the app's first screen, it is drawn as a real home is,
// and its settings lead to one's own home.
test('in the app, Shopping has each thing as a drawing in the colour of its aisle', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB' })
  await context.addInitScript(() => {
    const shown: string[] = []
    Object.assign(window, { shown })
    window.familyShell = {
      bridge: 1,
      platform: 'android',
      app: '1.0.0',
      capabilities: ['bar', 'shopping'],
      painted: () => {},
      places: () => {},
      shopping: (json: string) => void shown.push(json),
    } as unknown as typeof window.familyShell
  })
  const page = await context.newPage()
  await page.goto('/?sample=generations&lang=en#/lists')
  const last = () =>
    page.evaluate(() => JSON.parse((window as unknown as { shown: string[] }).shown.at(-1) || '{}') as object)
  await expect.poll(last).toMatchObject({
    me: { hue: 'orange' },
    scene: { evening: expect.any(Boolean) },
    sections: expect.arrayContaining([
      expect.objectContaining({
        aisle: 'produce',
        hue: 'green',
        items: expect.arrayContaining([expect.objectContaining({ drawing: 'food-apple' })]),
      }),
    ]),
  })
  await context.close()
})

test('in the app, the demo draws Today and leads to another home', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB' })
  await context.addInitScript(() => {
    const told: string[] = []
    Object.assign(window, { told })
    window.familyShell = {
      bridge: 1,
      platform: 'android',
      app: '1.0.0',
      capabilities: ['screen', 'notify', 'server', 'bar', 'shopping', 'today'],
      painted: () => {},
      keepScreenOn: () => {},
      allowNotifications: async () => 'denied',
      scheduleDaily: () => {},
      notify: () => {},
      clearNotifications: () => {},
      backgroundDone: () => {},
      changeServer: () => void told.push('server'),
      places: (json) => void told.push(`places ${json}`),
      shopping: () => {},
      today: (json) => void told.push(`today ${json}`),
    }
  })
  interface Today {
    day: { text: string; face?: { name: string } }[]
    groups: { people?: boolean; rows: { face?: { name: string } }[] }[]
  }
  const page = await context.newPage()
  await page.goto('/?sample=generations&lang=en')
  const told = () => page.evaluate(() => (window as unknown as { told: string[] }).told)
  const today = async () => {
    const last = (await told()).filter((t) => t.startsWith('today {')).at(-1)
    return last
      ? (JSON.parse(last.slice(6)) as { me?: { drawing?: string }; scene?: { lit: number } } & Today)
      : undefined
  }
  const bar = async () =>
    JSON.parse(
      (await told())
        .filter((t) => t.startsWith('places {'))
        .at(-1)!
        .slice(7),
    ) as {
      colours: { tint: string; sky?: string }
    }
  await expect.poll(async () => (await today())?.me?.drawing).toBeTruthy()
  expect((await today())?.scene?.lit).toEqual(expect.any(Number))
  expect((await told()).some((t) => t.startsWith('places {'))).toBe(true)

  // Whose it is colours what the day has, and everyone else's chores come person by person (native-house-of-rooms).
  expect((await today())?.day.some((d) => d.face)).toBe(true)
  const names = (await today())!.groups.find((g) => g.people)!.rows.map((r) => r.face!.name)
  expect(names.filter((n, i) => n !== names[i - 1])).toEqual([...new Set(names)])

  // The sky goes on behind the clock, until the page is scrolled.
  await page.evaluate(() => (location.hash = '#/meals'))
  await expect
    .poll(async () => (await bar()).colours)
    .toMatchObject({ tint: '#d8eee4', sky: expect.stringMatching(/^#/) })
  await expect
    .poll(async () => {
      await page.evaluate(() => scrollTo(0, 400)) // once there is something to scroll
      return (await bar()).colours.sky
    })
    .toBeUndefined()

  await page.evaluate(() => (location.hash = '#/settings'))
  await page.getByRole('button', { name: 'Open another home' }).click()
  await expect.poll(told).toContain('server')
  await context.close()
})
