import { useEffect, useState } from 'react'
import { weekOf } from '../household/weekly'
import { type Lang, useMessages } from '../i18n'
import { Card } from '../ui/layout'
import { useSession } from './context'

const key = 'family-week-said'
const thanksKey = 'family-thanks-seen'

/** Its words, apart: Today loads this only when a room in turns is this person's. */
const words = (lang: Lang) =>
  lang === 'de'
    ? {
        yours: (rooms: string) => `Diese Woche bist du dran: ${rooms}`,
        thanks: (p: string) => `${p} sagt danke`,
      }
    : lang === 'it'
      ? {
          yours: (rooms: string) => `Questa settimana tocca a te: ${rooms}`,
          thanks: (p: string) => `${p} ti dice grazie`,
        }
      : lang === 'ru'
        ? {
            yours: (rooms: string) => `На этой неделе твоё: ${rooms}`,
            thanks: (p: string) => `${p} говорит спасибо`,
          }
        : { yours: (rooms: string) => `This week it’s yours: ${rooms}`, thanks: (p: string) => `${p} says thank you` }

/** What was seen on this device, read once when Today opens. */
function useSeen<T>(name: string, empty: T): T {
  const [seen] = useState<T>(() => {
    try {
      return (JSON.parse(localStorage.getItem(name) ?? 'null') as T | null) ?? empty
    } catch {
      return empty
    }
  })
  return seen
}

const keep = (name: string, value: unknown) => {
  try {
    localStorage.setItem(name, JSON.stringify(value))
  } catch {
    /* said again next time */
  }
}

/**
 * Says once, on this device: which rooms in turns are this person's, on the first Today of the week; and who said thank
 * you to them.
 */
export default function ThisWeek() {
  const t = useMessages()
  const w = words(t.lang)
  const { household, personId, person, today } = useSession()
  const week = weekOf(today)
  const said = useSeen<{ week?: number; ids: string[] }>(key, { ids: [] })
  const saidIds = said.week === week ? said.ids : []
  const seenThanks = useSeen<string[]>(thanksKey, [])
  const rooms = household.areas.filter((a) => a.weekly && a.holderIds[0] === personId && !saidIds.includes(a.id))
  const thanks = (household.thanks ?? []).filter((x) => (x.to ?? personId) === personId && !seenThanks.includes(x.id))
  const roomIds = rooms.map((a) => a.id).join()
  const thanksIds = thanks.map((x) => x.id).join()
  useEffect(() => {
    if (roomIds) keep(key, { week, ids: [...(said.week === week ? said.ids : []), ...roomIds.split(',')] })
    // Those older than a server keeps them need not be remembered either.
    if (thanksIds) keep(thanksKey, [...seenThanks.slice(-50), ...thanksIds.split(',')])
  }, [roomIds, thanksIds, said, seenThanks, week])
  if (!rooms.length && !thanks.length) return null
  const from = [...new Set(thanks.flatMap((x) => person(x.from)?.name ?? []))]
  return (
    <Card role="status" className="flex flex-col gap-1">
      {rooms.length > 0 && <p>{w.yours(new Intl.ListFormat(t.lang).format(rooms.map((a) => a.name)))}</p>}
      {from.map((name) => (
        <p key={name}>{w.thanks(name)}</p>
      ))}
    </Card>
  )
}
