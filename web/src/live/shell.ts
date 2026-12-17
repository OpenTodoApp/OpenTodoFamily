// The app on a phone or tablet, when this page runs inside it (OpenSpec change app-shells). Without it, everything here
// does nothing and the web app behaves as in a browser.
import { whose } from '../household/chores'
import { addDays } from '../household/days'
import type { Day, Household } from '../household/types'

export type Capability = 'screen' | 'notify' | 'background' | 'server'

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
