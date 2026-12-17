// What the app draws for Today on a phone (OpenSpec change native-today): the chores of the day, in words. The page
// stays the engine: it decides what is whose and when, and does what the person asks through its own actions.
import { whose } from '../household/chores'
import { pictureOf } from '../household/pictures'
import type { Chore, Day, Household, Person } from '../household/types'
import type { Messages } from '../i18n/en'
import type { FaceSurface, TodaySurface } from './surface'

export const faceOf = (p: Person): FaceSurface => ({ name: p.name, letter: [...p.name][0] ?? '', hue: p.hue })

export function todayView({
  t,
  household,
  today,
  day,
  below,
  brief,
  said,
}: {
  t: Messages
  household: Household
  today: Day
  day: {
    mine: Chore[]
    anyones: Chore[]
    others: Chore[]
    later: Chore[]
    done: { title: string; personId?: string | null }[]
  }
  /** The small line under a chore, as the page's row has it. */
  below: (c: Chore) => string
  brief: { above: string; text: string }[]
  said?: { text: string; undo?: () => void; n: number }
}): TodaySurface {
  const person = (id: string | null | undefined) => household.people.find((p) => p.id === id)
  const rows = (chores: Chore[], tick = true, face = false) =>
    chores.map((c) => {
      const owner = person(whose(c))
      const room = household.areas.find((a) => a.id === c.areaId)?.name
      const picture = pictureOf(c, room)
      return {
        id: c.id,
        name: c.title,
        below: below(c) || undefined,
        picture: picture && { key: picture, hue: owner?.hue ?? 'teal' },
        face: face && owner ? faceOf(owner) : undefined,
        tick,
      }
    })
  const groups = [
    { name: t.mine, take: false, rows: rows(day.mine) },
    { name: t.anyones, take: true, rows: rows(day.anyones) },
    { name: t.others, take: false, rows: rows(day.others, true, true) },
    { name: t.later, take: false, rows: rows(day.later, false, true) },
  ].filter((g) => g.rows.length > 0)
  const by = (id: string | null | undefined) => {
    const p = person(id)
    return p && faceOf(p)
  }
  return {
    title: t.today,
    lead: t.date(today),
    home: household.name,
    faces: household.people.slice(0, 6).map(faceOf),
    day: brief,
    groups,
    done: day.done.map((c) => ({ name: c.title, face: by(c.personId) })),
    notice: said && { text: said.text, undo: !!said.undo, n: said.n },
    words: { take: t.take, done: t.done, empty: t.empty, undo: t.undo, day: t.theDay },
  }
}
