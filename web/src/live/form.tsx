import { useState, type ReactNode } from 'react'
import { problem, useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Logo } from '../ui/Logo'
import { Refused } from './api'

/** One question before the app itself: the mark, a heading, what to fill in and one way on. */
export function Page({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <header className="flex flex-col gap-3">
        <Logo className="mb-2 size-12" />
        <h1 className="font-display text-title font-bold tracking-tight">{title}</h1>
        {text && <p className="text-soft wrap-anywhere">{text}</p>}
      </header>
      {children}
    </main>
  )
}

/** Runs a step that can be refused, once at a time. `words` say what the messages do not, by code. */
export function useStep(words?: Record<string, string>) {
  const t = useMessages()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const run = async (step: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError(undefined)
    try {
      await step()
    } catch (e) {
      // Nothing was being saved here, so the sentence about saving would be wrong.
      const code = e instanceof Refused ? e.code : 'internal'
      setError(code === 'offline' || code === 'unreachable' ? t.noAnswer : (words?.[code] ?? problem(t, code)))
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}

export function StepForm({
  step: { busy, error },
  onSubmit,
  go,
  disabled,
  children,
}: {
  step: ReturnType<typeof useStep>
  onSubmit: () => void
  go: string
  disabled?: boolean
  children?: ReactNode
}) {
  const t = useMessages()
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      {children}
      <p role="alert" className={error ? '' : 'sr-only'}>
        {error}
      </p>
      <Button kind="main" type="submit" disabled={busy || disabled}>
        {busy ? t.wait : go}
      </Button>
    </form>
  )
}
