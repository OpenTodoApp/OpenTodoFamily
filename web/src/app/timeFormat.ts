import { useMemo, useSyncExternalStore } from 'react'
import { useMessages, type Lang } from '../i18n'

export type TimeFormat = '24h' | '12h'
const key = 'family-time-format'

function read(): TimeFormat {
  try {
    if (localStorage.getItem(key) === '12h') return '12h'
  } catch {
    /* use the default when storage is unavailable */
  }
  return '24h'
}

let current = read()
const listeners = new Set<() => void>()
const subscribe = (changed: () => void) => {
  listeners.add(changed)
  return () => void listeners.delete(changed)
}

export function chooseTimeFormat(format: TimeFormat) {
  if (current === format) return
  current = format
  try {
    localStorage.setItem(key, format)
  } catch {
    /* the choice still holds until the app is closed */
  }
  listeners.forEach((changed) => changed())
}

export const useTimeFormat = () => useSyncExternalStore(subscribe, () => current)

export function clockFormatter(lang: Lang, format: TimeFormat, timeZone?: 'UTC') {
  return new Intl.DateTimeFormat(lang === 'en' && format === '24h' ? 'en-GB' : lang, {
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: format === '12h' ? 'h12' : 'h23',
    timeZone,
  })
}

/** An already local wall time as a label. UTC keeps daylight saving out of this conversion. */
export function useTimeLabel() {
  const format = useTimeFormat()
  const { lang } = useMessages()
  const clock = useMemo(() => (format === '12h' ? clockFormatter(lang, format, 'UTC') : undefined), [format, lang])
  return (time: string) => {
    if (!clock) return time
    const match = /^(\d|[01]\d|2[0-3]):([0-5]\d)$/.exec(time)
    return match ? clock.format(Date.UTC(2000, 0, 1, Number(match[1]), Number(match[2]))) : time
  }
}
