import type { Change, Household, Hue, Person } from './types'

export interface PersonInput {
  name: string
  icon: string
  hue: Hue
}

const nothing = (household: Household): Change => ({ household, undo: (h) => h })
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Names tell people apart in OpenTodo, where several are written with commas between them. */
export const nameProblem = (others: { id: string; name: string }[], name: string, id?: string) =>
  /[,→]/.test(name) || name.trim() === '?'
    ? 'name'
    : others.some((p) => p.id !== id && same(p.name, name))
      ? 'name_taken'
      : undefined

/** Adds someone without an OpenTodo account. */
export function addPerson(h: Household, id: string, input: PersonInput): Change {
  const name = input.name.trim()
  if (!name || nameProblem(h.people, name)) return nothing(h)
  return {
    household: { ...h, people: [...h.people, { id, name, icon: input.icon, hue: input.hue, account: false }] },
    undo: (now) => ({ ...now, people: now.people.filter((p) => p.id !== id) }),
  }
}

export function changePerson(h: Household, id: string, input: PersonInput): Change {
  const before = h.people.find((p) => p.id === id)
  const name = before?.account ? before.name : input.name.trim()
  if (!before || !name || nameProblem(h.people, name, id)) return nothing(h)
  const put = (x: Household, person: Person) => ({ ...x, people: x.people.map((p) => (p.id === id ? person : p)) })
  return { household: put(h, { ...before, name, icon: input.icon, hue: input.hue }), undo: (now) => put(now, before) }
}

/** Removes someone without an account; what was theirs is anyone's. */
export function removePerson(h: Household, id: string): Change {
  const person = h.people.find((p) => p.id === id)
  if (!person || person.account) return nothing(h)
  const household: Household = {
    ...h,
    people: h.people.filter((p) => p !== person),
    chores: h.chores.map((c) => ({
      ...c,
      holderId: c.holderId === id ? null : c.holderId,
      standIn: c.standIn?.personId === id ? { personId: null } : c.standIn,
    })),
    areas: h.areas.map((a) => ({
      ...a,
      holderIds: a.holderIds.filter((p) => p !== id),
      passing: a.passing && [a.passing.from, a.passing.to].includes(id) ? undefined : a.passing,
    })),
    completions: h.completions.map((c) => (c.personId === id ? { ...c, personId: null } : c)),
  }
  return { household, undo: () => h }
}
