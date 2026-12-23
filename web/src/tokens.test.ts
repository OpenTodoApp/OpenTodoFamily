import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { tones } from './app/colour'
import { colours } from './household/home'
import { hues } from './household/types'
import { en } from './i18n/en'
import { it as italian } from './i18n/it'
import { de as german } from './i18n/de'

const css = readFileSync('src/index.css', 'utf8')
const [lightCss, darkCss] = css.split('@variant night {')
const read = (text: string) =>
  Object.fromEntries([...text.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]))
const light = read(lightCss)
const dark = { ...light, ...read(darkCss) }

type Rgb = number[]
const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const gamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)
const ofHex = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
/** As a screen with ordinary colours shows it. */
const ofOklch = (l: number, c: number, h: number): Rgb => {
  const [a, b] = [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]
  const [x, y, z] = [
    l + 0.3963377774 * a + 0.2158037573 * b,
    l - 0.1055613458 * a - 0.0638541728 * b,
    l - 0.0894841775 * a - 1.291485548 * b,
  ].map((v) => v ** 3)
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ].map((v) => gamma(Math.min(Math.max(v, 0), 1)))
}
const luminance = (colour: Rgb) => {
  const [r, g, b] = colour.map(linear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: Rgb, b: Rgb) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

describe.each([
  ['light', light],
  ['dark', dark],
])('%s colours', (_, theme) => {
  const pairs = [
    ...['page', 'card', 'well', 'tint'].flatMap((bg) => ['ink', 'soft', 'link'].map((fg) => [fg, bg])),
    ['on-act', 'act'],
    ...hues.map((h) => [`on-${h}`, h]),
    ...hues.map((h) => [`on-${h}-full`, `${h}-full`]),
  ]
  it.each(pairs)('%s reads on %s', (fg, bg) => {
    expect(contrast(ofHex(theme[fg]), ofHex(theme[bg]))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('the sky of Today', () => {
  const inside = (text: string, block: string) => read(text.split(block)[1].split('}')[0])
  const day = css.split('.scene {\n')[1]
  const { sky: night } = inside(css, '@utility scene-night {')
  it.each([
    ['by day', day.match(/--sky: (#\w+)/)![1], /\.over-house \{\s*color: (#\w+)/],
    ['in the evening', inside(day, '&[data-evening] {').sky, /\.over-house \{\s*color: (#\w+)/],
    ['in the dark', night, /night \{\s*\.over-house \{\s*color: (#\w+)/],
    ['at rest from 20:00', night, /\[data-late\] \.over-house \{\s*color: (#\w+)/],
  ])('%s, the title reads on it', (_, sky, ink) => {
    expect(contrast(ofHex(css.match(ink)![1]), ofHex(sky))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('the colour of a home', () => {
  const [inLight, inDark] = css.split(':root[data-tone] {')[1].split('@variant night {')
  const toned = (text: string, hue: number, strength: number) =>
    Object.fromEntries(
      [...text.split('\n}\n')[0].matchAll(/--([\w-]+): oklch\(([\d.]+) calc\(([\d.]+) \* var/g)].map((m) => [
        m[1],
        ofOklch(Number(m[2]), Number(m[3]) * strength, hue),
      ]),
    )
  const plain = (theme: Record<string, string>) =>
    Object.fromEntries(Object.entries(theme).map(([name, hex]) => [name, ofHex(hex)]))
  it.each(Object.entries(tones))('%s reads, in light and dark', (_, [hue, strength]) => {
    for (const theme of [
      { ...plain(light), ...toned(inLight, hue, strength) },
      { ...plain(dark), ...toned(inDark, hue, strength) },
    ]) {
      const low = ['page', 'card', 'well', 'tint']
        .flatMap((bg) => ['ink', 'soft', 'link'].map((fg) => [fg, bg]))
        .concat([['on-act', 'act']])
        .map(([fg, bg]) => ({ fg, bg, contrast: contrast(theme[fg], theme[bg]) }))
        .filter((pair) => pair.contrast < 4.5)
      expect(low).toEqual([])
      // The title over a picture that is all black or all white.
      const shows = theme.page[0] > 0.5 ? 0.44 : 0.35
      for (const picture of [0, 1]) {
        const behind = theme.page.map((c) => c * (1 - shows) + picture * shows)
        expect(contrast(theme.ink, behind)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
  it('has the same names everywhere', () => {
    expect(['green', ...Object.keys(tones)]).toEqual([...colours])
    const server = readFileSync('../internal/household/look.go', 'utf8').match(/var colours = \[\]string\{(.*)\}/)![1]
    expect(server).toBe(colours.map((c) => `"${c}"`).join(', '))
  })
})

describe('words', () => {
  const text = (m: object): string =>
    Object.values(m)
      .map((v) => (v && typeof v === 'object' ? text(v) : String(v)))
      .join(' ')
  // The way in speaks of OpenTodo, with OpenTodo's words.
  const inside = ({ door: _, errors: __, ...rest }: typeof en) => rest
  it.each([
    ['en', en, /\b(mum|mom|dad|mother|father|parents?|kids?|child(ren)?|wife|husband|son|daughter)\b/i],
    ['it', italian, /\b(mamma|papà|madre|padre|genitor[ei]|figli[oa]?|bambin[oiae]|moglie|marito)\b/i],
    ['de', german, /\b(mama|papa|mutter|vater|eltern|kind(er)?|sohn|tochter|ehefrau|ehemann)\b/i],
  ])('%s names no family role, except in the ready-made roles', (_, { rolePresets: ___, ...messages }, banned) => {
    expect(text(messages)).not.toMatch(banned)
  })
  it.each([
    ['en', en, /\b(project|workspace|field|token|task)\b/i],
    ['it', italian, /\b(progetto|workspace|campo|token)\b/i],
    ['de', german, /\b(projekt|workspace|arbeitsbereich|feld|token|aufgaben?)\b/i],
  ])('%s has no OpenTodo word once inside', (_, messages, banned) => {
    expect(text(inside(messages))).not.toMatch(banned)
  })
})
