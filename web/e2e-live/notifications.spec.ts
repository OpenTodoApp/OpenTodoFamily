import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { password, startHouse, type House } from './house.ts'

let house: House
test.beforeAll(async () => {
  house = await startHouse()
  await house.setUp()
})
test.afterAll(() => house.stop())

async function enter(page: Page, shared = false) {
  await page.goto(house.url)
  await page.getByLabel('Email').fill(house.ari.email)
  await page.getByLabel('Password').fill(password)
  if (shared) await page.getByRole('checkbox', { name: /screen for the whole home/ }).check()
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
}
const openSettings = async (page: Page) => {
  await page.getByRole('link', { name: 'Home' }).click()
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
}
const shown = (page: Page) =>
  page.evaluate(async () => {
    const all = await (await navigator.serviceWorker.ready).getNotifications()
    return all.map((n) => n.title)
  })

// The real push services cannot be reached from a test. The browser's side of them is played here; the server's side,
// encryption included, is tested in internal/server/notify_test.go.
test('turned on, received, opened and turned off', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'en-GB',
    reducedMotion: 'reduce',
    permissions: ['notifications'],
  })
  await context.addInitScript(() => {
    let made: object | null = null
    const key = new Uint8Array(65).fill(1)
    PushManager.prototype.subscribe = async (options) => {
      if ((options?.applicationServerKey as Uint8Array | undefined)?.length !== 65) throw new Error('not a key')
      made = {
        endpoint: 'https://web.push.apple.com/x',
        toJSON: () => ({ endpoint: 'https://web.push.apple.com/x', keys: { p256dh: `${key[0]}`, auth: 'a' } }),
        unsubscribe: async () => !(made = null),
      }
      return made as PushSubscription
    }
    PushManager.prototype.getSubscription = async () => made as PushSubscription | null
  })
  const page = await context.newPage()
  await enter(page)
  const sent: { hour: number; zone: string; lang: string }[] = []
  let refuse = true
  await page.route('**/api/notifications', async (route) => {
    if (route.request().method() !== 'PUT') return route.fallback()
    if (refuse) return route.fulfill({ status: 502, json: { error: { code: 'push_failed' } } })
    sent.push(route.request().postDataJSON())
    return route.fulfill({ json: { on: true } })
  })
  await openSettings(page)
  const settings = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Notifications' }) })
  await settings.getByRole('button', { name: 'Turn on' }).click()
  await expect(settings.getByRole('alert')).toHaveText('It did not work. Try again later.')
  refuse = false
  await settings.getByRole('button', { name: 'Turn on' }).click()
  await expect(settings.getByRole('button', { name: '8:00', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await settings.getByRole('button', { name: '18:00' }).click()
  await expect(settings.getByRole('button', { name: '18:00' })).toHaveAttribute('aria-pressed', 'true')
  expect(sent.map((s) => s.hour)).toEqual([8, 18])
  expect(sent[0].zone).toBeTruthy()
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([])
  await settings.getByRole('button', { name: 'Turn off' }).click()
  await expect(settings.getByRole('button', { name: 'Turn on' })).toBeVisible()

  // What the server sends is shown as it is, and goes when the app is opened.
  const cdp = await context.newCDPSession(page)
  const registered = new Promise<string>((done) =>
    cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
      if (registrations[0]) done(registrations[0].registrationId)
    }),
  )
  await cdp.send('ServiceWorker.enable')
  const registrationId = await registered
  const deliver = () =>
    cdp.send('ServiceWorker.deliverPushMessage', {
      origin: house.url,
      registrationId,
      data: JSON.stringify({ kind: 'answered', title: 'There is an answer for you.', open: '/#/home' }),
    })
  // Chromium sometimes forgets its first notification when it is asked for the list right away. One of the same kind
  // takes the place of the last, so there is never more than one.
  const arrives = () =>
    expect(async () => {
      await deliver()
      await page.waitForTimeout(200)
      expect(await shown(page)).toEqual(['There is an answer for you.'])
    }).toPass()
  await arrives()

  await page.getByRole('link', { name: 'Today' }).click()
  const worker = context.serviceWorkers()[0]
  await worker.evaluate(async () => {
    // Only a real tap may bring a window to the front.
    WindowClient.prototype.focus = async function () {
      return this
    }
    const self = globalThis as unknown as ServiceWorkerGlobalScope
    const [notification] = await self.registration.getNotifications()
    self.dispatchEvent(new NotificationEvent('notificationclick', { notification }))
  })
  await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible()
  await expect.poll(() => shown(page)).toEqual([])

  await arrives()
  await page.reload()
  await expect.poll(() => shown(page)).toEqual([])
})

test('a shared screen offers none', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'en-GB', permissions: ['notifications'] })
  const page = await context.newPage()
  await enter(page, true)
  await openSettings(page)
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await expect(page.getByText('Notifications')).toHaveCount(0)
  const status = await page.evaluate(async () => (await fetch('/api/notifications')).status)
  expect(status).toBe(403)
})
