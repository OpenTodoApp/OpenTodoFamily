import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('the demo leads to the website, at every width and in every language', async ({ page }) => {
  for (const [width, lang] of [
    [320, 'en'],
    [360, 'it'],
    [600, 'de'],
  ] as const) {
    await page.setViewportSize({ width, height: 780 })
    await page.goto(`/?lang=${lang}#/`)
    const link = page.getByRole('complementary', { name: 'Demo' }).getByRole('link', { name: 'family.open-todo.app' })
    await expect(link).toBeInViewport({ ratio: 1 })
    await expect(link).toHaveAttribute('href', 'https://family.open-todo.app')
    await expect(link).toHaveAttribute('target', '_blank')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})
