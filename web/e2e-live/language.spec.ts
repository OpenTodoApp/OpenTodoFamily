import { expect, test } from '@playwright/test'
import { password, startHouse } from './house.ts'

test('German in a home set up in English, and still there when the browser forgets', async ({ browser }) => {
  const house = await startHouse()
  try {
    await house.setUp()
    const { projects } = await house.ari.call<{ projects: { id: string; name: string }[] }>('GET', '/projects')
    // As Home Assistant adds it: without a section.
    await house.ari.call('POST', '/tasks', {
      title: 'Milch',
      project_id: projects.find((p) => p.name === 'Shopping')!.id,
    })
    const enter = async () => {
      const page = await (
        await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-GB' })
      ).newPage()
      await page.goto(house.url)
      await page.getByLabel('Email').fill(house.ari.email)
      await page.getByLabel('Password').fill(password)
      await page.getByRole('button', { name: 'Sign in', exact: true }).click()
      return page
    }
    const first = await enter()
    await expect(first.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
    await first.goto(`${house.url}/#/settings`)
    const told = first.waitForResponse((r) => r.url().endsWith('/api/language') && r.ok())
    await first.getByRole('button', { name: 'Deutsch' }).click()
    await told
    await first.goto(`${house.url}/#/meals`)
    await expect(first.getByText('Frühstück').first()).toBeVisible()
    await expect(first.getByText('Breakfast')).toHaveCount(0)

    const again = await enter() // nothing is left of the first visit
    await expect(again.getByRole('heading', { level: 1, name: 'Heute' })).toBeVisible()
    await again.goto(`${house.url}/#/lists`)
    await expect(again.getByRole('region', { name: 'Milchprodukte und Eier' })).toContainText('Milch')
  } finally {
    await house.stop()
  }
})
