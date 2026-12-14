import { expect, type Page } from '@playwright/test'

/** Makes the device a screen for the whole home, from Settings. */
export async function share(page: Page) {
  await page
    .getByRole('link', { name: 'Ari: settings' })
    .or(page.getByRole('link', { name: 'Sam: settings' }))
    .click()
  await page.getByRole('button', { name: 'The whole home' }).click()
  await page.getByRole('button', { name: 'Use it for the whole home' }).click()
  await expect(page.getByRole('button', { name: 'The whole home', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('link', { name: 'Today' }).click()
}
