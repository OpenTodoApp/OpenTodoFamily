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
    Object.assign(window, { told })
    window.familyShell = {
      bridge: 1,
      platform: 'ios',
      app: '1.0.0',
      capabilities: ['screen', 'notify', 'server', 'bar'],
      painted: () => {},
      keepScreenOn: () => {},
      allowNotifications: async () => 'denied',
      scheduleDaily: () => {},
      notify: () => {},
      clearNotifications: () => {},
      backgroundDone: () => {},
      changeServer: () => {},
      places: (json) => void told.push(json),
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
      { id: 'lists', label: 'Lists' },
      { id: 'cleaning', label: 'Cleaning' },
      { id: 'meals', label: 'Meals' },
      { id: 'home', label: 'Home' },
    ],
    current: 'today',
    colours: { bar: '#ffffff', ink: '#17191c' },
    dark: false,
  })
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await expect(page.locator('header').getByRole('button', { name: 'New chore' })).toBeVisible()

  // The app opens a place as its bar is tapped.
  await page.evaluate(() => (location.hash = '#/lists'))
  await expect(page.getByRole('heading', { level: 1, name: 'Lists' })).toBeVisible()
  await expect.poll(async () => (await last()).current).toBe('lists')
  await page.evaluate(() => (location.hash = '#/settings'))
  await expect.poll(async () => (await last()).current).toBe(null)

  // The bar follows the page's look.
  await page.evaluate(() => (document.documentElement.dataset.look = 'dark'))
  await expect.poll(async () => (await last()).dark).toBe(true)
  await context.close()
})
