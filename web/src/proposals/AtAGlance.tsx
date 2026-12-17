import { Check, Users } from 'lucide-react'
import { useSession } from '../app/context'
import { NearDates } from '../app/Dates'
import { AreaRequests } from '../app/Requests'
import { useDayline, useNow } from '../app/useDayline'
import { dayFor, doers, whose } from '../household/chores'
import { mealsOf } from '../household/meals'
import { inSharedOrder } from '../household/order'
import type { Chore, Hue, Person } from '../household/types'
import { Face } from '../ui/Face'
import { Section } from '../ui/layout'
import { PictureTick, useWords } from './shared'

/** When a mealtime usually is, to put it among the events. A home's own times would come from its mealtimes. */
const usual: Record<string, number> = {
  breakfast: 8 * 60,
  lunch: 12 * 60 + 30,
  snack: 16 * 60 + 30,
  dinner: 19 * 60 + 30,
}
const minutes = (clock: string) => {
  const [h, m] = clock.split(':').map(Number)
  return h * 60 + m
}

/**
 * Proposal B, "The home at a glance". The day as a line of time, with a mark for now; then each person as a row of
 * pictures, as on the kitchen tablet, with yours first and those of anyone's after.
 */
export function AtAGlance() {
  const { w } = useWords()
  const { household, personId, today } = useSession()
  const day = dayFor(household, personId, today)
  const due = [...day.mine, ...day.anyones, ...day.others]
  const others = inSharedOrder(household.people).filter((p) => p.id !== personId)
  const finished = doers(household, today).filter((p) => !due.some((c) => whose(c) === p.id))
  return (
    <div className="flex flex-col gap-7">
      <Timeline />
      <AreaRequests />
      <Section title={w('Who does what', 'Chi fa cosa')}>
        <div className="flex flex-col gap-3">
          <PersonRow personId={personId} chores={day.mine} mine />
          {day.anyones.length > 0 && <PersonRow personId={null} chores={day.anyones} />}
          {others.map((p) => {
            const theirs = day.others.filter((c) => whose(c) === p.id)
            return theirs.length > 0 && <PersonRow key={p.id} personId={p.id} chores={theirs} />
          })}
          {finished.length > 0 && (
            <p className="flex items-center gap-2 px-1 text-sm text-soft">
              <span className="flex -space-x-2">
                {finished.map((p) => (
                  <span key={p.id} className="rounded-full ring-2 ring-page">
                    <Face person={p} />
                  </span>
                ))}
              </span>
              {w('done for today', 'hanno finito per oggi')}
            </p>
          )}
        </div>
      </Section>
      <NearDates soon />
    </div>
  )
}

/** What the day has, in the order of the clock: what is over is faded, and a line says where now is. */
function Timeline() {
  const { w } = useWords()
  const { household, person, today } = useSession()
  const now = useNow()
  const { events } = useDayline(now)
  const here = new Date(now)
  const nowAt = here.getHours() * 60 + here.getMinutes()
  const items = [
    ...events.map((e) => ({
      key: e.event.id,
      at: e.from ? minutes(e.from) : -1,
      when: e.from ?? w('All day', 'Tutto il giorno'),
      title: e.event.title,
      who: person(e.personId),
    })),
    ...mealsOf(household, today)
      .filter((m) => m.meal)
      .map((m, i) => ({
        key: `meal ${m.id}`,
        at: usual[m.id] ?? 8 * 60 + i * 240,
        when: m.name,
        title: m.meal!.dish,
        who: person(m.meal!.cookId),
      })),
  ].sort((a, b) => a.at - b.at)
  if (!items.length) return null
  const firstLater = items.findIndex((i) => i.at >= nowAt)
  return (
    <section aria-label={w('The day', 'La giornata')}>
      <ol
        tabIndex={0}
        className="-mx-5 flex snap-x scroll-px-5 items-stretch gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]"
      >
        {items.map((item, i) => (
          <li key={item.key} className="flex shrink-0 snap-start items-stretch gap-2">
            {i === firstLater && (
              <span aria-label={w('Now', 'Adesso')} className="flex flex-col items-center gap-1 py-1">
                <span className="text-xs font-semibold text-link">{w('Now', 'Ora')}</span>
                <span className="w-0.5 flex-1 rounded-full bg-act" />
              </span>
            )}
            <span
              className={`flex w-36 flex-col gap-1 rounded-card bg-card p-3 ${item.at >= 0 && item.at < nowAt ? 'opacity-55' : ''}`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-soft">{item.when}</span>
                {item.who && <Face person={item.who} />}
              </span>
              <span className="line-clamp-2 leading-snug font-medium">{item.title}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** A person, or anyone, and their chores as pictures to tap: tick for a person's, take for anyone's. */
function PersonRow({ personId, chores, mine }: { personId: string | null; chores: Chore[]; mine?: boolean }) {
  const { w } = useWords()
  const { person } = useSession()
  const p: Person | undefined = person(personId)
  const hue: Hue | undefined = p?.hue
  const name = mine ? w('You', 'Tu') : (p?.name ?? w('Anyone', 'Chiunque'))
  const note =
    personId === null
      ? w('Tap one to take it', 'Toccane una per prenderla')
      : chores.length === 0
        ? w('All done', 'Tutto fatto')
        : chores.length === 1
          ? w('1 left', '1 da fare')
          : w(`${chores.length} left`, `${chores.length} da fare`)
  return (
    <section
      aria-label={name}
      className={`overflow-hidden rounded-card bg-card ${mine ? 'ring-2' : ''}`}
      style={mine && hue ? { ['--tw-ring-color' as string]: `var(--on-${hue})` } : undefined}
    >
      <div className="flex items-center gap-3 px-4 pt-3">
        {p ? (
          <Face person={p} size="m" hidden />
        ) : (
          <span className="grid size-11 place-items-center rounded-full border border-dashed border-edge text-soft">
            <Users aria-hidden className="size-5" strokeWidth={1.75} />
          </span>
        )}
        <span className="flex min-w-0 flex-1 items-baseline gap-2">
          <span className="text-lg font-semibold">{name}</span>
          <span className="text-sm text-soft">{note}</span>
        </span>
        {chores.length === 0 && <Check aria-hidden className="size-6 text-link" strokeWidth={2.5} />}
      </div>
      {chores.length > 0 ? (
        <ul className="flex gap-1 overflow-x-auto px-2 pt-1 pb-3 [scrollbar-width:none]">
          {chores.map((c) => (
            <li key={c.id} className="flex w-24 shrink-0 flex-col items-center gap-0.5 text-center">
              <PictureTick chore={c} hue={hue} />
              <span className="line-clamp-2 px-1 text-sm leading-tight">{c.title}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="h-3" />
      )}
    </section>
  )
}
