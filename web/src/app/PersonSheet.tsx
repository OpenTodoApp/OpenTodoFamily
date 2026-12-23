import { House, Luggage } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { addDays } from '../household/days'
import type { Person, Role } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { Face } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { Accounts } from './AddPerson'
import { HelperLink } from './HelperLink'
import { Looks } from './Looks'
import { RoleForm } from './RoleForm'
import { labelClass } from '../ui/layout'

const StayForm = lazy(() => import('./homes').then((m) => ({ default: m.StayForm })))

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
  const [looking, setLooking] = useState(false)
  const [staying, setStaying] = useState(false)
  const me = !shared && person.id === personId
  const others = !shared && allowed('people')
  const role = household.roles.find((r) => r.id === person.roleId)
  if (leaving)
    return (
      <Sheet title={t.away(person.name)} onClose={onClose}>
        <AwayForm person={person} onDone={onClose} />
      </Sheet>
    )
  if (staying && household.homes)
    return (
      <Sheet title={person.name} onClose={onClose}>
        <Suspense>
          <StayForm person={person} onDone={onClose} />
        </Suspense>
      </Sheet>
    )
  if (looking)
    return (
      <Sheet title={person.name} onClose={onClose}>
        <Looks person={person} onDone={onClose} />
      </Sheet>
    )
  if (roleForm) return <RoleForm role={roleForm.role} person={person} onClose={onClose} />

  return (
    <Sheet title={person.name} onClose={onClose}>
      {connecting ? (
        <Accounts as={person} onDone={onClose} />
      ) : (
        <>
          {(me || (!person.account && others)) && (
            <button
              type="button"
              onClick={() => setLooking(true)}
              className="-my-2 flex items-center gap-4 rounded-card py-2 text-left"
            >
              <Face person={person} size="xl" hidden />
              <span className="font-medium text-link">{person.account ? t.looksOf : t.nameAndLooks}</span>
            </button>
          )}
          {(me || !person.account) && !household.missing.includes('people') && (
            <AwayDays person={person} onSet={() => setLeaving(true)} onDone={onClose} />
          )}
          {household.homes && (me || others) && !household.missing.includes('people') && (
            <Button onClick={() => setStaying(true)} className="flex items-center gap-2 self-start">
              <House aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
              {t.livesIn(
                person.stay &&
                  (person.stay.home ? household.homes[person.stay.home] : `${household.homes.a}, ${household.homes.b}`),
              )}
            </Button>
          )}
          {others && !household.missing.includes('roles') && (
            <div>
              <h3 className={`mb-2 ${labelClass}`}>{t.role}</h3>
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
          {others && !person.account && !household.missing.includes('people') && <HelperLink person={person} />}
        </>
      )}
    </Sheet>
  )
}
