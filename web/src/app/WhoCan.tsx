import { useState } from 'react'
import { askedOf } from '../household/suggest'
import type { Chore, Day } from '../household/types'
import { type Lang, useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Group, useChoreRows } from './chores'
import { useSession } from './context'
import { useChoreActions } from './ticking'

/** Its words, apart from the rest: before midday and on a shared screen they are not loaded. */
const words = (lang: Lang) =>
  ({
    it: { ask: 'Ci pensi tu?', notToday: 'Oggi no' },
    de: { ask: 'Übernimmst du das?', notToday: 'Heute nicht' },
    en: { ask: 'Can you take it?', notToday: 'Not today' },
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
 * "Who can?", with the chores suggested to this person first: each with "Can you take it?", and a way to take it or to
 * say not today. The others in it, and everyone else, see nothing of it.
 */
export default function WhoCan({
  chores,
  now,
  rows,
}: {
  /** Anyone's today, in their order. */
  chores: Chore[]
  now: number
  rows: Pick<ReturnType<typeof useChoreRows>, 'row' | 'taker'>
}) {
  const t = useMessages()
  const w = words(t.lang)
  const { household, personId, today } = useSession()
  const actions = useChoreActions()
  const [refused, refuse] = useNotToday(today)
  const asked = new Set(
    askedOf(household, personId, today, now)
      .map((c) => c.id)
      .filter((id) => !refused.includes(id)),
  )
  const first = chores.filter((c) => asked.has(c.id))
  return (
    <Group title={t.anyones}>
      {first.map((c) =>
        rows.row(
          c,
          undefined,
          true,
          true,
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pr-3 pb-3 pl-14">
            <p className="mr-auto">{w.ask}</p>
            <div className="flex gap-2">
              <Button aria-label={t.takeNamed(c.title)} onClick={() => actions.take(c)}>
                {t.take}
              </Button>
              <Button
                kind="quiet"
                aria-label={`${w.notToday}: ${c.title}`}
                onClick={() => refuse(c.id)}
                className="-mr-3"
              >
                {w.notToday}
              </Button>
            </div>
          </div>,
        ),
      )}
      {chores.filter((c) => !asked.has(c.id)).map((c) => rows.row(c, rows.taker(c)))}
    </Group>
  )
}
