import { useState } from 'react'
import { nameProblem } from '../household/people'
import { roleInUse, rolePresets, type RolePreset } from '../household/roles'
import type { Person, Role } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { CheckField, TextField } from '../ui/fields'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { labelClass } from '../ui/layout'

/** Makes a role for a person, or changes the one it is given. */
export function RoleForm({ role, person, onClose }: { role?: Role; person: Person; onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household } = useSession()
  const [name, setName] = useState(role?.name ?? '')
  const [people, setPeople] = useState(role?.people ?? false)
  const [chores, setChores] = useState(role?.chores ?? false)
  const problem = nameProblem(household.roles, name, role?.id)
  const presets = role
    ? []
    : (Object.keys(rolePresets) as RolePreset[]).filter((p) => !nameProblem(household.roles, t.rolePresets[p]))
  return (
    <Sheet title={role ? t.changeRole : t.newRole} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim() || problem) return
          const given = { name: name.trim(), people, chores }
          const undo = act(
            role ? { type: 'changeRole', role: role.id, ...given } : { type: 'addRole', person: person.id, ...given },
          )
          if (undo) say(role ? t.changed(given.name) : t.isNow(person.name, given.name), undo)
          onClose()
        }}
      >
        {presets.length > 0 && (
          <Chips
            label={t.readyRoles}
            value={presets.find((p) => t.rolePresets[p] === name)}
            options={presets.map((p) => ({ value: p, label: t.rolePresets[p] }))}
            onChange={(p) => {
              setName(t.rolePresets[p])
              setPeople(rolePresets[p].people)
              setChores(rolePresets[p].chores)
            }}
          />
        )}
        <TextField
          label={t.roleName}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus={!role && !presets.length}
          autoComplete="off"
          error={problem && t.errors[problem]}
        />
        <fieldset>
          <legend className={`mb-1 ${labelClass}`}>{t.mayChange}</legend>
          <CheckField label={t.mayChores} on={chores} set={setChores} />
          <CheckField label={t.mayPeople} on={people} set={setPeople} />
        </fieldset>
        <Button kind="main" type="submit" disabled={!name.trim() || !!problem}>
          {role ? t.save : t.add}
        </Button>
        {role && !roleInUse(household, role.id) && (
          <Button
            kind="quiet"
            onClick={() => {
              say(t.removed(role.name), act({ type: 'removeRole', role: role.id }))
              onClose()
            }}
          >
            {t.remove}
          </Button>
        )}
      </form>
    </Sheet>
  )
}
