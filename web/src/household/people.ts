import type { Change, Household, Hue, Person } from './types'

export interface PersonInput {
  name: string
  icon: string
  hue: Hue
  /** Missing when it stays as it is, empty for none. */
  photo?: string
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
    household: {
      ...h,
      people: [...h.people, { id, name, icon: input.icon, hue: input.hue, photo: input.photo, account: false }],
    },
    undo: (now) => ({ ...now, people: now.people.filter((p) => p.id !== id) }),
  }
}

/** Birthdays, with a person's new name. */
const datesOf = (h: Household, id: string, name: string) =>
  h.dates.map((d) => (d.personId === id && d.name !== name ? { ...d, name } : d))

export function changePerson(h: Household, id: string, input: PersonInput): Change {
  const before = h.people.find((p) => p.id === id)
  const name = before?.account ? before.name : input.name.trim()
  if (!before || !name || nameProblem(h.people, name, id)) return nothing(h)
  const put = (x: Household, person: Person) => ({
    ...x,
    people: x.people.map((p) => (p.id === id ? person : p)),
    dates: datesOf(x, id, person.name),
  })
  return {
    household: put(h, { ...before, name, icon: input.icon, hue: input.hue, photo: input.photo ?? before.photo }),
    undo: (now) => put(now, before),
  }
}

/** Brings people with an account in. `as` is someone here without one, who gets the account and keeps the rest. */
export function admit(h: Household, ids: string[], as: string): Change {
  const coming = h.outside.filter((p) => ids.includes(p.id))
  const before = h.people.find((p) => p.id === as)
  if (!coming.length || coming.some((p) => nameProblem(h.people, p.name, as))) return nothing(h)
  if (as && (!before || before.account || coming.length > 1)) return nothing(h)
  const people = before
    ? h.people.map((p) => (p === before ? { ...p, name: coming[0].name, account: true } : p))
    : [...h.people, ...coming.map(({ ready: _, ...p }) => p)]
  const dates = datesOf(h, as, coming[0].name)
  return { household: { ...h, people, dates, outside: h.outside.filter((p) => !ids.includes(p.id)) }, undo: () => h }
}

/** Takes someone out of the home; what was theirs is anyone's. Whoever has an account can be added again. */
export function removePerson(h: Household, id: string): Change {
  const person = h.people.find((p) => p.id === id)
  if (!person || id === h.ownerId) return nothing(h)
  const household: Household = {
    ...h,
    people: h.people.filter((p) => p !== person),
    outside: person.account ? [...h.outside, { ...person, ready: true }] : h.outside,
    chores: h.chores.map((c) => ({
      ...c,
      holderId: c.holderId === id ? null : c.holderId,
      standIn: c.standIn?.personId === id ? { personId: null } : c.standIn,
      turns: c.turns && c.turns.length > 2 ? c.turns.filter((p) => p !== id) : undefined,
    })),
    areas: h.areas.map((a) => ({
      ...a,
      holderIds: a.holderIds.filter((p) => p !== id),
      passing: a.passing && [a.passing.from, a.passing.to].includes(id) ? undefined : a.passing,
    })),
    dates: h.dates.map((d) => (d.personId === id ? { ...d, personId: null } : d)),
    completions: h.completions.map((c) => (c.personId === id ? { ...c, personId: null } : c)),
  }
  return { household, undo: () => h }
}

/** Puts the people in this order on the shared screen; `order` has all their ids. */
export function orderPeople(h: Household, order: string[]): Change {
  const ids = h.people.map((p) => p.id)
  if (order.length !== ids.length || !ids.every((id) => order.includes(id))) return nothing(h)
  const before = new Map(h.people.map((p) => [p.id, p.place]))
  const put = (x: Household, place: (p: Person) => number | undefined) => ({
    ...x,
    people: x.people.map((p) => {
      const { place: _, ...rest } = p
      const at = place(p)
      return at ? { ...rest, place: at } : rest
    }),
  })
  return {
    household: put(h, (p) => order.indexOf(p.id) + 1),
    undo: (now) => put(now, (p) => before.get(p.id)),
  }
}
