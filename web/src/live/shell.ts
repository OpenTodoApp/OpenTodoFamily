// The app on a phone or tablet, when this page runs inside it (OpenSpec change app-shells). Without it, everything here
// does nothing and the web app behaves as in a browser.
import { whose } from '../household/chores'
import { addDays } from '../household/days'
import { hues, type Day, type Household } from '../household/types'
import type { Intent, Surface } from '../app/surface'

export type Capability = 'screen' | 'notify' | 'background' | 'server' | 'bar' | 'shopping' | 'today'

/** What the app puts on `window.familyShell`, bridge version 1. A method is called only when its capability is listed. */
export interface Shell {
  bridge: 1
  platform: 'android' | 'ios'
  /** The app's version. */
  app: string
  capabilities: Capability[]
  /** The page has drawn its first screen: the app stops showing its launch screen. */
  painted(): void
  /** `screen`: keeps the screen on while true, as a screen wake lock does. */
  keepScreenOn(on: boolean): void
  /** `notify`: asks the person once; answers what the system allows. */
  allowNotifications(): Promise<'granted' | 'denied'>
  /** `notify`: a JSON `Daily`, which replaces what the app had scheduled. */
  scheduleDaily(json: string): void
  /** `notify`: a JSON list of `Notice`, shown now. */
  notify(json: string): void
  /** `notify`: takes back what the app has shown. */
  clearNotifications(): void
  /** `background`: a hidden run has done its work. */
  backgroundDone(): void
  /** `server`: back to the app's first screen, to choose another home. */
  changeServer(): void
  /** `bar`: a JSON `Bar`, none in `places` for no bar; the app draws its own bar of them and opens one by setting `location.hash` to `#/<id>`. */
  places(json: string): void
  /**
   * `shopping`: a JSON `ShoppingSurface` that the app shows over the page, or `''` for the page again. What the person
   * does there comes back as a `family-intent` event on `window`, with an `Intent` as its detail.
   */
  shopping(json: string): void
  /** `today`: a JSON `TodaySurface`, as `shopping`. */
  today(json: string): void
}

/** The places of the bar, in their order and the person's language; `current` is none on the settings. */
export interface Places {
  places: { id: string; label: string }[]
  current: string | null
  /** The + beside the bar, by its name; none where there is no + (on Today only). */
  add?: string
}

/** What the app is told: the places, and the page's colours as `#rrggbb`, so that its bar looks like the page. */
export interface Bar extends Places {
  colours: {
    bar: string
    well: string
    ink: string
    soft: string
    line: string
    page: string
    brand: string
    link: string
    /** The pale brand: behind the open place and quiet buttons. */
    tint: string
    /** What is at the top of the page now, where it is a sky: the app draws it on, behind the clock. */
    sky?: string
  }
  /** Each of the page's hues: the ground and the ink on it, for faces and pictures, then its full colour and the ink on
   * that, for drawings and tiles (OpenSpec change native-lived-in). */
  hues: Record<string, readonly [string, string, string, string]>
  /** The page is dark: the system's bars take light icons. */
  dark: boolean
}

/** What the server says to a device; its words name nobody. */
export interface Notice {
  kind: string
  title: string
  open: string
}

/** The daily one, on each of `days` at `hour` there, unless it has passed; `inbox`: read the inbox in the background. */
export interface Daily {
  hour: number
  title: string
  open: string
  days: Day[]
  inbox: boolean
}

declare global {
  interface Window {
    familyShell?: Shell
  }
}

export const shell = (): Shell | undefined => (window.familyShell?.bridge === 1 ? window.familyShell : undefined)
export const has = (what: Capability) => !!shell()?.capabilities?.includes(what)

/** The app runs the page hidden, to read the inbox: nothing is shown and nobody is asked anything. */
export const inBackground = () => has('background') && new URLSearchParams(location.search).has('shell-run')

/** The app's own id for this device's inbox, made once and kept. */
export function inboxId(storage: Storage = localStorage) {
  const key = 'family-inbox'
  let id = storage.getItem(key)
  if (!id) {
    const bytes = crypto.getRandomValues(new Uint8Array(18))
    id = btoa(String.fromCharCode(...bytes))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
    storage.setItem(key, id)
  }
  return `inbox:${id}`
}

/** The days, today and tomorrow, on which a person has a chore open: the server's rule for the daily one. */
export function choreDays(h: Household, personId: string, today: Day): Day[] {
  const open = h.chores.filter((c) => !c.finished && whose(c) === personId)
  return [today, addDays(today, 1)].filter((day) => open.some((c) => c.day <= day))
}

/**
 * Web views have no screen wake lock, so the app lends one: the screen stays on while at least one lock is held, and
 * the page's own rules (which screens, which hours) stay the same.
 */
export function lendWakeLock(app = shell()) {
  if (!app?.capabilities.includes('screen') || 'wakeLock' in navigator) return
  let held = 0
  const wakeLock = {
    request: async () => {
      if (++held === 1) app.keepScreenOn(true)
      const lock = new EventTarget() as WakeLockSentinel & { released: boolean }
      Object.assign(lock, {
        type: 'screen',
        released: false,
        onrelease: null,
        release: async () => {
          if (lock.released) return
          lock.released = true
          if (--held === 0) app.keepScreenOn(false)
          lock.dispatchEvent(new Event('release'))
        },
      })
      return lock
    },
  }
  Object.defineProperty(navigator, 'wakeLock', { value: wakeLock, configurable: true })
}

/** The page's colour of a variable, whatever look and colour the home has chosen. */
function read(name: string, probe: HTMLElement, paint: CanvasRenderingContext2D) {
  probe.style.color = `var(${name})`
  paint.fillStyle = '#000'
  paint.fillStyle = getComputedStyle(probe).color
  paint.fillRect(0, 0, 1, 1)
  const [r, g, b] = paint.getImageData(0, 0, 1, 1).data
  return {
    hex: `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`,
    light: (r * 299 + g * 587 + b * 114) / 1000,
  }
}

/** The sky behind the title, until it is scrolled away. */
const skyAtTop = () => (scrollY < 48 ? document.querySelector('.scene[aria-hidden]') : null)
let skyTold = false

function colours(): Pick<Bar, 'colours' | 'hues' | 'dark'> {
  const paint = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', {
    willReadFrequently: true,
  })
  const probe = document.createElement('span')
  const outside = skyAtTop() ?? document.body // the sky's colour is only there
  outside.append(probe)
  try {
    const of = (name: string) => (paint ? read(name, probe, paint) : { hex: '', light: 255 })
    // The bar's name of each colour, and the page's variable.
    const names = {
      bar: 'card',
      well: 'well',
      ink: 'ink',
      soft: 'soft',
      line: 'line',
      page: 'page',
      brand: 'act',
      link: 'link',
      tint: 'tint',
    }
    const colours = Object.fromEntries(
      Object.entries(names).map(([name, variable]) => [name, of(`--${variable}`).hex]),
    ) as Bar['colours']
    skyTold = outside !== document.body
    if (skyTold) colours.sky = of('--sky').hex
    const pairs = hues.map(
      (hue) =>
        [
          hue,
          [of(`--${hue}`).hex, of(`--on-${hue}`).hex, of(`--${hue}-full`).hex, of(`--on-${hue}-full`).hex],
        ] as const,
    )
    return { colours, hues: Object.fromEntries(pairs), dark: of('--card').light < 128 }
  } finally {
    probe.remove()
  }
}

let told: Places | null | undefined
const tell = () => {
  if (told !== undefined)
    shell()?.places(JSON.stringify({ ...(told ?? { places: [], current: null }), ...colours() } satisfies Bar))
}
/** `null`: no bar, as on the sign-in screen. */
const tellPlaces = (places: Places | null) => {
  if (told === undefined) {
    // The look or the colour changes the page's colours: the bar follows.
    new MutationObserver(tell).observe(document.documentElement, { attributeFilter: ['style', 'data-look'] })
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tell)
    addEventListener('scroll', () => !!skyAtTop() !== skyTold && tell(), { passive: true })
  }
  told = places
  tell()
}

/** What the page gives the app that draws the bar: nothing in a browser or on a tablet, which keep the page's own. */
export const barOfApp = () => (has('bar') ? tellPlaces : undefined)

/** What the app may say the person did; anything else is dropped. */
export function intentOf(detail: unknown): Intent | undefined {
  if (!detail || typeof detail !== 'object') return
  const d = detail as Record<string, unknown>
  const text = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length <= 2000
  if (d.kind === 'tick' && text(d.id) && typeof d.on === 'boolean')
    return { kind: 'tick', id: d.id as string, on: d.on }
  if (d.kind === 'add' && text(d.line)) return { kind: 'add', line: d.line as string }
  if (d.kind === 'open' && text(d.list)) return { kind: 'open', list: d.list as string }
  if ((d.kind === 'take' || d.kind === 'chore' || d.kind === 'claim') && text(d.id))
    return { kind: d.kind, id: d.id as string }
  if (d.kind === 'undo' || d.kind === 'page' || d.kind === 'newChore') return { kind: d.kind }
}

const surface: Surface = {
  shopping(view) {
    shell()?.shopping(view ? JSON.stringify(view) : '')
  },
  listen(on) {
    const hear = (e: Event) => {
      const intent = intentOf((e as CustomEvent).detail)
      if (intent) on(intent)
    }
    addEventListener('family-intent', hear)
    return () => removeEventListener('family-intent', hear)
  },
}

/** Shopping, and Today where it can, drawn by the app: on a phone, in the app. */
export const surfaceOfApp = (): Surface | undefined =>
  has('shopping')
    ? {
        ...surface,
        today: has('today') ? (view) => shell()?.today(view ? JSON.stringify(view) : '') : undefined,
      }
    : undefined
