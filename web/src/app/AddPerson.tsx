import { useRef, useState } from 'react'
import type { Person } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { TextField } from '../ui/fields'
import { Face, FaceButton } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { Looks } from './Looks'
import { usePassword } from './usePassword'

/** Adds someone to the home: one of those with an account, or a name for whoever has none. */
export function AddPerson({ onClose }: { onClose: () => void }) {
  const t = useMessages()
  const { household, canInvite } = useSession()
  const [kind, setKind] = useState<'account' | 'name'>(household.outside.length ? 'account' : 'name')
  return (
    <Sheet title={t.newPerson} onClose={onClose}>
      {(household.outside.length > 0 || canInvite) && (
        <Chips
          label={t.newPerson}
          value={kind}
          onChange={setKind}
          options={[
            { value: 'account', label: t.withAccount },
            { value: 'name', label: t.withoutAccount },
          ]}
        />
      )}
      {kind === 'account' ? (
        <Accounts onDone={onClose} />
      ) : (
        <>
          <p className="text-soft">{t.withoutHow}</p>
          <Looks onDone={onClose} />
        </>
      )}
    </Sheet>
  )
}

/** Those with an account who are not here yet. `as` is the one person here who gets the account. */
export function Accounts({ as, onDone }: { as?: Person; onDone: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, admit, canInvite, household, person, personId } = useSession()
  const [chosen, setChosen] = useState<string[]>([])
  const [inviting, setInviting] = useState(false)
  const password = usePassword()
  if (inviting) return <Invite />

  const people = household.outside.filter((p) => chosen.includes(p.id))
  const unready = !!admit && people.some((p) => !p.ready)
  const owner = person(household.ownerId)
  const notMine = unready && personId !== household.ownerId
  const names = people.map((p) => p.name).join(', ')

  const save = () => {
    const ids = people.map((p) => p.id)
    if (!admit) {
      say(t.added(names), act({ type: 'admit', people: ids, as: as?.id ?? '' }))
      return onDone()
    }
    password.run(async (proof) => {
      const got = await admit({ people: ids, as: as?.id ?? '', ...(unready ? proof : {}) })
      if (got.challenge) return got
      say(t.added(names))
      onDone()
    })
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      {as && <p className="text-soft">{t.connectHow(as.name)}</p>}
      {!password.asksCode &&
        (household.outside.length ? (
          <div role="group" aria-label={t.withAccount} className="flex flex-wrap gap-1">
            {household.outside.map((p) => (
              <FaceButton
                key={p.id}
                aria-pressed={chosen.includes(p.id)}
                onClick={() =>
                  setChosen((c) => (c.includes(p.id) ? c.filter((id) => id !== p.id) : as ? [p.id] : [...c, p.id]))
                }
                face={<Face person={p} size="m" hidden />}
                name={p.name}
              />
            ))}
          </div>
        ) : (
          <p className="text-soft">{t.allHere}</p>
        ))}
      {notMine ? <p>{t.onlyOwner(owner?.name ?? '?')}</p> : unready && password.fields}
      {password.alert}
      {household.outside.length > 0 && (
        <Button kind="main" type="submit" disabled={password.busy || !people.length || notMine}>
          {password.busy ? t.wait : as ? t.connect : t.add}
        </Button>
      )}
      {canInvite && !password.asksCode && (
        <Button kind={household.outside.length ? 'quiet' : 'plain'} onClick={() => setInviting(true)}>
          {t.invite}
        </Button>
      )}
    </form>
  )
}

/** A link for someone who is not among the accounts yet. */
function Invite() {
  const t = useMessages()
  const say = useSay()
  const { invite } = useSession()
  const password = usePassword()
  const [link, setLink] = useState('')
  const field = useRef<HTMLDivElement>(null)

  const send = async () => {
    if (navigator.share) return navigator.share({ url: link }).catch(() => {}) // closed without sending
    // Without https a browser has only the old way to copy.
    field.current?.querySelector('input')?.select()
    const copied = await (navigator.clipboard?.writeText(link).then(
      () => true,
      () => false,
    ) ?? document.execCommand('copy'))
    if (copied) say(t.copied)
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        password.run(async (proof) => {
          const got = await invite!(proof)
          if (got.link) setLink(got.link)
          return got
        })
      }}
    >
      <p className="text-soft">{t.inviteHow}</p>
      {link ? (
        <>
          <div ref={field}>
            <TextField label={t.link} value={link} readOnly onFocus={(e) => e.target.select()} />
          </div>
          <Button kind="main" onClick={() => void send()}>
            {'share' in navigator ? t.send : t.copy}
          </Button>
        </>
      ) : (
        <>
          {password.fields}
          {password.alert}
          <Button kind="main" type="submit" disabled={password.busy}>
            {password.busy ? t.wait : t.makeLink}
          </Button>
        </>
      )}
    </form>
  )
}
