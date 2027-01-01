// Today as the app draws it on a phone (OpenSpec change native-today): the page sends the view and does what comes back.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { useSaid } from '../ui/Toast'
import { useBelow, type useChoreRows } from './chores'
import { useSession } from './context'
import type { Intent } from './surface'
import { saysYes } from '../household/stars'
import { countStars } from './ticking'
import { starWords } from './starWords'
import { todayView } from './todayView'
import { useDayline, useNow } from './useDayline'
import { isEvening, litWindows } from './LitHouse'
import { useMood } from './mood'

const capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)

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
  const { household, today, surface, store, personId, person, shared, helper } = useSession()
  const stars = household.stars && starWords(t.lang)
  const toSay =
    stars && saysYes(household, personId, shared || !!helper)
      ? (household.stars!.waiting?.length ?? 0) +
        (household.rewards?.asked.filter((w) => w.personId !== personId).length ?? 0)
      : 0
  const below = useBelow()
  const now = useNow()
  const { next, meal } = useDayline(now)
  const said = useSaid()
  const mood = useMood()
  const { picture, plain } = useSyncExternalStore(store.subscribe, store.get)
  const view =
    shown &&
    todayView({
      t,
      household,
      today,
      day,
      below: (c) => below(c),
      me: person(personId),
      mood,
      // The house of the page's Today; a home with a picture of its own has none, as a plain one.
      scene: picture || plain ? undefined : { lit: litWindows(household, personId, today), evening: isEvening(now) },
      title: capital(new Intl.DateTimeFormat(t.lang, { weekday: 'long', timeZone: 'UTC' }).format(new Date(today))),
      brief: [
        next && { above: [next.from, next.who?.name], text: next.title, who: next.who },
        meal && { above: [meal.name, meal.cook?.name], text: meal.dish, who: meal.cook },
        // Tapped, the page's Today, where the row opens everyone's stars.
        stars && {
          above: [household.stars!.name ?? stars.yours],
          text: `${countStars(t, household, household.stars!.week[personId] ?? 0)} ${stars.week}`,
        },
        // Tapped, the page's Today again, where one says yes.
        stars && toSay > 0 && { above: [stars.reallyDone], text: stars.waiting(toSay) },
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
