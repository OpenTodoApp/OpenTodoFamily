import { useState } from 'react'
import { useMessages } from '../i18n'
import { Button, TextField } from '../ui/controls'
import { call } from './api'
import { deviceName } from './device'
import { Page, StepForm, useStep } from './form'

export function SharedChoice({ on, set }: { on: boolean; set: (on: boolean) => void }) {
  const t = useMessages()
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => set(e.target.checked)}
        className="size-6 shrink-0 accent-(--act)"
      />
      <span>
        <span className="block">{t.door.sharedScreen}</span>
        <span className="block text-sm text-soft">{t.door.sharedHint}</span>
      </span>
    </label>
  )
}

/** The second factor, for signing in and for setup. */
export function CodeFields({
  code,
  setCode,
  recovery,
  setRecovery,
}: {
  code: string
  setCode: (code: string) => void
  recovery: boolean
  setRecovery: (on: boolean) => void
}) {
  const t = useMessages()
  return (
    <>
      <TextField
        key={String(recovery)}
        label={recovery ? t.door.recovery : t.door.code}
        hint={recovery ? undefined : t.door.codeHint}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        inputMode={recovery ? 'text' : 'numeric'}
        autoComplete="one-time-code"
        autoFocus
        required
      />
      {!recovery && (
        <Button
          kind="quiet"
          onClick={() => {
            setCode('')
            setRecovery(true)
          }}
          className="-my-2 -ml-4 self-start"
        >
          {t.door.useRecovery}
        </Button>
      )}
    </>
  )
}

export function SignIn({ onDone }: { onDone: () => Promise<void> }) {
  const t = useMessages()
  const step = useStep()
  const [way, setWay] = useState<'password' | 'token'>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [token, setToken] = useState('')
  const [shared, setShared] = useState(false)
  const [challenge, setChallenge] = useState('')
  const [code, setCode] = useState('')
  const [recovery, setRecovery] = useState(false)
  const device = { device: deviceName(), shared }

  const go = () =>
    step.run(async () => {
      if (challenge) {
        await call('POST', '/sign-in/code', { challenge, code, recovery, ...device })
      } else if (way === 'token') {
        await call('POST', '/sign-in/token', { token, ...device })
      } else {
        const got = await call<{ challenge?: string }>('POST', '/sign-in', { email, password, ...device })
        if (got.challenge) return setChallenge(got.challenge)
      }
      await onDone()
    })

  return (
    <Page title={t.door.signIn} text={t.door.signInWith}>
      <StepForm step={step} onSubmit={go} go={t.door.signIn}>
        {challenge ? (
          <CodeFields {...{ code, setCode, recovery, setRecovery }} />
        ) : (
          <>
            {way === 'password' ? (
              <>
                <TextField
                  label={t.door.email}
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <TextField
                  label={t.door.password}
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </>
            ) : (
              <div>
                <TextField
                  label={t.door.token}
                  type="password"
                  autoComplete="off"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  required
                />
                <p className="mt-2 text-sm text-soft">{t.door.tokenHint}</p>
              </div>
            )}
            <SharedChoice on={shared} set={setShared} />
          </>
        )}
      </StepForm>
      {!challenge && (
        <Button
          kind="quiet"
          onClick={() => setWay(way === 'password' ? 'token' : 'password')}
          className="-mt-3 self-center"
        >
          {way === 'password' ? t.door.useToken : t.door.usePassword}
        </Button>
      )}
    </Page>
  )
}
