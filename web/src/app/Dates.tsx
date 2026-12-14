import { Cake, CalendarHeart, Star } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { coming, type Coming } from '../household/dates'
import type { HomeDate } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { useSession } from './context'

const DateSheet = lazy(() => import('./DateSheet'))

/** What a date is called: a birthday only has a name. */
export const useDateName = () => {
  const t = useMessages()
  return (d: Pick<HomeDate, 'name' | 'birthday'>) => (d.birthday ? t.birthdayOf(d.name) : d.name)
}

function Row({
  coming: { date, on, left, years },
  onOpen,
  full,
  bare,
}: {
  coming: Coming
  onOpen: () => void
  full?: boolean
  /** The day is said around it. */
  bare?: boolean
}) {
  const t = useMessages()
  const name = useDateName()
  const Icon = date.birthday ? Cake : date.yearly ? CalendarHeart : Star
  const below = [years > 0 && date.yearly && (date.birthday ? t.turns(years) : t.years(years)), full && t.dayMonth(on)]
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onOpen}
      className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left"
    >
      <Icon aria-hidden className="size-5 shrink-0 text-soft" strokeWidth={1.75} />
      <span className="min-w-0 flex-1">
        <span className="block break-words">{name(date)}</span>
        {below.some(Boolean) && <span className="block text-sm text-soft">{below.filter(Boolean).join(' · ')}</span>}
      </span>
      {!bare && <span className="shrink-0 font-medium">{left === 0 ? t.today : t.inDays(left)}</span>}
    </button>
  )
}

/** The nearest dates, for Today: those of today and tomorrow, or the ones after. */
export function NearDates({ soon }: { soon: boolean }) {
  const t = useMessages()
  const { household, shared, today } = useSession()
  const [open, setOpen] = useState<string>()
  const near = coming(household, today)
    .filter((c) => c.left <= (shared ? 31 : 14))
    .slice(0, shared ? 3 : 2)
    .filter((c) => c.left <= 1 === soon)
  const opened = household.dates.find((d) => d.id === open)
  if (!near.length && !opened) return null
  return (
    <section aria-label={t.ahead} className="flex flex-col gap-2">
      {!soon && <h2 className="px-1 text-sm font-medium text-soft">{t.ahead}</h2>}
      <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">
        {near.map((c) => (
          <li key={c.date.id}>
            <Row coming={c} onOpen={() => setOpen(c.date.id)} />
          </li>
        ))}
      </ul>
      {opened && (
        <Suspense>
          <DateSheet date={opened} onClose={() => setOpen(undefined)} />
        </Suspense>
      )}
    </section>
  )
}

/** Those of one day, as rows. */
export function DatesOn({ dates }: { dates: Coming[] }) {
  const { household } = useSession()
  const [open, setOpen] = useState<string>()
  const opened = household.dates.find((d) => d.id === open)
  return (
    <>
      {dates.map((c) => (
        <Row key={c.date.id} coming={c} onOpen={() => setOpen(c.date.id)} bare />
      ))}
      {opened && (
        <Suspense>
          <DateSheet date={opened} onClose={() => setOpen(undefined)} />
        </Suspense>
      )}
    </>
  )
}

/** All of them, for Home. */
export function Dates() {
  const t = useMessages()
  const { household, store, today } = useSession()
  const [open, setOpen] = useState<string | null>()
  const all = coming(household, today)
  const opened = household.dates.find((d) => d.id === (open && store.idNow(open)))
  if (household.missing.includes('people')) return null
  return (
    <section className="flex flex-col gap-2">
      <div className="-my-2 flex min-h-11 items-center justify-between gap-3 px-1">
        <h2 className="text-sm font-medium text-soft">{t.ahead}</h2>
        {all.length > 0 && (
          <Button kind="quiet" onClick={() => setOpen(null)} aria-label={t.newDate} className="-mr-4">
            {t.add}
          </Button>
        )}
      </div>
      {all.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">
          {all.map((c) => (
            <li key={c.date.id}>
              <Row coming={c} onOpen={() => setOpen(c.date.id)} full />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-4 rounded-card bg-card p-6 text-center">
          <p>{t.datesHow}</p>
          <Button onClick={() => setOpen(null)}>{t.newDate}</Button>
        </div>
      )}
      {(opened || open === null) && (
        <Suspense>
          <DateSheet date={opened} onClose={() => setOpen(undefined)} />
        </Suspense>
      )}
    </section>
  )
}
