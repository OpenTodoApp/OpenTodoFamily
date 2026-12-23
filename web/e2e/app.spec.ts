import { expect, test } from '@playwright/test'

// The demo in the app (OpenSpec change native-lived-in): tried from the app's first screen, it is drawn as a real home is,
// and its settings lead to one's own home.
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
  const page = await context.newPage()
  await page.goto('/?sample=generations&lang=en')
  const told = () => page.evaluate(() => (window as unknown as { told: string[] }).told)
  const today = async () => {
    const last = (await told()).filter((t) => t.startsWith('today {')).at(-1)
    return last ? (JSON.parse(last.slice(6)) as { me?: { drawing?: string }; scene?: { lit: number } }) : undefined
  }
  await expect.poll(async () => (await today())?.me?.drawing).toBeTruthy()
  expect((await today())?.scene?.lit).toEqual(expect.any(Number))
  expect((await told()).some((t) => t.startsWith('places {'))).toBe(true)

  await page.evaluate(() => (location.hash = '#/settings'))
  await page.getByRole('button', { name: 'Open another home' }).click()
  await expect.poll(told).toContain('server')
  await context.close()
})
