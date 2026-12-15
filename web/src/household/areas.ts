import { whose } from './chores'
import { follow } from './rooms'
import type { Area, Change, Day, Household } from './types'
import { joinWeekly, tookWeekly } from './weekly'
import { dayOf } from './days'

const nothing = (household: Household): Change => ({ household, undo: (h) => h })

const swap = (h: Household, area: Area): Household => ({
  ...h,
  areas: h.areas.map((a) => (a.id === area.id ? area : a)),
})

const without = ({ passing: _, ...area }: Area): Area => area

export function changeArea(h: Household, areaId: string, name: string, includes?: string): Change {
  const area = h.areas.find((a) => a.id === areaId)
  if (!area || !name.trim()) return nothing(h)
  const next = { ...area, name: name.trim(), includes: includes?.trim() || undefined }
  return {
    household: swap(h, next),
    undo: (now) => ({
      ...now,
      areas: now.areas.map((a) => (a.id === areaId ? { ...a, name: area.name, includes: area.includes } : a)),
    }),
  }
}

/** Removes an area; its chores go too, or stay without one. */
export function removeArea(h: Household, areaId: string, withChores: boolean): Change {
  if (!h.areas.some((a) => a.id === areaId)) return nothing(h)
  const chores = withChores
    ? h.chores.filter((c) => c.areaId !== areaId)
    : h.chores.map((c) => (c.areaId === areaId ? { ...c, areaId: undefined } : c))
  return { household: { ...h, chores, areas: h.areas.filter((a) => a.id !== areaId) }, undo: () => h }
}

/**
 * Makes a person one of an area's holders, or no longer one. The chores that go with the area follow. In a room in
 * turns, it is the turns they join or leave.
 */
export function hold(
  h: Household,
  areaId: string,
  personId: string,
  holds: boolean,
  today: Day = dayOf(new Date()),
): Change {
  const area = h.areas.find((a) => a.id === areaId)
  if (!area || (area.weekly ?? area.holderIds).includes(personId) === holds) return nothing(h)
  const left = !holds && area.passing?.from === personId ? without(area) : area
  const next: Area = area.weekly
    ? joinWeekly(left, personId, holds, today)
    : { ...left, holderIds: holds ? [...area.holderIds, personId] : area.holderIds.filter((p) => p !== personId) }
  const after = follow(swap(h, next), areaId, area.holderIds, () => next.holderIds)
  return { household: after.household, undo: (now) => swap(after.undo(now), area) }
}

/** Asks someone to take an area. Nothing moves until they accept. */
export function passArea(h: Household, areaId: string, from: string, to: string): Change {
  const area = h.areas.find((a) => a.id === areaId)
  if (!area || from === to || !area.holderIds.includes(from) || area.holderIds.includes(to)) return nothing(h)
  return {
    household: swap(h, { ...area, passing: { from, to } }),
    undo: (now) => takeBackArea(now, areaId, from).household,
  }
}

/** The person who asked changes their mind. */
export function takeBackArea(h: Household, areaId: string, from: string): Change {
  const area = h.areas.find((a) => a.id === areaId)
  if (area?.passing?.from !== from) return nothing(h)
  return { household: swap(h, without(area)), undo: (now) => swap(now, area) }
}

/** Accepting moves the area and its open chores; "not now" moves nothing. */
export function answerArea(
  h: Household,
  areaId: string,
  personId: string,
  accepts: boolean,
  today: Day = dayOf(new Date()),
): Change {
  const area = h.areas.find((a) => a.id === areaId)
  if (!area?.passing || area.passing.to !== personId) return nothing(h)
  if (!accepts) return { household: swap(h, without(area)), undo: (now) => swap(now, area) }

  const { from } = area.passing
  const handed: Area = { ...without(area), holderIds: area.holderIds.map((p) => (p === from ? personId : p)) }
  const held = area.weekly ? tookWeekly(handed, from, personId, today) : handed
  const chores = h.chores.map((c) => {
    if (c.areaId !== areaId || c.finished || c.turns) return c
    return {
      ...c,
      holderId: c.holderId === from ? personId : c.holderId,
      ...(c.standIn && whose(c) === from && { standIn: { personId } }),
    }
  })
  // Turns that went with the area go on with the new person in the old one's place.
  const turned = follow({ ...swap(h, held), chores }, areaId, area.holderIds.length > 1 ? area.holderIds : [''], (c) =>
    (c.turns ?? []).filter((p) => p !== personId).map((p) => (p === from ? personId : p)),
  )
  return {
    household: turned.household,
    undo: (after) => {
      const now = turned.undo(after)
      return {
        ...swap(now, area),
        chores: now.chores.map((c) => {
          const i = chores.indexOf(c)
          return i >= 0 ? h.chores[i] : c
        }),
      }
    },
  }
}
