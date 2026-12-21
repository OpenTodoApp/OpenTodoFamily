// Each person's stars (OpenSpec change chore-points): a row in Today that opens the sheet, and the sheet. People stand in
// the home's own order, never by their stars, and nothing says who has more.
import { ChevronRight, Star } from 'lucide-react'
import { useState } from 'react'
import { inSharedOrder } from '../household/order'
import { useMessages } from '../i18n'
import { Sheet } from '../ui/controls'
import { Face } from '../ui/Face'
import { useSession } from './context'
import type { Lang } from '../i18n'

/** One's own stars of the week, in Today on one's own phone; a tap opens everyone's. */
export default function StarsRow() {
  const t = starWords(useMessages().lang)
  const { household, personId } = useSession()
  const [open, setOpen] = useState(false)
  if (!household.stars) return null
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="flex min-h-14 w-full items-center gap-3 rounded-card bg-card px-4 py-2 text-left"
      >
        <StarMark />
        <span className="min-w-0 flex-1 font-medium">{t.yours}</span>
        <span className="text-soft">
          <span className="font-semibold text-ink tabular-nums">{household.stars.week[personId] ?? 0}</span> {t.week}
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />
      </button>
      {open && <StarsSheet onClose={() => setOpen(false)} />}
    </>
  )
}

export function StarMark({ className = 'size-5' }: { className?: string }) {
  return <Star aria-hidden className={`shrink-0 fill-current text-[var(--on-yellow)] ${className}`} strokeWidth={1.5} />
}

/** Everyone's stars, in the order of the shared screen: this week, this month, in all. */
export function StarsSheet({ onClose }: { onClose: () => void }) {
  const t = starWords(useMessages().lang)
  const { household, helper, personId } = useSession()
  const stars = household.stars
  // A helper's link has its own count only.
  const people = inSharedOrder(household.people).filter((p) => !helper || p.id === personId)
  return (
    <Sheet title={t.stars} onClose={onClose}>
      <ul className="grid gap-3">
        {stars &&
          people.map((p) => (
            <li key={p.id} className="flex flex-col gap-3 rounded-card bg-card p-4">
              <p className="flex items-center gap-3">
                <Face person={p} size="m" hidden />
                <span className="min-w-0 flex-1 truncate text-lg font-semibold">{p.name}</span>
              </p>
              <dl className="grid grid-cols-3 gap-2">
                {(['week', 'month', 'total'] as const).map((when) => (
                  <div key={when} className="flex flex-col-reverse">
                    <dt className="text-sm text-soft">{t[when]}</dt>
                    <dd className="text-2xl font-semibold tabular-nums">{stars[when][p.id] ?? 0}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
      </ul>
    </Sheet>
  )
}

/** The words of each person's stars (OpenSpec change chore-points), apart from the rest: only a home with them on needs them. */
export const starWords = (lang: Lang) =>
  ({
    it: {
      stars: 'Stelle',
      yours: 'Le tue stelle',
      week: 'questa settimana',
      month: 'questo mese',
      total: 'in tutto',
      setting: 'Stelle per ognuno',
      show: 'Conta le stelle delle faccende',
      hint: 'Ogni faccenda vale da 1 a 10 stelle, per chi la fa.',
      fewer: 'Meno stelle',
      more: 'Più stelle',
    },
    de: {
      stars: 'Sterne',
      yours: 'Deine Sterne',
      week: 'diese Woche',
      month: 'diesen Monat',
      total: 'insgesamt',
      setting: 'Sterne für jeden',
      show: 'Sterne für Hausarbeiten zählen',
      hint: 'Jede Hausarbeit ist 1 bis 10 Sterne wert, für wen sie macht.',
      fewer: 'Weniger Sterne',
      more: 'Mehr Sterne',
    },
    en: {
      stars: 'Stars',
      yours: 'Your stars',
      week: 'this week',
      month: 'this month',
      total: 'in all',
      setting: 'Stars for each person',
      show: 'Count stars for chores',
      hint: 'Each chore is worth 1 to 10 stars, for whoever does it.',
      fewer: 'Fewer stars',
      more: 'More stars',
    },
  })[lang]
