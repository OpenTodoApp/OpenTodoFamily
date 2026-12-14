// Screenshots to look at: node shots.mjs <folder> [base address]
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const [out, base = 'http://127.0.0.1:5180'] = process.argv.slice(2)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
for (const scheme of ['light', 'dark'])
  for (const [kind, viewport, q] of [
    ['phone', { width: 390, height: 844 }, 'shared=0'],
    ['tablet', { width: 1180, height: 820 }, 'shared=1'],
    ['desktop', { width: 1440, height: 900 }, 'shared=0'],
  ])
    for (const screen of ['today', 'lists', 'home', 'settings']) {
      const page = await browser.newPage({ viewport, colorScheme: scheme })
      page.on('pageerror', (e) => console.log('ERROR', screen, e.message))
      await page.goto(`${base}/?sample=generations&lang=it&${q}#/${screen}`)
      await page.getByRole('heading', { level: 1 }).waitFor()
      await page.screenshot({ path: `${out}/${kind}-${screen}-${scheme}.png`, fullPage: screen === 'settings' })
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      if (wide > 0) console.log('too wide', kind, screen, wide)
      await page.close()
    }
// One picture per kind and theme, to see the screens side by side.
const img = (file) => `<img src="data:image/png;base64,${readFileSync(`${out}/${file}.png`).toString('base64')}">`
for (const [kind, width, height] of [
  ['phone', 1200, 1710],
  ['tablet', 1180, 1650],
]) {
  const page = await browser.newPage({ viewport: { width, height } })
  const files =
    kind === 'phone'
      ? ['light', 'dark'].flatMap((s) => ['today', 'lists', 'home'].map((n) => `${kind}-${n}-${s}`))
      : ['tablet-today-light', 'tablet-home-dark']
  await page.setContent(
    `<body style="margin:0;display:flex;flex-wrap:wrap;gap:10px;background:#888">${files.map(img).join('')}`,
  )
  await page.screenshot({ path: `${out}/all-${kind}.png` })
  await page.close()
}
await browser.close()
