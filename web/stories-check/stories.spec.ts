import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import rules from '../.storybook/a11y-rules.json' with { type: 'json' }

/** The stories of the built workbench, from its index. */
const index = JSON.parse(readFileSync('storybook-static/index.json', 'utf8')) as {
  entries: Record<string, { id: string; type: string; title: string; name: string }>
}
const stories = Object.values(index.entries).filter((e) => e.type === 'story')

test('the workbench has stories', () => expect(stories.length).toBeGreaterThan(40))

for (const story of stories)
  for (const theme of ['light', 'dark'])
    test(`${story.title} / ${story.name}: ${theme}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(`/iframe.html?id=${story.id}&viewMode=story&globals=theme:${theme}`)
      await page.locator('#storybook-root > *').first().waitFor()
      // Lazy screens and the words of the language arrive after the first paint.
      await page.waitForLoadState('networkidle')
      expect(errors).toEqual([])
      const { violations } = await new AxeBuilder({ page }).include('#storybook-root').withTags(rules.tags).analyze()
      const serious = violations.filter((v) => rules.impacts.includes(v.impact ?? ''))
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    })
