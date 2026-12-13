import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { hues } from './household/types'
import { en } from './i18n/en'
import { it as italian } from './i18n/it'

const css = readFileSync('src/index.css', 'utf8')
const [lightCss, darkCss] = css.split('@media (prefers-color-scheme: dark)')
const read = (text: string) =>
  Object.fromEntries([...text.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]))
const light = read(lightCss)
const dark = read(darkCss)

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

describe.each([
  ['light', light],
  ['dark', dark],
])('%s colours', (_, theme) => {
  const pairs = [
    ...['page', 'card', 'well'].flatMap((bg) => ['ink', 'soft', 'link'].map((fg) => [fg, bg])),
    ['on-act', 'act'],
    ...hues.map((h) => [`on-${h}`, h]),
  ]
  it.each(pairs)('%s reads on %s', (fg, bg) => {
    expect(contrast(theme[fg], theme[bg])).toBeGreaterThanOrEqual(4.5)
  })
})

describe('words', () => {
  const sample = { c: 'X', n: 3 }
  const text = (m: object) =>
    Object.values(m)
      .map((v) => (typeof v === 'function' ? v.toString() : v))
      .join(' ') + sample.c
  it.each([
    [
      'en',
      en,
      /\b(mum|mom|dad|mother|father|parents?|kids?|child(ren)?|wife|husband|son|daughter|project|workspace|field|token|task)\b/i,
    ],
    [
      'it',
      italian,
      /\b(mamma|papà|madre|padre|genitor[ei]|figli[oa]?|bambin[oiae]|moglie|marito|progetto|workspace|campo|token)\b/i,
    ],
  ])('%s names no family role and no OpenTodo word', (_, messages, banned) => {
    expect(text(messages)).not.toMatch(banned)
  })
})
