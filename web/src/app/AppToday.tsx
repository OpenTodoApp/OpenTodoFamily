// Today as the app draws it on a phone (OpenSpec change native-today): the page sends the view and does what comes back.
import { useEffect, useRef } from 'react'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { useSaid } from '../ui/Toast'
import { useBelow, type useChoreRows } from './chores'
import { useSession } from './context'
import type { Intent } from './surface'
import { starWords } from './Stars'
import { todayView } from './todayView'
import { useDayline, useNow } from './useDayline'

export default function AppToday({
  shown,
  day,
  rows,
  onPage,
  onSheet,
}: {
  /** Off while the page's own Today or a chore's sheet is asked for. */
  shown: boolean
  day: {
    mine: Chore[]
    anyones: Chore[]
    others: Chore[]
    later: Chore[]
    done: { title: string; personId: string | null }[]
  }
  rows: ReturnType<typeof useChoreRows>
  onPage: () => void
  onSheet: () => void
}) {
  const t = useMessages()
  const { household, today, surface, store, personId } = useSession()
  const stars = household.stars && starWords(t.lang)
  const below = useBelow()
  const { next, meal } = useDayline(useNow())
  const said = useSaid()
  const view =
    shown &&
    todayView({
      t,
      household,
      today,
      day,
      below: (c) => below(c),
      brief: [
        next && { above: [next.from, next.who?.name], text: next.title },
        meal && { above: [meal.name, meal.cook?.name], text: meal.dish },
        // Tapped, the page's Today, where the row opens everyone's stars.
        stars && { above: [stars.yours], text: `${t.stars(household.stars!.week[personId] ?? 0)} ${stars.week}` },
      ].filter((b) => !!b),
      said,
    })
  const json = view ? JSON.stringify(view) : ''
  useEffect(() => {
    surface?.today?.(json ? JSON.parse(json) : null)
  }, [surface, json])
  useEffect(
    () => () => {
      surface?.today?.(null)
    },
    [surface],
  )
  const latest = useRef<(intent: Intent) => void>(() => {})
  useEffect(() => {
    latest.current = (intent) => {
      // A chore added a moment ago may have its server's id by now.
      const id = 'id' in intent && store.idNow(intent.id)
      const chore = household.chores.find((c) => c.id === id && !c.finished)
      if (intent.kind === 'tick' && chore) rows.tick(chore)
      else if (intent.kind === 'take' && chore) rows.take(chore)
      else if (intent.kind === 'chore' && chore) {
        onSheet()
        rows.open(chore)
      } else if (intent.kind === 'page') onPage()
      else if (intent.kind === 'undo') said?.undo?.()
    }
  })
  useEffect(() => surface?.listen((intent) => latest.current(intent)), [surface])
  return null
}
