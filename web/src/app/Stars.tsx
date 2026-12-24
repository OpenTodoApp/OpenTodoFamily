// Each person's stars (OpenSpec change chore-points): a row in Today that opens the sheet, and the sheet. People stand in
// the home's own order, never by their stars, and nothing says who has more.
import { ChevronRight, Gift, Star } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { inSharedOrder } from '../household/order'
import { saysYes } from '../household/stars'
import type { Person } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { Face } from '../ui/Face'
import { useSession } from './context'
import { starWords } from './starWords'

const RewardsSheet = lazy(() => import('./Rewards'))
const GiveStars = lazy(() => import('./GiveStars'))

const row = 'flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left'

/** One's own stars of the week, in Today on one's own phone; a tap opens everyone's. Under it, one's own rewards. */
export default function StarsRow() {
  const t = starWords(useMessages().lang)
  const { household, personId } = useSession()
  const [open, setOpen] = useState<'stars' | 'rewards'>()
  if (!household.stars) return null
  const { name, week } = household.stars
  return (
    <>
      <div className="divide-y divide-line overflow-hidden rounded-card bg-card">
        <button type="button" aria-haspopup="dialog" onClick={() => setOpen('stars')} className={row}>
          <StarMark />
          <span className="min-w-0 flex-1 font-medium break-words">{name ?? t.yours}</span>
          <span className="text-soft">
            <span className="font-semibold text-ink tabular-nums">{week[personId] ?? 0}</span> {t.week}
          </span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />
        </button>
        {household.rewards && (
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen('rewards')} className={row}>
            <Gift aria-hidden className="size-5 shrink-0 text-link" strokeWidth={1.75} />
            <span className="min-w-0 flex-1 font-medium">{t.rewards}</span>
            <span className="text-soft">
              <span className="font-semibold text-ink tabular-nums">{household.rewards.left[personId] ?? 0}</span>{' '}
              {t.toSpend}
            </span>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />
          </button>
        )}
      </div>
      {open === 'stars' && <StarsSheet onClose={() => setOpen(undefined)} />}
      {open === 'rewards' && (
        <Suspense>
          <RewardsSheet who={personId} onClose={() => setOpen(undefined)} />
        </Suspense>
      )}
    </>
  )
}

export function StarMark({ className = 'size-5' }: { className?: string }) {
  return <Star aria-hidden className={`shrink-0 fill-current text-[var(--on-yellow)] ${className}`} strokeWidth={1.5} />
}

/** Everyone's stars, in the order of the shared screen: this week, this month, in all, and how many still wait. */
export function StarsSheet({ onClose, onRewards }: { onClose: () => void; onRewards?: (person: string) => void }) {
  const t = starWords(useMessages().lang)
  const { household, helper, personId, shared } = useSession()
  const [giving, setGiving] = useState<Person>()
  const stars = household.stars
  const mayGive = saysYes(household, personId, shared || !!helper) && !household.missing.includes('chores')
  // A helper's link has its own count only.
  const people = inSharedOrder(household.people).filter((p) => !helper || p.id === personId)
  const waiting = (id: string) => (stars?.waiting ?? []).reduce((n, w) => (w.personId === id ? n + w.stars : n), 0)
  // One sheet at a time; closing it leads back here.
  if (giving)
    return (
      <Suspense>
        <GiveStars to={giving} onClose={() => setGiving(undefined)} />
      </Suspense>
    )
  return (
    <Sheet title={stars?.name ?? t.stars} onClose={onClose}>
      <ul className="grid gap-3">
        {stars &&
          people.map((p) => (
            <li key={p.id} className="flex flex-col gap-3 rounded-card bg-card p-4">
              <div className="flex items-center gap-3">
                <Face person={p} size="m" hidden />
                <span className="min-w-0 flex-1 truncate text-lg font-semibold">{p.name}</span>
                {mayGive && (
                  <Button onClick={() => setGiving(p)} aria-label={t.giveTo(p.name)}>
                    <span aria-hidden>+ −</span>
                  </Button>
                )}
                {onRewards && household.rewards && (
                  <Button onClick={() => onRewards(p.id)} aria-label={t.rewardsOf(p.name)}>
                    {t.rewards}
                  </Button>
                )}
              </div>
              <dl className="grid grid-cols-3 gap-2">
                {(['week', 'month', 'total'] as const).map((when) => (
                  <div key={when} className="flex flex-col-reverse">
                    <dt className="text-sm text-soft">{t[when]}</dt>
                    <dd className="text-2xl font-semibold tabular-nums">{stars[when][p.id] ?? 0}</dd>
                  </div>
                ))}
              </dl>
              {stars.taken?.some((s) => s.personId === p.id) && (
                <ul className="flex flex-col gap-1 text-soft">
                  {stars.taken
                    .filter((s) => s.personId === p.id)
                    .map((s) => (
                      <li key={s.id} className="flex gap-3">
                        <span className="min-w-0 flex-1 break-words">{s.title} </span>
                        <span className="tabular-nums">−{s.stars}</span>
                      </li>
                    ))}
                </ul>
              )}
              {waiting(p.id) > 0 && <p className="text-soft">{t.waiting(waiting(p.id))}</p>}
            </li>
          ))}
      </ul>
    </Sheet>
  )
}
