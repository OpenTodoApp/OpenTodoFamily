import type { Lang } from '../i18n'
import { call, Refused } from './api'

/** The hour of the daily one; -1 is never. */
export type Hour = -1 | 8 | 13 | 18
export const hours: Hour[] = [8, 13, 18, -1]

export interface Notifications {
  /** What the browser needs to let this server write to it. */
  key: string
  on: boolean
  hour?: number
}

type Can = 'yes' | 'blocked' | 'homeScreen' | 'no'

/** Whether this browser can be told anything. An iPhone can only when the app was opened from its Home Screen. */
export function can(device: string): Can {
  if ('PushManager' in window && 'Notification' in window && navigator.serviceWorker?.controller)
    return Notification.permission === 'denied' ? 'blocked' : 'yes'
  const standalone = matchMedia('(display-mode: standalone)').matches
  return isSecureContext && !standalone && (device === 'iPhone' || device === 'iPad') ? 'homeScreen' : 'no'
}

const registration = () => navigator.serviceWorker?.getRegistration()
const subscription = async () => (await registration())?.pushManager?.getSubscription()

/** What is set for this device. The browser and the server both have to know of it. */
export async function readNotifications(): Promise<Notifications> {
  const set = await call<Notifications>('GET', '/notifications')
  return set.on && !(await subscription()) ? { ...set, on: false } : set
}

const bytes = (key: string) =>
  Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))

async function send(to: PushSubscription, lang: Lang, hour: number) {
  const { endpoint, keys } = to.toJSON()
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  await call('PUT', '/notifications', { endpoint, p256dh: keys?.p256dh, auth: keys?.auth, lang, zone, hour })
}

/** Asks the person and the browser, and then the server, which sends a first one. Call it from a tap. */
export async function turnOn(key: string, lang: Lang, hour: Hour) {
  if ((await Notification.requestPermission()) !== 'granted') throw new Refused('push_blocked')
  const manager = (await registration())!.pushManager
  await (await manager.getSubscription())?.unsubscribe() // it may be for another key, or for someone who was here before
  const made = await manager
    .subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) })
    .catch(() => Promise.reject(new Refused('push_failed')))
  try {
    await send(made, lang, hour)
  } catch (e) {
    await made.unsubscribe().catch(() => {})
    throw e
  }
}

/** Changes the hour or the language of one that is on. */
export async function change(lang: Lang, hour: number) {
  const made = await subscription()
  if (made) await send(made, lang, hour)
}

export async function turnOff() {
  await call('DELETE', '/notifications')
  await forget()
}

/** On this side only, when the server no longer knows the device anyway. */
export const forget = async () => void (await (await subscription())?.unsubscribe().catch(() => {}))

/** Whoever opens the app has seen what it was about. */
export async function clearShown() {
  if (document.visibilityState !== 'visible') return
  for (const n of (await (await registration())?.getNotifications?.()) ?? []) n.close()
}
