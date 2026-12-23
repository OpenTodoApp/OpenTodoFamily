import { whose } from './chores'
import { suggestFrom } from './midday'
import { inSharedOrder } from './order'
import { homeOf, homeOn } from './stays'
import { isAway } from './turns'
import type { Chore, Day, Household } from './types'

const fortnight = 14 * 24 * 3_600_000

/** Gave the chore back today with "I can't today": the app did not choose. */
const giverOf = (c: Chore) => (c.standIn && c.standIn.personId === null && !c.standIn.away ? c.holderId : null)

/** Anyone's today, or taken today by someone who chose it. */
const sharedToday = (c: Chore, today: Day) =>
  !c.finished && c.day <= today && (whose(c) === null || (c.standIn?.personId && !c.standIn.away))

/**
 * Who each free chore of today is suggested to, by chore. Fixed for the day: the people are ranked by how many chores
 * they did in the fourteen days before today, fewest first, equal ones in the order of the kitchen tablet; the chores
 * that are shared today take them in turn, so one person does not get them all, and taking one does not move the others.
 * Only those with an account, who are not away, and never the one who gave the chore back. The count is never shown.
 */
export function askedToday(h: Household, today: Day, now: number): Map<string, string> {
  const out = new Map<string, string>()
  if (new Date(now).getHours() < suggestFrom) return out
  const start = new Date(`${today}T00:00:00`).getTime()
  // The server counts them, as it knows more than the last days; a home kept in the browser counts its own.
  const done = (id: string) =>
    h.load?.lately
      ? (h.load.lately[id] ?? 0)
      : h.completions.filter((c) => c.personId === id && c.at >= start - fortnight && c.at < start).length
  const people = inSharedOrder(h.people.filter((p) => p.account && !isAway(h, p.id, today)))
  const ranked = people.map((p, i) => ({ id: p.id, n: done(p.id), i })).sort((a, b) => a.n - b.n || a.i - b.i)
  if (!ranked.length) return out
  const isThere = (id: string, c: Chore) => {
    const home = homeOf(h, c)
    return !home || (homeOn(h.people.find((p) => p.id === id)?.stay, today) ?? home) === home
  }
  const shared = h.chores.filter((c) => sharedToday(c, today)).sort((a, b) => a.id.localeCompare(b.id))
  shared.forEach((c, slot) => {
    if (whose(c) !== null) return
    const giver = giverOf(c)
    for (let k = 0; k < ranked.length; k++) {
      const p = ranked[(slot + k) % ranked.length]
      if (p.id === giver || !isThere(p.id, c)) continue
      out.set(c.id, p.id)
      return
    }
  })
  return out
}

/** The chores suggested to one person today. */
export const askedOf = (h: Household, personId: string, today: Day, now: number) => {
  const all = askedToday(h, today, now)
  return h.chores.filter((c) => all.get(c.id) === personId)
}
