// What the app draws for Today on a phone (OpenSpec change native-today): the chores of the day, in words. The page
// stays the engine: it decides what is whose and when, and does what the person asks through its own actions.
import { whose } from '../household/chores'
import { inSharedOrder } from '../household/order'
import { pictureOf } from '../household/pictures'
import type { Chore, Day, Household, Person } from '../household/types'
import type { Messages } from '../i18n/en'
import type { Mood } from '../ui/Face'
import { faceOf } from './faceOf'
import type { TodaySurface } from './surface'

export function todayView({
  t,
  household,
  today,
  day,
  below,
  brief,
  said,
  me,
  mood,
  scene,
  title,
}: {
  t: Messages
  household: Household
  today: Day
  /** Who is using the app. */
  me?: Person
  mood?: (id: string) => Mood
  scene?: TodaySurface['scene']
  /** The day's name, as the page's title has it. */
  title?: string
  day: {
    mine: Chore[]
    anyones: Chore[]
    others: Chore[]
    later: Chore[]
    done: { title: string; personId?: string | null }[]
  }
  /** The small line under a chore, as the page's row has it. */
  below: (c: Chore) => string
  brief: (Omit<TodaySurface['day'][number], 'face'> & { who?: Person })[]
  said?: { text: string; undo?: () => void; n: number }
}): TodaySurface {
  const person = (id: string | null | undefined) => household.people.find((p) => p.id === id)
  const face = (p: Person) => faceOf(p, mood)
  const rows = (chores: Chore[], tick = true, withFace = false) =>
    chores.map((c) => {
      const owner = person(whose(c))
      const room = household.areas.find((a) => a.id === c.areaId)?.name
      const picture = pictureOf(c, room)
      return {
        id: c.id,
        name: c.title,
        below: below(c),
        picture: { key: picture ?? 'note', hue: owner?.hue ?? 'teal' },
        face: withFace && owner ? face(owner) : undefined,
        tick,
      }
    })
  const groups = [
    {
      name: me && day.mine.length ? t.yoursLeft(day.mine.length, me.name) : t.mine,
      take: false,
      mine: !!me,
      rows: rows(day.mine),
    },
    { name: t.anyones, take: true, rows: rows(day.anyones) },
    {
      name: t.others,
      take: false,
      people: true,
      rows: rows(
        inSharedOrder(household.people).flatMap((p) => day.others.filter((c) => whose(c) === p.id)),
        true,
        true,
      ),
    },
    { name: t.later, take: false, rows: rows(day.later, false, true) },
  ]
  return {
    title: title ?? t.today,
    lead: title ? t.dayMonth(today) : t.date(today),
    home: household.name,
    faces: household.people.map(face),
    me: me && face(me),
    scene,
    calm: me && !day.mine.length && day.done.some((c) => c.personId === me.id) ? t.partDone : undefined,
    day: brief.map(({ who, ...b }) => ({ ...b, face: who && face(who) })),
    groups,
    done: day.done.map((c) => {
      const p = person(c.personId)
      return { name: c.title, face: p && face(p) }
    }),
    notice: said && { text: said.text, undo: !!said.undo, n: said.n },
    words: { take: t.take, done: t.done, empty: t.empty, undo: t.undo, day: t.theDay },
  }
}
