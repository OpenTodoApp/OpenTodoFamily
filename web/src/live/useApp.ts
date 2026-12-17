import { useEffect } from 'react'
import { dayOf } from '../household/days'
import type { Messages } from '../i18n/en'
import type { Me } from './api'
import { deliver, readNotifications, scheduleDaily, type Notifications } from './notifications'
import { choreDays, has, inBackground, shell } from './shell'
import type { RemoteStore } from './store'

export const notificationsChanged = 'family-notifications'

const nothing = { hour: -1, title: '', open: '', days: [], inbox: false }

/**
 * Inside the app: says when the page has drawn, keeps the daily notification in step with the chores, shows what waits
 * in the inbox, and ends a hidden run once that is done (OpenSpec change app-shells).
 */
export function useApp(drawn: boolean, store: RemoteStore | undefined, me: Me | undefined, t: Messages) {
  useEffect(() => {
    if (drawn && !inBackground()) shell()?.painted()
  }, [drawn])

  const person = me && !me.shared && !me.helper ? me.id : undefined
  useEffect(() => {
    if (!drawn || !inBackground() || (store && person)) return
    shell()!.backgroundDone() // signed out, or the home's tablet: there is nothing to read
  }, [drawn, store, person])

  useEffect(() => {
    if (!store || !person || !has('notify')) return
    let set: Notifications | undefined
    let over = false
    const plan = () => {
      if (!set || over) return
      if (!set.on) return scheduleDaily(nothing)
      const hour = set.hour ?? -1
      const days = hour < 0 ? [] : choreDays(store.get(), person, dayOf(new Date()))
      scheduleDaily({ hour, title: t.dailyNotice, open: '/#/today', days, inbox: true })
    }
    const read = async () => {
      if (inBackground()) await store.refresh().catch(() => {})
      set = await readNotifications()
      plan()
      if (set.on) await deliver()
    }
    const run = () => read().catch(() => {}) // without a network it waits for the next time
    void run().finally(() => inBackground() && shell()!.backgroundDone())
    const stop = store.subscribe(plan)
    const again = () => void run()
    addEventListener(notificationsChanged, again)
    document.addEventListener('visibilitychange', again)
    return () => {
      over = true
      stop()
      removeEventListener(notificationsChanged, again)
      document.removeEventListener('visibilitychange', again)
    }
  }, [store, person, t])
}
