import { Check, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { dayFor, whose } from '../household/chores'
import { pictureOf } from '../household/pictures'
import { ChorePicture } from '../ui/ChorePicture'
import { Face } from '../ui/Face'
import { useMessages } from '../i18n'
import { Button, IconButton } from '../ui/controls'
import { Markdown } from '../ui/MarkdownView'
import { useOneTap } from '../ui/useOneTap'
import { useSession } from './context'
import { countStars } from './ticking'
import { kitchenWords } from './kitchenWords'
import { stepWords } from './stepWords'
import { StarMark } from './Stars'
import { starWords } from './starWords'

/**
 * One's own chores of today, one by one, with nothing else on the screen. On a shared screen, `who`
 * is the person whose face was tapped: their chores come in the order of Today, without later, and
 * the end goes back to everyone by itself. A chore with steps shows them one by one; `only` goes through a single chore.
 */
export default function One({ onClose, who, only }: { onClose: () => void; who?: string; only?: string }) {
  const m = useMessages()
  const t = { ...m, ...kitchenWords(m.lang) }
  const { act, household, personId: me, shared, today } = useSession()
  const personId = who ?? me
  const someone = who ? household.people.find((p) => p.id === who) : undefined
  const oneTap = useOneTap()
  const ref = useRef<HTMLDialogElement>(null)
  /** Left for later, the longest ago first. */
  const [later, setLater] = useState<string[]>([])
  const [done, setDone] = useState(0)
  const [undo, setUndo] = useState<() => void>()
  const day = dayFor(household, me, today)
  const all = [...day.mine, ...day.anyones, ...day.others]
  const left = only
    ? all.filter((c) => c.id === only)
    : who
      ? all.filter((c) => whose(c) === who)
      : day.mine.toSorted((a, b) => later.indexOf(a.id) - later.indexOf(b.id))
  const chore = left.at(0)
  const steps = chore?.steps ?? []
  const at = steps.filter((s) => s.done).length
  /** The one to do now, if it has any. */
  const step = steps.find((s) => !s.done)
  const [one] = useState(chore?.title)
  const area = household.areas.find((a) => a.id === chore?.areaId)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])
  // At the kitchen tablet, the end goes back to everyone by itself.
  const over = !!who && !chore
  useEffect(() => {
    if (!over) return
    const timer = setTimeout(onClose, 8000)
    return () => clearTimeout(timer)
  }, [over, onClose])

  const moveOn = (change: (() => void) | undefined, finished: number) => {
    setDone(done + finished)
    setUndo(() => () => {
      change?.()
      setDone(done)
      setUndo(undefined)
    })
  }
  const [past, total] = step ? [at, steps.length] : [done, done + left.length]
  return (
    <dialog
      ref={ref}
      aria-label={someone ? t.oneAtATimeOf(someone.name) : t.oneAtATime}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-page text-ink"
    >
      <div className="mx-auto flex min-h-full max-w-xl flex-col gap-6 px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <header className="flex items-center justify-between gap-3">
          {someone && chore && (
            <p className="flex min-w-0 items-center gap-3 text-2xl font-semibold">
              <Face person={someone} size="l" hidden />
              <span className="truncate">{someone.name}</span>
            </p>
          )}
          <p className="flex flex-wrap gap-1.5" role="img" aria-label={t.doneOf(past, total)}>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={`h-1.5 w-6 rounded-full ${i < past ? 'bg-link' : 'bg-edge opacity-40'}`} />
            ))}
          </p>
          <IconButton icon={X} label={t.close} iconSize="l" onClick={onClose} className="-mr-2" />
        </header>
        <div aria-live="polite" className="flex flex-1 flex-col justify-center">
          {chore ? (
            <div
              key={`${chore.id} ${step?.title}`}
              className={`arrives flex flex-col gap-3 ${who ? 'items-center text-center' : ''}`}
            >
              {(who || pictureOf(chore, area?.name)) && (
                <ChorePicture
                  picture={pictureOf(chore, area?.name)}
                  hue={(someone ?? household.people.find((p) => p.id === whose(chore)))?.hue}
                  size="xl"
                />
              )}
              {(step || area) && <p className="text-lg text-soft">{step ? chore.title : area!.name}</p>}
              <h2 className="text-4xl leading-tight font-semibold tracking-tight text-balance break-words">
                {step?.title ?? chore.title}
              </h2>
              {chore.doneMeans && !step && <Markdown source={chore.doneMeans} className="text-lg text-soft" />}
            </div>
          ) : someone ? (
            <div className="arrives flex flex-col items-center gap-5 text-center">
              <Face person={someone} size="xxl" />
              <h2 className="text-5xl font-semibold tracking-tight text-balance">{t.allDoneName(someone.name)}</h2>
              {household.stars && (
                <p className="flex items-center gap-2 text-2xl font-medium">
                  <StarMark className="size-7" />
                  {countStars(t, household, household.stars.week[someone.id] ?? 0)} {starWords(t.lang).week}
                </p>
              )}
              <p className="text-lg text-soft">{t.backSoon}</p>
            </div>
          ) : (
            <div className="arrives flex flex-col items-center gap-5 text-center">
              <span className="grid size-24 place-items-center rounded-full bg-tint text-link">
                <Check aria-hidden className="size-12" strokeWidth={1.75} />
              </span>
              <h2 className="text-3xl font-semibold tracking-tight text-balance">
                {only && one ? stepWords(t.lang).allDone(one) : t.allYours}
              </h2>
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
                  if (step && at < steps.length - 1)
                    moveOn(act({ type: 'tickStep', chore: chore.id, day: chore.day, name: step.title, on: true }), 0)
                  else
                    moveOn(
                      act({
                        type: 'tick',
                        chore: chore.id,
                        day: chore.day,
                        person: only ? (whose(chore) ?? (shared ? null : me)) : personId,
                      }),
                      1,
                    )
                }}
              >
                <Check aria-hidden className="size-6" strokeWidth={2} />
                {t.finished}
              </Button>
              <div className="flex gap-3 *:flex-1">
                {left.length > 1 && !who && (
                  <Button
                    onClick={(e) => {
                      if (oneTap(e)) setLater([...later.filter((id) => id !== chore.id), chore.id])
                    }}
                  >
                    {t.afterwards}
                  </Button>
                )}
                {!only && (
                  <Button
                    onClick={(e) => {
                      if (oneTap(e)) moveOn(act({ type: 'giveBack', chore: chore.id, person: personId }), 0)
                    }}
                  >
                    {t.cannot}
                  </Button>
                )}
              </div>
            </>
          ) : (
            <Button kind={who ? undefined : 'main'} onClick={onClose} className="min-h-14">
              {who ? t.backNow : t.backToToday}
            </Button>
          )}
        </footer>
      </div>
    </dialog>
  )
}
