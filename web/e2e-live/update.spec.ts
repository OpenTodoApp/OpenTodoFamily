import { expect, test } from '@playwright/test'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { password, startHouse } from './house.ts'

// Homes made by released versions: scripts/get-releases.sh fetches those.
const folder = process.env.OTF_TEST_RELEASES
if (process.env.CI && !folder) throw new Error('set OTF_TEST_RELEASES')

for (const version of folder ? readdirSync(folder) : [])
  test(`a home made by ${version} goes on after an update`, async ({ browser }) => {
    const house = await startHouse({ release: join(folder!, version) })
    try {
      await house.setUp()
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB' })
      const page = await context.newPage()
      await page.goto(house.url)
      await page.getByLabel('Email').fill(house.sam.email)
      await page.getByLabel('Password').fill(password)
      await page.getByRole('button', { name: 'Sign in', exact: true }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()

      // What the server keeps for itself is the turn of someone without an account.
      let n = 0
      const act = async (action: Record<string, unknown>) => {
        const answer = await page.request.post(`${house.url}/api/actions`, {
          headers: { Origin: house.url },
          data: { id: `before-${++n}`, ...action },
        })
        expect(answer.ok(), await answer.text()).toBe(true)
        return answer.json()
      }
      const ari = { headers: { Origin: house.url }, data: { email: house.ari.email, password, device: 'Ari' } }
      const aris = await browser.newContext()
      expect((await aris.request.post(`${house.url}/api/sign-in`, ari)).ok()).toBe(true)
      const added = await aris.request.post(`${house.url}/api/actions`, {
        headers: { Origin: house.url },
        data: { id: 'before-bo', type: 'addPerson', name: 'Bo', icon: 'cat', hue: 'red' },
      })
      expect(added.ok(), await added.text()).toBe(true)
      const { people } = (await added.json()) as { people: { id: string; name: string }[] }
      const id = (name: string) => people.find((p) => p.name === name)!.id
      const now = new Date()
      const day = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
      const turns = [id('Sam'), id('Bo'), id('Ari')]
      await act({
        type: 'addChore',
        input: { title: 'Bins', day, holderId: id('Sam'), turns, repeat: { days: 1, from: 'fixed' } },
      })
      await act({ type: 'addList', name: 'Present' })
      const { aisles } = await (await page.request.get(`${house.url}/api/household`)).json()
      await act({ type: 'addShopping', entries: [{ name: 'milk', sectionId: aisles[0].id }] })
      await page.reload()
      await expect(page.getByRole('button', { name: 'Done: Bins' })).toBeVisible()
      await page.goto(`${house.url}/#/lists`)
      await expect(page.getByRole('checkbox', { name: 'milk' })).toBeVisible()

      // Ticked while the server is being updated.
      await context.route('**/api/**', (r) => r.abort())
      await page.getByRole('checkbox', { name: 'milk' }).click()
      await expect(page.getByText(/^No connection/)).toBeVisible()
      await house.update()
      await context.unroute('**/api/**')
      await page.reload()

      await expect(page.getByRole('checkbox', { name: 'milk' })).toBeChecked()
      await expect(page.getByText(/^No connection/)).toHaveCount(0, { timeout: 15_000 })
      await expect(page.getByRole('link', { name: 'Present' })).toBeVisible()
      await page.getByRole('link', { name: 'Today' }).click()
      await page.getByRole('button', { name: 'Done: Bins' }).click()
      await expect
        .poll(async () => {
          const { chores } = await (await page.request.get(`${house.url}/api/household`)).json()
          return chores.find((c: { title: string }) => c.title === 'Bins').holderId
        })
        .toBe(id('Bo'))
      const { shopping } = await (await page.request.get(`${house.url}/api/household`)).json()
      expect(shopping).toMatchObject([{ name: 'milk', tickedAt: expect.any(Number) }])
    } finally {
      await house.stop()
    }
  })
