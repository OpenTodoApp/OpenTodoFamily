import { useState } from 'react'
import { problem, useMessages } from '../i18n'
import { CodeFields } from '../ui/CodeFields'
import { Button } from '../ui/controls'
import { TextField } from '../ui/fields'
import type { Proof } from './context'

/**
 * What OpenTodo lets only a password do: asks for it, then for a second factor when the account has one. An account
 * without a password, such as one that signs in with single sign-on, gives an admin token instead, which the server
 * uses once and deletes.
 */
export function usePassword() {
  const t = useMessages()
  const [way, setWay] = useState<'password' | 'token'>('password')
  const [password, setPassword] = useState('')
  const [token, setToken] = useState('')
  const [challenge, setChallenge] = useState('')
  const [code, setCode] = useState('')
  const [recovery, setRecovery] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  return {
    busy,
    /** The password was right, and now the form is only about the code. */
    asksCode: !!challenge,
    fields: challenge ? (
      <CodeFields {...{ code, setCode, recovery, setRecovery }} />
    ) : (
      <div className="flex flex-col gap-2">
        {way === 'password' ? (
          <TextField
            label={t.sharePassword}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        ) : (
          <div>
            <TextField
              label={t.door.adminToken}
              type="password"
              autoComplete="off"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
            />
            <p className="mt-2 text-sm text-soft">{t.door.adminTokenHint}</p>
          </div>
        )}
        <Button kind="quiet" onClick={() => setWay(way === 'password' ? 'token' : 'password')} className="self-start">
          {way === 'password' ? t.door.useToken : t.door.usePassword}
        </Button>
      </div>
    ),
    alert: (
      <p role="alert" className={error ? '' : 'sr-only'}>
        {error}
      </p>
    ),
    /** Runs the change, which gives back a challenge or nothing when it is done. */
    run: (change: (proof: Proof) => Promise<{ challenge?: string } | void>) => {
      if (busy) return
      setBusy(true)
      setError(undefined)
      change(challenge ? { challenge, code, recovery } : way === 'token' ? { token } : { password })
        .then((got) => {
          if (got?.challenge) setChallenge(got.challenge)
        })
        .catch((e: { code?: string }) =>
          setError(problem(t, e.code === 'no_match' ? 'wrong_password' : (e.code ?? 'internal'))),
        )
        .finally(() => setBusy(false))
    },
  }
}
