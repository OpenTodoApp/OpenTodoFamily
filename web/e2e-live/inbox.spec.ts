import { expect, test } from '@playwright/test'
import { password, startHouse } from './house.ts'

test('a task made in OpenTodo without a project is in the Inbox of whoever made it', async ({ browser }) => {
  const house = await startHouse()
  try {
    await house.setUp()
    const { workspaces } = await house.ari.call<{ workspaces: { id: string; default: boolean }[] }>(
      'GET',
      '/workspaces',
    )
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB' })
    const page = await context.newPage()
    await page.goto(house.url)
    await page.getByLabel('Email').fill(house.ari.email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
    await page.goto(`${house.url}/#/lists`)
    await expect(page.getByRole('link', { name: 'Shopping', exact: true }).first()).toBeVisible()
    const inbox = page.getByRole('link', { name: 'Inbox' })
    await expect(inbox).toHaveCount(0)

    await house.ari.call('POST', '/tasks', { title: 'Renew the passport' }) // in the personal workspace
    for (const title of ['Call the bank', 'Book the dentist'])
      await house.ari.call('POST', '/tasks', { title, workspace_id: workspaces.find((w) => !w.default)!.id })
    await inbox.click({ timeout: 20_000 }) // the server looks every ten seconds
    await expect(page.getByText('Call the bank')).toBeVisible()
    await expect(page.getByText('Renew the passport')).toHaveCount(0)
    for (const name of ['Add to the list', 'Sections']) await expect(page.getByLabel(name)).toHaveCount(0)

    await page.getByRole('checkbox', { name: 'Call the bank' }).click()
    await expect(page.getByRole('checkbox', { name: 'Call the bank' })).toBeChecked()
    await expect
      .poll(async () => {
        const { tasks } = await house.ari.call<{ tasks: { title: string; completed_at: number | null }[] }>(
          'GET',
          '/tasks',
        )
        return !!tasks.find((t) => t.title === 'Call the bank')?.completed_at
      })
      .toBe(true)
    if (process.env.SHOTS)
      for (const [size, width, height] of [
        ['phone', 390, 844],
        ['desktop', 1280, 800],
      ] as const)
        // prettier-ignore
        for (const colorScheme of ['light', 'dark'] as const) {
          await page.setViewportSize({ width, height })
          await page.emulateMedia({ colorScheme })
          await page.waitForTimeout(600)
          await page.screenshot({ path: `${process.env.SHOTS}/${size}-${colorScheme}.png` })
        }
  } finally {
    await house.stop()
  }
})
