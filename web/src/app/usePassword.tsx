import { useState } from 'react'
import { problem, useMessages } from '../i18n'
import { CodeFields } from '../ui/CodeFields'
import { TextField } from '../ui/controls'
import type { Proof } from './context'

/** What OpenTodo lets only a password do: asks for it, then for a second factor when the account has one. */
export function usePassword() {
  const t = useMessages()
  const [password, setPassword] = useState('')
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
      <TextField
        label={t.sharePassword}
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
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
      change(challenge ? { challenge, code, recovery } : { password })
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
