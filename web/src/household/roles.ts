import { nameProblem } from './people'
import type { Change, Household, Role } from './types'

/** What a role may allow: changing people and roles, or chores and areas. */
export type Permission = 'people' | 'chores'
export type RoleInput = Omit<Role, 'id'>

/** Starting points for a new role. They only fill in the form: the role made from one is like any other. */
export const rolePresets = {
  adult: { people: true, chores: true },
  child: { people: false, chores: false },
  guest: { people: false, chores: false },
} satisfies Record<string, Omit<RoleInput, 'name'>>
export type RolePreset = keyof typeof rolePresets

const nothing = (household: Household): Change => ({ household, undo: (h) => h })

/**
 * Whether someone's role allows a change; the server has the same rules, in internal/household/roles.go. Without a
 * role everything is allowed, and the owner of the workspace always may. A shared screen may do what everyone may.
 */
export function may(h: Household, personId: string, shared: boolean, what: Permission): boolean {
  const allowed = (id: string, roleId?: string) =>
    id === h.ownerId || !roleId || !!h.roles.find((r) => r.id === roleId)?.[what]
  if (shared) return h.people.every((p) => allowed(p.id, p.roleId))
  const person = h.people.find((p) => p.id === personId)
  return !!person && allowed(person.id, person.roleId)
}

/** Gives a person a role, or none. */
export function giveRole(h: Household, personId: string, roleId: string): Change {
  const before = h.people.find((p) => p.id === personId)
  if (!before || (before.roleId ?? '') === roleId || (roleId && !h.roles.some((r) => r.id === roleId)))
    return nothing(h)
  const put = (x: Household, id?: string): Household => ({
    ...x,
    people: x.people.map((p) => (p.id === personId ? { ...p, roleId: id || undefined } : p)),
  })
  return { household: put(h, roleId), undo: (now) => put(now, before.roleId) }
}

/** Makes a role, and gives it to a person when there is one. */
export function addRole(h: Household, id: string, input: RoleInput, personId = ''): Change {
  const name = input.name.trim()
  if (!name || nameProblem(h.roles, name)) return nothing(h)
  const made = { ...h, roles: [...h.roles, { id, name, people: input.people, chores: input.chores }] }
  const given = giveRole(made, personId, id)
  return {
    household: given.household,
    undo: (now) => {
      const back = given.undo(now)
      return { ...back, roles: back.roles.filter((r) => r.id !== id) }
    },
  }
}

export function changeRole(h: Household, id: string, input: RoleInput): Change {
  const before = h.roles.find((r) => r.id === id)
  const name = input.name.trim()
  if (!before || !name || nameProblem(h.roles, name, id)) return nothing(h)
  const put = (x: Household, role: Role) => ({ ...x, roles: x.roles.map((r) => (r.id === id ? role : r)) })
  return {
    household: put(h, { id, name, people: input.people, chores: input.chores }),
    undo: (now) => put(now, before),
  }
}

export const roleInUse = (h: Household, id: string) => h.people.some((p) => p.roleId === id)

/** Removes a role that nobody has: its people would otherwise be free to change everything. */
export function removeRole(h: Household, id: string): Change {
  if (!h.roles.some((r) => r.id === id) || roleInUse(h, id)) return nothing(h)
  return {
    household: { ...h, roles: h.roles.filter((r) => r.id !== id) },
    undo: (now) => ({ ...now, roles: h.roles }),
  }
}
