import { BrushCleaning, CalendarDays, CookingPot, House, ListChecks, Sun } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useSession } from '../app/context'
import { useChoreActions } from '../app/ticking'
import { whose } from '../household/chores'
import { pictureOf } from '../household/pictures'
import type { Chore, Hue } from '../household/types'
import { useMessages } from '../i18n'
import { ChorePicture } from '../ui/ChorePicture'
import { Face } from '../ui/Face'

/** Words of a proposal, in both languages, until one is chosen and its words go to `i18n`. */
export function useWords() {
  const t = useMessages()
  return { t, w: (en: string, it: string) => (t.lang === 'it' ? it : en) }
}

/** The app's header and bar around a proposal, drawn and not working, so the screen is seen as a whole. */
export function Frame({ children }: { children: ReactNode }) {
  const { t } = useWords()
  const { person, personId, today } = useSession()
  const me = person(personId)
  const tabs = [
    [Sun, t.today],
    [ListChecks, t.lists],
    [BrushCleaning, t.cleaning],
    [CookingPot, t.meals],
    [House, t.home],
  ] as const
  return (
    <div className="min-h-dvh bg-page text-ink">
      <main className="mx-auto max-w-2xl px-5 pt-5 pb-36">
        <header className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-title font-semibold tracking-tight">{t.today}</h1>
            <p className="text-soft first-letter:uppercase">{t.date(today)}</p>
          </div>
          <div className="flex shrink-0 gap-1">
            <span className="-mt-1 grid size-11 place-items-center text-soft">
              <CalendarDays aria-hidden className="size-6" strokeWidth={1.75} />
            </span>
            {me && (
              <span className="-mt-1 grid size-11 place-items-center">
                <Face person={me} size="m" hidden />
              </span>
            )}
          </div>
        </header>
        {children}
      </main>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 mx-auto flex max-w-2xl gap-2 px-4 pb-2">
        <nav className="flex-1 rounded-full border border-line bg-card p-1 shadow-lg">
          <ul className="flex">
            {tabs.map(([Icon, name], i) => (
              <li key={name} className="flex-1">
                <span
                  className={`flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-xs ${i === 0 ? 'bg-well font-medium text-ink' : 'text-soft'}`}
                >
                  <Icon aria-hidden className="size-5.5" strokeWidth={1.75} />
                  {name}
                </span>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  )
}

/** Where a chore is. */
export function useRoom() {
  const { household } = useSession()
  return (c: Chore) => household.areas.find((a) => a.id === c.areaId)?.name
}

/**
 * A chore's picture that is also its tick: a tap fills it with a check for a moment, then the chore is done. A chore
 * of anyone's is taken instead.
 */
export function PictureTick({ chore, hue, size = 'm' }: { chore: Chore; hue?: Hue; size?: 'm' | 'xl' }) {
  const { t } = useWords()
  const { personId } = useSession()
  const actions = useChoreActions()
  const room = useRoom()
  const [done, setDone] = useState(false)
  const owner = whose(chore)
  const finish = () => {
    if (done) return
    if (owner === null) return actions.take(chore)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return actions.tick(chore, owner ?? personId)
    setDone(true)
    setTimeout(() => {
      actions.tick(chore, owner ?? personId)
      setDone(false)
    }, 260)
  }
  return (
    <button
      type="button"
      aria-label={owner === null ? t.takeNamed(chore.title) : t.tick(chore.title)}
      onClick={finish}
      className="grid size-14 shrink-0 place-items-center rounded-2xl active:scale-95 motion-safe:transition-transform"
    >
      <span className={done ? 'pops' : ''}>
        <ChorePicture picture={pictureOf(chore, room(chore))} hue={hue} done={done} size={size} />
      </span>
    </button>
  )
}
