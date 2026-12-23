import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSession, newId, type ToMealie } from '../app/context'
import { mealieWords } from '../app/mealieWords'
import { Group } from '../app/Settings'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { CheckField, TextField } from '../ui/fields'
import { CardList, Row } from '../ui/layout'
import { useSay } from '../ui/Toast'
import type { Call } from './api'
import { StepForm, useStep } from './form'

/** What the server says of the home's Mealie. The key is never in it. */
interface State {
  connected: boolean
  address?: string
  version?: string
  refused?: boolean
  plan?: boolean
  listId?: string
  lists?: { id: string; name: string }[]
  leftOut?: number
}

/** Puts lines on the home's Mealie list; the server leaves out what is on it. */
export const toMealie =
  (call: Call): ToMealie =>
  async (lines) => {
    const id = newId()
    const done = await call<{ added: number; there: number }>('POST', '/mealie/shopping', { id, lines })
    return { ...done, undo: () => void call('POST', '/undo', { id }).catch(() => {}) }
  }

interface Imported {
  added: number
  skipped: { name: string; why: 'name' | 'known' }[]
  stopped: boolean
}

/** The home's Mealie, for whoever may change the home's settings on their own device. `filled` starts the connect form. */
export function MealieSettings({ call, filled }: { call: Call; filled?: { address: string; key: string } }) {
  const t = useMessages()
  const w = mealieWords(t.lang)
  const say = useSay()
  const { shared, allowed } = useSession()
  const mine = !shared && allowed('people')
  const [state, setState] = useState<State>()
  const [sheet, setSheet] = useState<'connect' | 'disconnect'>()
  const [imported, setImported] = useState<Imported>()
  const step = useStep(w.errors)
  useEffect(() => {
    if (mine) call<State>('GET', '/mealie').then(setState, () => {})
  }, [mine, call])
  if (!mine || !state) return null
  const change = (method: string, path: string, body?: unknown) =>
    void step.run(async () => setState(await call<State>(method, path, body)))
  const importRecipes = () =>
    void step.run(async () => {
      const id = newId()
      const done = await call<Imported>('POST', '/mealie/import', { id })
      setImported(done)
      say(w.imported(done.added), done.added ? () => void call('POST', '/undo', { id }).catch(() => {}) : undefined)
    })
  const named = imported?.skipped.filter((s) => s.why === 'name').map((s) => s.name) ?? []
  return (
    <Group title="Mealie">
      {!state.connected ? (
        <CardList>
          <li>
            <Row
              compact
              opens
              onClick={() => setSheet('connect')}
              start={<Plus aria-hidden className="size-5 shrink-0 text-soft" strokeWidth={1.75} />}
              title={w.connect}
            />
          </li>
        </CardList>
      ) : (
        <div className="divide-y divide-line rounded-card bg-card">
          <div className="flex flex-col gap-0.5 p-4">
            <p className="break-all">{state.address}</p>
            <p className="text-sm text-soft">
              {state.refused ? w.refused : state.version ? w.answers(state.version) : w.silent}
            </p>
          </div>
          <div className="flex flex-col gap-2 p-4">
            <Button kind="main" disabled={step.busy} onClick={importRecipes} className="self-start">
              {step.busy ? t.wait : w.importRecipes}
            </Button>
            {imported?.stopped && <p className="text-sm text-soft">{w.stopped}</p>}
            {named.length > 0 && <p className="text-sm text-soft">{w.already(named)}</p>}
          </div>
          <div className="px-4 py-2">
            <CheckField
              label={w.plan}
              hint={state.plan && state.leftOut ? w.leftOut(state.leftOut) : undefined}
              on={!!state.plan}
              set={(on) => change('PUT', '/mealie/plan', { on })}
            />
          </div>
          {!!state.lists?.length && (
            <div className="flex flex-col gap-2 p-4">
              <p className="text-sm font-medium text-soft">{w.listTo}</p>
              <Chips
                label={w.listTo}
                value={state.listId ?? ''}
                options={[{ value: '', label: w.ownList }, ...state.lists.map((l) => ({ value: l.id, label: l.name }))]}
                onChange={(id) => change('PUT', '/mealie/list', { id })}
              />
            </div>
          )}
          {step.error && (
            <p role="alert" className="p-4">
              {step.error}
            </p>
          )}
          <div className="flex flex-wrap px-0 py-1">
            <Button kind="quiet" onClick={() => setSheet('disconnect')}>
              {w.disconnect}
            </Button>
          </div>
        </div>
      )}
      {sheet === 'connect' && (
        <Connect
          call={call}
          filled={filled}
          onDone={(next) => {
            setState(next)
            setSheet(undefined)
          }}
          onClose={() => setSheet(undefined)}
        />
      )}
      {sheet === 'disconnect' && (
        <Sheet title={w.disconnect} onClose={() => setSheet(undefined)}>
          <p>{w.disconnectWhat}</p>
          <Button
            kind="main"
            disabled={step.busy}
            onClick={() =>
              void step.run(async () => {
                setState(await call<State>('DELETE', '/mealie'))
                setImported(undefined)
                setSheet(undefined)
              })
            }
          >
            {w.disconnect}
          </Button>
        </Sheet>
      )}
    </Group>
  )
}

function Connect({
  call,
  filled,
  onDone,
  onClose,
}: {
  call: Call
  filled?: { address: string; key: string }
  onDone: (state: State) => void
  onClose: () => void
}) {
  const t = useMessages()
  const w = mealieWords(t.lang)
  const step = useStep(w.errors)
  const [address, setAddress] = useState(filled?.address ?? '')
  const [key, setKey] = useState(filled?.key ?? '')
  return (
    <Sheet title={w.connect} onClose={onClose}>
      <StepForm
        step={step}
        go={w.connect}
        onSubmit={() => void step.run(async () => onDone(await call<State>('PUT', '/mealie', { address, key })))}
      >
        <TextField
          label={w.address}
          hint="https://mealie.example.com"
          type="url"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          required
        />
        <div>
          <TextField
            label={w.key}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={key}
            onChange={(e) => setKey(e.target.value)}
            required
          />
          <p className="mt-1.5 text-sm text-soft">{w.keyHow}</p>
        </div>
      </StepForm>
    </Sheet>
  )
}
