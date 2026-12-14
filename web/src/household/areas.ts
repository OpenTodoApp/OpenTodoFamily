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

/** Removes an area; its chores stay. */
export function removeArea(h: Household, areaId: string): Change {
  if (!h.areas.some((a) => a.id === areaId)) return nothing(h)
  const chores = h.chores.map((c) => (c.areaId === areaId ? { ...c, areaId: undefined } : c))
  return { household: { ...h, chores, areas: h.areas.filter((a) => a.id !== areaId) }, undo: () => h }
}

/** Makes a person one of an area's holders, or no longer one. */
export function hold(h: Household, areaId: string, personId: string, holds: boolean): Change {
  const area = h.areas.find((a) => a.id === areaId)
  if (!area || area.holderIds.includes(personId) === holds) return nothing(h)
  const next: Area = {
    ...(!holds && area.passing?.from === personId ? without(area) : area),
    holderIds: holds ? [...area.holderIds, personId] : area.holderIds.filter((p) => p !== personId),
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
    if (c.areaId !== areaId || c.finished || c.turns) return c // turns go on as they are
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
