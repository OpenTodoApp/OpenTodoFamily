import { useState } from 'react'
import { askedOf } from '../household/suggest'
import type { Chore, Day } from '../household/types'
import { type Lang, useMessages } from '../i18n'
import type { useChoreRows } from './chores'
import { useSession } from './context'
import { UpForGrabs } from './TodayParts'

/** Its words, apart from the rest: before midday and on a shared screen they are not loaded. */
const words = (lang: Lang) =>
  ({
    it: { ask: 'Ci pensi tu?', notToday: 'Oggi no' },
    de: { ask: 'Übernimmst du das?', notToday: 'Heute nicht' },
    en: { ask: 'Can you take it?', notToday: 'Not today' },
    ru: { ask: 'Возьмёшь?', notToday: 'Сегодня нет' },
  })[lang]

const key = 'family-not-today'

/** The chores this device said "Not today" to, today. Kept here only: nobody else learns it. */
function useNotToday(today: Day): [string[], (id: string) => void] {
  const [ids, setIds] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as { day: Day; ids: string[] } | null
      return saved?.day === today ? saved.ids : []
    } catch {
      return []
    }
  })
  const add = (id: string) => {
    const next = [...ids, id]
    setIds(next)
    try {
      localStorage.setItem(key, JSON.stringify({ day: today, ids: next }))
    } catch {
      /* until the page is closed */
    }
  }
  return [ids, add]
}

/**
 * "Up for grabs", with the chores suggested to this person first: each with "Can you take it?", and a way to take it
 * or to say not today. The others in it, and everyone else, see nothing of it.
 */
export default function WhoCan({
  chores,
  now,
  rows,
}: {
  /** Anyone's today, in their order. */
  chores: Chore[]
  now: number
  rows: ReturnType<typeof useChoreRows>
}) {
  const t = useMessages()
  const w = words(t.lang)
  const { household, personId, today } = useSession()
  const [refused, refuse] = useNotToday(today)
  const ids = new Set(
    askedOf(household, personId, today, now)
      .map((c) => c.id)
      .filter((id) => !refused.includes(id)),
  )
  return <UpForGrabs chores={chores} rows={rows} asking={{ ids, ask: w.ask, notToday: w.notToday, refuse }} />
}
