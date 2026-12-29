import type { Page } from '@playwright/test'

/** On a phone and a computer the chores of the others are behind their faces: opens the next one, if there is one. */
export async function openNextOther(page: Page) {
  const next = page.getByRole('group', { name: 'Everyone else' }).locator('button[aria-expanded=false]').first()
  if (await next.count()) await next.click()
}
