import { useState } from 'react'
import { accounts } from '../household/lists'
import { itemKey } from '../household/shopping'
import type { List } from '../household/types'
import { problem, useMessages } from '../i18n'
import { CodeFields } from '../ui/CodeFields'
import { Button, Chips, Sheet, TextField } from '../ui/controls'
import { Face, FaceButton } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { newId, useSession } from './context'

type Who = 'me' | 'some' | 'all'

const whoSees = (l: List): Who | undefined => (l.everyone ? 'all' : l.with?.length ? 'some' : l.with ? 'me' : undefined)

/** Makes a list, or changes the one it is given. Whoever may not see it finds no trace of it. */
export function ListSheet({ list, onClose }: { list?: List; onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household, lists, personId, share } = useSession()
  const others = accounts(household, personId)
  // The same change keeps its id when it is sent again, so that there is one list in the end.
  const [id] = useState(newId)
  const [name, setName] = useState(list?.name ?? '')
  const [who, setWho] = useState(list ? whoSees(list) : 'me')
  const [chosen, setChosen] = useState(list?.with ?? [])
  const [password, setPassword] = useState('')
  const [challenge, setChallenge] = useState('')
  const [code, setCode] = useState('')
  const [recovery, setRecovery] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  const given = name.trim()
  const taken =
    itemKey(given) === itemKey(t.shopping) || lists.some((l) => l.id !== list?.id && itemKey(l.name) === itemKey(given))
  const everyone = who === 'all'
  const people = others.filter((p) => everyone || (who === 'some' && chosen.includes(p.id))).map((p) => p.id)
  const before = list && whoSees(list)
  const sharing = list
    ? who !== before || (who === 'some' && [...people].sort().join() !== [...(list.with ?? [])].sort().join())
    : who !== 'me'
  const asks = sharing && !!share && others.length > 0

  const save = async () => {
    const seers = { with: people, everyone }
    if (list && given !== list.name) {
      const undo = act({ type: 'renameList', list: list.id, name: given })
      if (undo) say(t.changed(given), undo)
    }
    if (sharing && share) {
      const got = await share({ id, list: list?.id, name: given, ...seers, password, challenge, code, recovery })
      if (got.challenge) return setChallenge(got.challenge)
      say(list ? t.changed(given) : t.added(given))
    } else if (sharing && list) {
      say(t.changed(given), act({ type: 'shareList', list: list.id, ...seers }))
    } else if (!list) {
      say(t.added(given), act({ type: 'addList', name: given, ...seers }, id))
    }
    if (!list) location.hash = `#/lists/${id}`
    onClose()
  }

  return (
    <Sheet title={list ? t.changeList(list.name) : t.newList} onClose={onClose}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (busy) return
          setBusy(true)
          setError(undefined)
          save()
            .catch((e: { code?: string }) =>
              setError(problem(t, e.code === 'no_match' ? 'wrong_password' : (e.code ?? 'internal'))),
            )
            .finally(() => setBusy(false))
        }}
      >
        {challenge ? (
          <CodeFields {...{ code, setCode, recovery, setRecovery }} />
        ) : (
          <>
            <TextField
              label={t.listName}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus={!list}
              autoComplete="off"
              error={taken ? t.errors.name_taken : undefined}
            />
            <div>
              <p className="mb-2 text-sm font-medium text-soft">{t.whoSees}</p>
              <Chips<Who>
                label={t.whoSees}
                value={who}
                onChange={setWho}
                options={[
                  { value: 'me', label: t.onlyMe },
                  ...(others.length > 1 || before === 'some' ? [{ value: 'some' as const, label: t.some }] : []),
                  { value: 'all', label: t.all },
                ]}
              />
              {who === 'some' && (
                <div role="group" aria-label={t.some} className="mt-2 flex flex-wrap gap-1">
                  {others.map((p) => (
                    <FaceButton
                      key={p.id}
                      aria-pressed={chosen.includes(p.id)}
                      onClick={() =>
                        setChosen((c) => (c.includes(p.id) ? c.filter((id) => id !== p.id) : [...c, p.id]))
                      }
                      face={<Face person={p} size="m" hidden />}
                      name={p.name}
                    />
                  ))}
                </div>
              )}
            </div>
            {asks && (
              <TextField
                label={t.sharePassword}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            )}
          </>
        )}
        <p role="alert" className={error ? '' : 'sr-only'}>
          {error}
        </p>
        <Button kind="main" type="submit" disabled={busy || !given || taken || (who === 'some' && !people.length)}>
          {busy ? t.wait : list ? t.save : t.add}
        </Button>
        {list && !challenge && (
          <Button
            kind="quiet"
            onClick={() => {
              say(t.removed(list.name), act({ type: 'removeList', list: list.id }))
              location.hash = '#/lists'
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
