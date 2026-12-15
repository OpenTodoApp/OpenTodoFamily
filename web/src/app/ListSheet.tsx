import { useState } from 'react'
import { accounts } from '../household/lists'
import { itemKey } from '../household/shopping'
import type { List } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { TextField } from '../ui/fields'
import { Face, FaceButton } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { newId, useSession, type Proof } from './context'
import { usePassword } from './usePassword'
import { labelClass } from '../ui/layout'

type Who = 'me' | 'some' | 'all'

const whoSees = (l: List): Who | undefined => (l.everyone ? 'all' : l.with?.length ? 'some' : l.with ? 'me' : undefined)

/** Makes a list, or changes the one it is given. Whoever may not see it finds no trace of it. */
export function ListSheet({
  list,
  first,
  onClose,
}: {
  list?: List
  /** What a new one starts with. */
  first?: { name: string; with: string[] }
  onClose: () => void
}) {
  const t = useMessages()
  const say = useSay()
  const { act, household, lists, personId, share } = useSession()
  const others = accounts(household, personId)
  // The same change keeps its id when it is sent again, so that there is one list in the end.
  const [id] = useState(newId)
  const [name, setName] = useState(list?.name ?? first?.name ?? '')
  const [who, setWho] = useState(list ? whoSees(list) : first?.with.length ? 'some' : 'me')
  const [chosen, setChosen] = useState(list?.with ?? first?.with ?? [])
  const password = usePassword()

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

  const save = async (proof: Proof) => {
    const seers = { with: people, everyone }
    if (list && given !== list.name) {
      const undo = act({ type: 'renameList', list: list.id, name: given })
      if (undo) say(t.changed(given), undo)
    }
    if (sharing && share) {
      const got = await share({ id, list: list?.id, name: given, ...seers, ...(asks && proof) })
      if (got.challenge) return got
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
          password.run(save)
        }}
      >
        {password.asksCode ? (
          password.fields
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
              <p className={`mb-2 ${labelClass}`}>{t.whoSees}</p>
              <Chips<Who>
                label={t.whoSees}
                value={who}
                onChange={setWho}
                options={[
                  { value: 'me', label: t.onlyMe },
                  ...(others.length > 1 || before === 'some' || first
                    ? [{ value: 'some' as const, label: t.some }]
                    : []),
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
            {asks && password.fields}
          </>
        )}
        {password.alert}
        <Button
          kind="main"
          type="submit"
          disabled={password.busy || !given || taken || (who === 'some' && !people.length)}
        >
          {password.busy ? t.wait : list ? t.save : t.add}
        </Button>
        {list && !password.asksCode && (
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
