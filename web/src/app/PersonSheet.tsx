import { Luggage } from 'lucide-react'
import { useState } from 'react'
import { addDays } from '../household/days'
import { nameProblem } from '../household/people'
import { hues, type Hue, type Person, type Role } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet, TextField } from '../ui/controls'
import { Face } from '../ui/Face'
import { faceIcons } from '../ui/icons'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { Accounts } from './AddPerson'
import { RoleForm } from './RoleForm'

const drawings = Object.keys(faceIcons) as (keyof typeof faceIcons)[]

/** The name of someone without an account, and the drawing and colour of anyone. */
export function Looks({ person, onDone }: { person?: Person; onDone: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household } = useSession()
  const taken = household.people.filter((p) => p !== person)
  const [name, setName] = useState(person?.name ?? '')
  const [icon, setIcon] = useState(
    () => person?.icon ?? drawings.find((d) => !taken.some((p) => p.icon === d)) ?? drawings[0],
  )
  const [hue, setHue] = useState<Hue>(() => person?.hue ?? hues.find((c) => !taken.some((p) => p.hue === c)) ?? hues[0])
  const problem = nameProblem(household.people, name, person?.id)
  const shown = { id: '', name: name || '?', icon, hue, account: false }

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || problem) return
    const input = { name: name.trim(), icon, hue }
    const undo = act(person ? { type: 'changePerson', person: person.id, ...input } : { type: 'addPerson', ...input })
    if (undo) say(person ? t.changed(input.name) : t.added(input.name), undo)
    onDone()
  }
  const choice = 'grid size-11 place-items-center rounded-full aria-pressed:outline-2 aria-pressed:outline-edge'

  return (
    <form onSubmit={save} className="flex flex-col gap-5">
      {!person?.account && (
        <div className="flex items-end gap-4">
          <Face person={shown} size="l" hidden />
          <div className="flex-1">
            <TextField
              label={t.personName}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus={!person}
              autoComplete="off"
              error={problem && t.errors[problem]}
            />
          </div>
        </div>
      )}
      <div role="group" aria-label={t.drawing} className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1">
        {drawings.map((d) => (
          <button
            key={d}
            type="button"
            aria-label={t.drawings[d]}
            aria-pressed={d === icon}
            onClick={() => setIcon(d)}
            className={choice}
          >
            <Face person={{ ...shown, icon: d }} hidden />
          </button>
        ))}
      </div>
      <div role="group" aria-label={t.colour} className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1">
        {hues.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={t.hues[c]}
            aria-pressed={c === hue}
            onClick={() => setHue(c)}
            className={choice}
          >
            <span className="size-8 rounded-full" style={{ background: `var(--on-${c})` }} />
          </button>
        ))}
      </div>
      <Button kind="main" type="submit" disabled={!name.trim() || !!problem}>
        {person ? t.save : t.add}
      </Button>
    </form>
  )
}

/** Whether someone is here. */
function AwayDays({ person, onSet, onDone }: { person: Person; onSet: () => void; onDone: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, personId, shared } = useSession()
  const me = !shared && person.id === personId
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={onSet} className="flex items-center gap-2">
        <Luggage aria-hidden className="size-5" strokeWidth={1.75} />
        {person.away ? t.awayDays(person.away) : me ? t.iAmAway : t.away(person.name)}
      </Button>
      {person.away && (
        <Button
          kind="quiet"
          onClick={() => {
            say(t.hereAgain(person.name), act({ type: 'setAway', person: person.id, away: null }))
            onDone()
          }}
        >
          {me ? t.iAmHere : t.hereAgain(person.name)}
        </Button>
      )}
    </div>
  )
}

/** The days someone is away; what is theirs goes to others meanwhile. */
function AwayForm({ person, onDone }: { person: Person; onDone: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, today } = useSession()
  const [from, setFrom] = useState(person.away?.from ?? today)
  const [to, setTo] = useState(person.away?.to ?? addDays(today, 6))
  const label = 'flex min-w-0 flex-col gap-1 text-sm font-medium text-soft'
  const field = 'min-h-12 w-full rounded-xl border border-edge bg-card px-3 text-base font-normal text-ink'
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        const away = { from, to }
        say(`${person.name}: ${t.awayDays(away)}`, act({ type: 'setAway', person: person.id, away }))
        onDone()
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>
          {t.from}
          <input
            type="date"
            required
            value={from}
            onChange={(e) => {
              setFrom(e.target.value)
              if (e.target.value > to) setTo(e.target.value)
            }}
            className={field}
          />
        </label>
        <label className={label}>
          {t.until}
          <input
            type="date"
            required
            min={from > today ? from : today}
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={field}
          />
        </label>
      </div>
      <Button kind="main" type="submit">
        {t.save}
      </Button>
    </form>
  )
}

/** Someone of the home: their role, how they are shown, and the ways to an account or out. */
export function PersonSheet({ person, onClose }: { person: Person; onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household, personId, shared, allowed, canInvite } = useSession()
  const [roleForm, setRoleForm] = useState<{ role?: Role }>()
  const [connecting, setConnecting] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const me = !shared && person.id === personId
  const others = !shared && allowed('people')
  const role = household.roles.find((r) => r.id === person.roleId)
  if (leaving)
    return (
      <Sheet title={t.away(person.name)} onClose={onClose}>
        <AwayForm person={person} onDone={onClose} />
      </Sheet>
    )
  if (roleForm) return <RoleForm role={roleForm.role} person={person} onClose={onClose} />

  return (
    <Sheet title={person.name} onClose={onClose}>
      {connecting ? (
        <Accounts as={person} onDone={onClose} />
      ) : (
        <>
          {(me || !person.account) && !household.missing.includes('people') && (
            <AwayDays person={person} onSet={() => setLeaving(true)} onDone={onClose} />
          )}
          {others && !household.missing.includes('roles') && (
            <div>
              <h3 className="mb-2 text-sm font-medium text-soft">{t.role}</h3>
              <div className="flex flex-wrap items-center gap-2">
                {household.roles.length > 0 && (
                  <Chips
                    label={t.role}
                    value={role ? role.id : person.roleId ? undefined : ''}
                    options={[
                      { value: '', label: t.noRole },
                      ...household.roles.map((r) => ({ value: r.id, label: r.name })),
                    ]}
                    onChange={(id) => act({ type: 'giveRole', person: person.id, role: id })}
                  />
                )}
                <Button kind="quiet" onClick={() => setRoleForm({})} className="-ml-4">
                  {t.newRole}
                </Button>
                {role && (
                  <Button kind="quiet" onClick={() => setRoleForm({ role })} className="-ml-4">
                    {t.changeNamed(role.name)}
                  </Button>
                )}
              </div>
            </div>
          )}
          {(me || (!person.account && others)) && <Looks person={person} onDone={onClose} />}
          {others && !me && person.id !== household.ownerId && (
            <div className="flex flex-col gap-2">
              {!person.account && (household.outside.length > 0 || canInvite) && (
                <Button onClick={() => setConnecting(true)}>{t.connect}</Button>
              )}
              <Button
                kind={person.account ? 'plain' : 'quiet'}
                onClick={() => {
                  say(t.removed(person.name), act({ type: 'removePerson', person: person.id }))
                  onClose()
                }}
              >
                {t.remove}
              </Button>
              {person.account && <p className="text-sm text-soft">{t.removeHow}</p>}
            </div>
          )}
        </>
      )}
    </Sheet>
  )
}
