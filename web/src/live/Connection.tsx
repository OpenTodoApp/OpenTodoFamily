import { useCallback, useEffect, useState } from 'react'
import { useMessages } from '../i18n'
import { Away } from '../ui/Away'
import { Button, Sheet } from '../ui/controls'
import { TextField } from '../ui/fields'
import { call, type Connection } from './api'
import { StepForm, useStep } from './form'
import { Card } from '../ui/layout'

/** Where OpenTodo is and whether it answers; `undefined` while asking, `null` when not even this server answers. */
export function useConnection(shared: boolean) {
  const [now, setNow] = useState<Connection | null>()
  const look = useCallback(async () => setNow(await call<Connection>('GET', '/connection').catch(() => null)), [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- it sets nothing before the server has answered
    if (!shared) void look()
  }, [shared, look])
  return { now, setNow }
}

export function AddressField({ value, set }: { value: string; set: (value: string) => void }) {
  const t = useMessages()
  return (
    <TextField
      label={t.door.address}
      hint="https://todo.example.com"
      type="url"
      inputMode="url"
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      value={value}
      onChange={(e) => set(e.target.value)}
      required
    />
  )
}

/** Both need a code that only the server's log has: everyone's access goes to the address given here. */
function ConnectionSheet({
  what,
  now,
  onDone,
  onClose,
}: {
  what: 'move' | 'end'
  now: Connection
  onDone: (now?: Connection) => void
  onClose: () => void
}) {
  const t = useMessages()
  const step = useStep()
  const [asked, setAsked] = useState(false)
  const [address, setAddress] = useState(now.address)
  const [code, setCode] = useState('')
  const move = what === 'move'
  return (
    <Sheet title={move ? t.door.changeAddress : t.door.disconnect} onClose={onClose}>
      <StepForm
        step={step}
        go={!asked ? t.door.next : move ? t.save : t.door.disconnect}
        onSubmit={() =>
          step.run(async () => {
            if (!asked) {
              await call('POST', '/connection/code', {})
              return setAsked(true)
            }
            if (move) onDone(await call<Connection>('POST', '/connection', { code, address }))
            else {
              await call('POST', '/connection/end', { code })
              onDone()
            }
          })
        }
      >
        {!asked ? (
          <p>{move ? t.door.moved : t.door.disconnectWhat}</p>
        ) : (
          <>
            {move && <AddressField value={address} set={setAddress} />}
            <p>{t.door.logCode}</p>
            <code className="overflow-x-auto rounded-xl bg-well px-4 py-3 text-sm whitespace-nowrap" tabIndex={0}>
              docker compose logs family | grep code=
            </code>
            <TextField
              label={t.door.setupCode}
              hint={t.door.setupCodeHint}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              required
            />
          </>
        )}
      </StepForm>
    </Sheet>
  )
}

export function OpenTodo({
  now,
  setNow,
  home,
  onChanged,
  onEnded,
}: ReturnType<typeof useConnection> & {
  home?: string
  onChanged?: () => Promise<void>
  onEnded: () => void
}) {
  const t = useMessages()
  const [what, setWhat] = useState<'move' | 'end'>()
  if (!now) return <Card className="text-soft">{now === null ? t.noAnswer : t.wait}</Card>
  return (
    <div className="divide-y divide-line rounded-card bg-card">
      <div className="flex flex-col gap-0.5 p-4">
        {home && <p className="font-medium break-words">{home}</p>}
        {/* Where people open it; the address this server uses may be a name only its network knows. */}
        <p className="break-all">{now.link || now.address}</p>
        <p className="text-sm text-soft">{now.version !== undefined ? t.door.answers(now.version) : t.door.silent}</p>
        {now.fixed && <p className="text-sm text-soft">{t.door.fixed}</p>}
      </div>
      {now.link && <Away href={now.link}>{t.door.open}</Away>}
      <div className="flex flex-wrap px-0 py-1">
        {!now.fixed && (
          <Button kind="quiet" onClick={() => setWhat('move')}>
            {t.door.changeAddress}
          </Button>
        )}
        <Button kind="quiet" onClick={() => setWhat('end')}>
          {t.door.disconnect}
        </Button>
      </div>
      {what && (
        <ConnectionSheet
          what={what}
          now={now}
          onClose={() => setWhat(undefined)}
          onDone={(changed) => {
            setWhat(undefined)
            if (!changed) return onEnded()
            setNow(changed)
            void onChanged?.()
          }}
        />
      )}
    </div>
  )
}
