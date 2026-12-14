import { colours, type Colour } from '../household/home'

const key = 'family-colour'
/** Hue, and how strong it is. Everything else follows in index.css. Green is OpenTodo's own, and written there. */
export const tones: Record<Exclude<Colour, 'green'>, [hue: number, strength: number]> = {
  lagoon: [200, 1],
  sky: [245, 1],
  indigo: [275, 1.1],
  lavender: [305, 1],
  rose: [355, 1.1],
  brick: [25, 1.1],
  clay: [50, 0.95],
  honey: [85, 0.9],
  graphite: [265, 0.12],
}
const pages = { light: [0.955, 0.012], dark: [0.165, 0.012] } as const

export function showColour(colour: string | undefined) {
  const root = document.documentElement
  const [hue, strength] = tones[colour as keyof typeof tones] ?? []
  root.toggleAttribute('data-tone', hue !== undefined)
  if (hue === undefined) {
    root.style.removeProperty('--hue')
    root.style.removeProperty('--strength')
  } else {
    root.style.setProperty('--hue', String(hue))
    root.style.setProperty('--strength', String(strength))
  }
  // The frame of the browser has the colour of the page.
  for (const frame of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    frame.dataset.plain ??= frame.content
    const [light, chroma] = pages[(frame.dataset.own ?? frame.media).includes('dark') ? 'dark' : 'light']
    frame.content = hue === undefined ? frame.dataset.plain : `oklch(${light} ${chroma * strength!} ${hue})`
  }
  try {
    if (hue === undefined) localStorage.removeItem(key)
    else localStorage.setItem(key, colour!)
  } catch {
    /* it comes with the household */
  }
}

/** The colour of the last visit, so that the app does not open green and then change. */
export function readColour(): Colour | undefined {
  try {
    return colours.find((c) => c === localStorage.getItem(key))
  } catch {
    return undefined
  }
}
