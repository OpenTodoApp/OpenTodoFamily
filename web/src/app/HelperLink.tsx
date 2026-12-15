import { useEffect, useRef, useState } from 'react'
import type { Person } from '../household/types'
import { problem, useMessages } from '../i18n'
import { Button, Chips } from '../ui/controls'
import { TextField } from '../ui/fields'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { labelClass } from '../ui/layout'

type Days = 1 | 7 | 30

/** A link for someone without an account who helps now and then: until when it works, and the ways to make and stop it. */
export function HelperLink({ person }: { person: Person }) {
  const t = useMessages()
  const say = useSay()
  const { helpers } = useSession()
  const [until, setUntil] = useState<number | null>()
  const [days, setDays] = useState<Days>(7)
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const field = useRef<HTMLDivElement>(null)
  useEffect(() => {
    helpers?.list().then(
      (all) => setUntil(all.find((h) => h.person === person.id)?.until ?? null),
      () => setUntil(null),
    )
  }, [helpers, person.id])
  if (!helpers || until === undefined) return null

  const run = async (step: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await step()
    } catch (e) {
      setError(problem(t, (e as { code?: string }).code ?? 'internal'))
    } finally {
      setBusy(false)
    }
  }
  const send = async () => {
    if (navigator.share) return navigator.share({ url: link }).catch(() => {}) // closed without sending
    field.current?.querySelector('input')?.select()
    const copied = await (navigator.clipboard?.writeText(link).then(
      () => true,
      () => false,
    ) ?? document.execCommand('copy'))
    if (copied) say(t.copied)
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className={`${labelClass}`}>{t.helperLink}</h3>
      {link ? (
        <>
          <p>{t.helperSendOnly(person.name, until!)}</p>
          <div ref={field}>
            <TextField label={t.link} value={link} readOnly onFocus={(e) => e.target.select()} />
          </div>
          <Button kind="main" onClick={() => void send()}>
            {'share' in navigator ? t.send : t.copy}
          </Button>
        </>
      ) : (
        <>
          <p className="text-soft">{until ? t.helperUntil(person.name, until) : t.helperWhat(person.name)}</p>
          <Chips
            label={t.helperLink}
            value={`${days}`}
            options={([1, 7, 30] as const).map((d) => ({ value: `${d}`, label: t.helperDays[d] }))}
            onChange={(d) => setDays(Number(d) as Days)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const made = await helpers.make(person.id, days)
                  setLink(made.link)
                  setUntil(made.until)
                })
              }
            >
              {busy ? t.wait : until ? t.newLink : t.makeLink}
            </Button>
            {until && (
              <Button
                kind="quiet"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await helpers.end(person.id)
                    setUntil(null)
                    say(t.linkStopped(person.name))
                  })
                }
              >
                {t.stopLink}
              </Button>
            )}
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
