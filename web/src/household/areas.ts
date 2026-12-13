import { whose } from './chores'
import type { Area, Change, Household } from './types'

const nothing = (household: Household): Change => ({ household, undo: (h) => h })

const swap = (h: Household, area: Area): Household => ({
  ...h,
  areas: h.areas.map((a) => (a.id === area.id ? area : a)),
})

const without = ({ passing: _, ...area }: Area): Area => area

export function addArea(h: Household, id: string, name: string, includes?: string): Change {
  if (!name.trim()) return nothing(h)
  const area: Area = { id, name: name.trim(), includes: includes?.trim() || undefined, holderIds: [] }
  return {
    household: { ...h, areas: [...h.areas, area] },
    undo: (now) => ({ ...now, areas: now.areas.filter((a) => a.id !== id) }),
  }
}

/** Holds an area, or lets go of it when the person already does. */
export function toggleHolding(h: Household, areaId: string, personId: string): Change {
  const area = h.areas.find((a) => a.id === areaId)
  if (!area) return nothing(h)
  const holds = area.holderIds.includes(personId)
  const next: Area = {
    ...(holds && area.passing?.from === personId ? without(area) : area),
    holderIds: holds ? area.holderIds.filter((p) => p !== personId) : [...area.holderIds, personId],
  }
  return { household: swap(h, next), undo: (now) => swap(now, area) }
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
export function answerArea(h: Household, areaId: string, personId: string, accepts: boolean): Change {
  const area = h.areas.find((a) => a.id === areaId)
  if (!area?.passing || area.passing.to !== personId) return nothing(h)
  if (!accepts) return { household: swap(h, without(area)), undo: (now) => swap(now, area) }

  const { from } = area.passing
  const held: Area = { ...without(area), holderIds: area.holderIds.map((p) => (p === from ? personId : p)) }
  const chores = h.chores.map((c) => {
    if (c.areaId !== areaId || c.finished) return c
    return {
      ...c,
      holderId: c.holderId === from ? personId : c.holderId,
      ...(c.standIn && whose(c) === from && { standIn: { personId } }),
    }
  })
  return {
    household: { ...swap(h, held), chores },
    undo: (now) => ({
      ...swap(now, area),
      chores: now.chores.map((c) => {
        const i = chores.indexOf(c)
        return i >= 0 ? h.chores[i] : c
      }),
    }),
  }
}
