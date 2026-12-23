import { ArrowRight } from 'lucide-react'
import { addDays } from '../household/days'
import { goesOn, inHome, movesOn } from '../household/homes'
import { inSharedOrder } from '../household/order'
import { moves } from '../household/stays'
import type { Day } from '../household/types'
import { useMessages } from '../i18n'
import { Face } from '../ui/Face'
import { Card, CardList, Section } from '../ui/layout'
import { useSession } from './context'
import { homeWords } from './homeWords'

const both = ['a', 'b'] as const

/** Who goes to the other home on a day, one line for each home. */
function Going({ day, className = '' }: { day: Day; className?: string }) {
  const w = homeWords(useMessages().lang)
  const { household } = useSession()
  return movesOn(household, day).map(({ to, people }) => (
    <span key={to} className={`min-w-0 break-words hyphens-auto ${className}`}>
      {w.names(people.map((p) => p.name))}{' '}
      <ArrowRight aria-hidden className="inline size-4 align-[-0.2em]" strokeWidth={2} />
      <span className="sr-only">{w.to}</span> {household.homes![to]}
    </span>
  ))
}

/** The two homes and who is there today, for Home. */
export function WhoIsWhere() {
  const t = useMessages()
  const w = homeWords(t.lang)
  const { household, today } = useSession()
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {both.map((which) => {
        const people = inSharedOrder(inHome(household, which, today))
        return (
          <Section key={which} title={household.homes![which]} aria-label={household.homes![which]}>
            <Card className="flex flex-col gap-3">
              {people.length === 0 && <p className="text-soft">{w.nobody}</p>}
              {people.length > 0 && (
                <ul className="flex flex-col gap-3">
                  {people.map((p) => {
                    const goes = goesOn(p.stay, today)
                    return (
                      <li key={p.id} className="flex items-center gap-3">
                        <Face person={p} hidden />
                        <span className="min-w-0 break-words">
                          {p.name}
                          {goes && <span className="text-soft"> {w.until(t.dayMonth(addDays(goes, -1)))}</span>}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>
          </Section>
        )
      })}
    </div>
  )
}

/** Where those who go between the two are on a day, for the calendar: on the day they go, that they do. */
export function StaysOn({ day }: { day: Day }) {
  const w = homeWords(useMessages().lang)
  const { household } = useSession()
  const going = movesOn(household, day)
  const gone = new Set(going.flatMap((m) => m.people.map((p) => p.id)))
  const there = both
    .map((which) => ({ which, people: inHome(household, which, day).filter((p) => moves(p.stay) && !gone.has(p.id)) }))
    .filter((x) => x.people.length)
  if (!going.length && !there.length) return null
  return (
    <p className="flex flex-col gap-0.5 px-1 text-sm wide:px-1.5">
      <Going day={day} className="font-semibold" />
      {there.map(({ which, people }) => (
        <span key={which} className="break-words hyphens-auto text-soft">
          {household.homes![which]}: {w.names(people.map((p) => p.name))}
        </span>
      ))}
    </p>
  )
}

/** Who goes to the other home today or tomorrow, for Today. */
export function MovesSoon() {
  const t = useMessages()
  const { household, today } = useSession()
  const soon = [today, addDays(today, 1)].filter((d) => movesOn(household, d).length)
  if (!soon.length) return null
  return (
    <CardList>
      {soon.map((d) => (
        <li key={d} className="flex min-h-14 items-center gap-3 px-4 py-2">
          <span className="flex min-w-0 flex-1 flex-col">
            <Going day={d} />
          </span>
          <span className="shrink-0 font-medium">{d === today ? t.today : t.tomorrow}</span>
        </li>
      ))}
    </CardList>
  )
}
