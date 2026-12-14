import { Check, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { dayFor } from '../household/chores'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { useOneTap } from '../ui/useOneTap'
import { useSession } from './context'

/** One's own chores of today, one by one, with nothing else on the screen. */
export default function One({ onClose }: { onClose: () => void }) {
  const t = useMessages()
  const { act, household, personId, today } = useSession()
  const oneTap = useOneTap()
  const ref = useRef<HTMLDialogElement>(null)
  /** Left for later, the longest ago first. */
  const [later, setLater] = useState<string[]>([])
  const [done, setDone] = useState(0)
  const [undo, setUndo] = useState<() => void>()
  const left = dayFor(household, personId, today).mine.toSorted((a, b) => later.indexOf(a.id) - later.indexOf(b.id))
  const chore = left.at(0)
  const area = household.areas.find((a) => a.id === chore?.areaId)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])

  const moveOn = (change: (() => void) | undefined, finished: number) => {
    setDone(done + finished)
    setUndo(() => () => {
      change?.()
      setDone(done)
      setUndo(undefined)
    })
  }
  return (
    <dialog
      ref={ref}
      aria-label={t.oneAtATime}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-page text-ink"
    >
      <div className="mx-auto flex min-h-full max-w-xl flex-col gap-6 px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <header className="flex items-center justify-between gap-3">
          <p className="flex flex-wrap gap-1.5" role="img" aria-label={t.doneOf(done, done + left.length)}>
            {Array.from({ length: done + left.length }, (_, i) => (
              <span key={i} className={`h-1.5 w-6 rounded-full ${i < done ? 'bg-link' : 'bg-edge opacity-40'}`} />
            ))}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-soft"
          >
            <X aria-hidden className="size-6" strokeWidth={1.75} />
          </button>
        </header>
        <div aria-live="polite" className="flex flex-1 flex-col justify-center">
          {chore ? (
            <div key={chore.id} className="arrives flex flex-col gap-3">
              {area && <p className="text-lg text-soft">{area.name}</p>}
              <h2 className="text-4xl leading-tight font-semibold tracking-tight text-balance break-words">
                {chore.title}
              </h2>
              {chore.doneMeans && <p className="text-lg whitespace-pre-line text-soft">{chore.doneMeans}</p>}
            </div>
          ) : (
            <div className="arrives flex flex-col items-center gap-5 text-center">
              <span className="grid size-24 place-items-center rounded-full bg-tint text-link">
                <Check aria-hidden className="size-12" strokeWidth={1.75} />
              </span>
              <h2 className="text-3xl font-semibold tracking-tight text-balance">{t.allYours}</h2>
            </div>
          )}
        </div>
        <footer className="flex flex-col gap-3">
          {undo && (
            <Button kind="quiet" onClick={undo} className="self-center">
              {t.undo}
            </Button>
          )}
          {chore ? (
            <>
              <Button
                kind="main"
                className="flex min-h-16 items-center justify-center gap-2 rounded-2xl text-lg"
                onClick={(e) => {
                  if (!oneTap(e)) return
                  navigator.vibrate?.(10)
                  moveOn(act({ type: 'tick', chore: chore.id, day: chore.day, person: personId }), 1)
                }}
              >
                <Check aria-hidden className="size-6" strokeWidth={2} />
                {t.finished}
              </Button>
              <div className="flex gap-3 *:flex-1">
                {left.length > 1 && (
                  <Button
                    onClick={(e) => {
                      if (oneTap(e)) setLater([...later.filter((id) => id !== chore.id), chore.id])
                    }}
                  >
                    {t.afterwards}
                  </Button>
                )}
                <Button
                  onClick={(e) => {
                    if (oneTap(e)) moveOn(act({ type: 'giveBack', chore: chore.id, person: personId }), 0)
                  }}
                >
                  {t.cannot}
                </Button>
              </div>
            </>
          ) : (
            <Button kind="main" onClick={onClose} className="min-h-14">
              {t.backToToday}
            </Button>
          )}
        </footer>
      </div>
    </dialog>
  )
}
