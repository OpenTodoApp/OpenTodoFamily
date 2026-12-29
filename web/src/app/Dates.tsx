import { lazy, Suspense, useState } from 'react'
import { coming, type Coming } from '../household/dates'
import { eventOf } from '../household/drawnEvents'
import type { HomeDate } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Drawing } from '../ui/Drawing'
import { CardList, Empty, Row as Line, Section, SectionAction } from '../ui/layout'
import { useSession } from './context'

const DateSheet = lazy(() => import('./DateSheet'))

/** From here on the days are not counted: the date says it. */
const far = 60
/** How many Home shows at first. */
const few = 3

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
  const below = [years > 0 && date.yearly && (date.birthday ? t.turns(years) : t.years(years)), full && t.dayMonth(on)]
  return (
    <Line
      opens
      onClick={onOpen}
      start={<Drawing name={`event-${date.birthday ? 'cake' : eventOf(date.name)}`} className="size-10 shrink-0" />}
      title={name(date)}
      detail={below.filter(Boolean).join(' · ')}
      end={
        !bare &&
        !(full && left > far) && (
          <span className="shrink-0 font-display font-bold">{left === 0 ? t.today : t.inDays(left)}</span>
        )
      }
    />
  )
}

/** The nearest dates, for Today: those of today and tomorrow, or the ones after. */
export function NearDates({ soon }: { soon: boolean }) {
  const t = useMessages()
  const { household, shared, today } = useSession()
  const name = useDateName()
  const [open, setOpen] = useState<string>()
  const near = coming(household, today)
    .filter((c) => c.left <= (shared ? 31 : 14))
    .slice(0, shared ? 3 : 2)
    .filter((c) => c.left <= 1 === soon)
  const opened = household.dates.find((d) => d.id === open)
  if (!near.length && !opened) return null
  return (
    <Section aria-label={t.ahead} title={soon ? undefined : t.ahead}>
      {soon || shared ? (
        <CardList>
          {near.map((c) => (
            <li key={c.date.id}>
              <Row coming={c} onOpen={() => setOpen(c.date.id)} />
            </li>
          ))}
        </CardList>
      ) : (
        <ul className="grid grid-cols-2 gap-2.5">
          {near.map(({ date, left, years }) => (
            <li key={date.id} className="flex last:odd:col-span-2">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setOpen(date.id)}
                className="flex w-full min-w-0 flex-col gap-1 rounded-card bg-card p-3.5 text-left"
              >
                <Drawing name={`event-${date.birthday ? 'cake' : eventOf(date.name)}`} className="size-14 shrink-0" />
                <span className="leading-tight break-words">
                  {name(date)}
                  {date.birthday && years > 0 && <span className="block text-sm text-soft">{t.turns(years)}</span>}
                </span>
                <span className="mt-auto font-display text-lg leading-tight font-bold">{t.inDays(left)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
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
  const [every, setEvery] = useState(false)
  const all = coming(household, today)
  const shown = every || all.length <= few + 1 ? all : all.slice(0, few)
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
          {shown.map((c) => (
            <li key={c.date.id}>
              <Row coming={c} onOpen={() => setOpen(c.date.id)} full />
            </li>
          ))}
        </CardList>
      ) : (
        <Empty action={<Button onClick={() => setOpen(null)}>{t.newDate}</Button>}>{t.datesHow}</Empty>
      )}
      {shown.length < all.length && (
        <SectionAction onClick={() => setEvery(true)} className="my-0 -ml-2 self-start">
          {t.showAll(all.length)}
        </SectionAction>
      )}
      {(opened || open === null) && (
        <Suspense>
          <DateSheet date={opened} onClose={() => setOpen(undefined)} />
        </Suspense>
      )}
    </Section>
  )
}
