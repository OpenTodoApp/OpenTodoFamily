import { Cake, CalendarHeart, Star } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { coming, type Coming } from '../household/dates'
import type { HomeDate } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { CardList, Empty, Row as Line, Section, SectionAction } from '../ui/layout'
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
    <Line
      opens
      onClick={onOpen}
      start={<Icon aria-hidden className="size-5 shrink-0 text-soft" strokeWidth={1.75} />}
      title={name(date)}
      detail={below.filter(Boolean).join(' · ')}
      end={!bare && <span className="shrink-0 font-medium">{left === 0 ? t.today : t.inDays(left)}</span>}
    />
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
    <Section aria-label={t.ahead} title={soon ? undefined : t.ahead}>
      <CardList>
        {near.map((c) => (
          <li key={c.date.id}>
            <Row coming={c} onOpen={() => setOpen(c.date.id)} />
          </li>
        ))}
      </CardList>
      {opened && (
        <Suspense>
          <DateSheet date={opened} onClose={() => setOpen(undefined)} />
        </Suspense>
      )}
    </Section>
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
    <Section
      title={t.ahead}
      action={
        all.length > 0 && (
          <SectionAction onClick={() => setOpen(null)} aria-label={t.newDate}>
            {t.add}
          </SectionAction>
        )
      }
    >
      {all.length > 0 ? (
        <CardList>
          {all.map((c) => (
            <li key={c.date.id}>
              <Row coming={c} onOpen={() => setOpen(c.date.id)} full />
            </li>
          ))}
        </CardList>
      ) : (
        <Empty action={<Button onClick={() => setOpen(null)}>{t.newDate}</Button>}>{t.datesHow}</Empty>
      )}
      {(opened || open === null) && (
        <Suspense>
          <DateSheet date={opened} onClose={() => setOpen(undefined)} />
        </Suspense>
      )}
    </Section>
  )
}
