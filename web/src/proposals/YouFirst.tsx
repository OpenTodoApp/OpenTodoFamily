import { Check, ChefHat, Clock, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useSession } from '../app/context'
import { NearDates } from '../app/Dates'
import { AreaRequests } from '../app/Requests'
import { useChoreActions } from '../app/ticking'
import { useDayline, useNow } from '../app/useDayline'
import { dayFor, whose } from '../household/chores'
import { pictureOf } from '../household/pictures'
import { inSharedOrder } from '../household/order'
import type { Chore } from '../household/types'
import { ChorePicture } from '../ui/ChorePicture'
import { Button } from '../ui/controls'
import { Face } from '../ui/Face'
import { CardList, Section } from '../ui/layout'
import { PictureTick, useRoom, useWords } from './shared'

/**
 * Proposal A, "You first". Today answers three questions in order: what is mine, what can I take, what is the rest of
 * the home doing. The day itself is one line of pills on top.
 */
export function YouFirst() {
  const { w } = useWords()
  const { household, personId, today } = useSession()
  const day = dayFor(household, personId, today)
  return (
    <div className="flex flex-col gap-7">
      <DayPills />
      <AreaRequests />
      <Yours mine={day.mine} />
      {day.anyones.length > 0 && <UpForGrabs chores={day.anyones} />}
      {day.others.length > 0 && (
        <Section title={w('Everyone else', 'Tutti gli altri')}>
          <EveryoneElse chores={day.others} />
        </Section>
      )}
      <NearDates soon />
    </div>
  )
}

/** The next thing, the meal and what lasts all day, each a pill: read in one glance, nothing to open. */
function DayPills() {
  const { w } = useWords()
  const { allDay, next, meal } = useDayline(useNow())
  const pills = [
    next && {
      key: 'next',
      icon: next.who ? <Face person={next.who} hidden /> : <Clock className="size-4" />,
      above: next.from,
      text: next.title,
    },
    meal && {
      key: 'meal',
      icon: meal.cook ? <Face person={meal.cook} hidden /> : <ChefHat className="size-4" />,
      above: meal.name,
      text: meal.dish,
    },
    ...allDay.map((title) => ({
      key: title,
      icon: <Trash2 aria-hidden className="size-4" strokeWidth={1.75} />,
      above: '',
      text: title,
    })),
  ].filter((p) => !!p)
  if (!pills.length) return null
  return (
    <ul
      tabIndex={0}
      aria-label={w('The day', 'La giornata')}
      className="-mx-5 -mt-1 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]"
    >
      {pills.map((p) => (
        <li
          key={p.key}
          className="flex shrink-0 snap-start items-center gap-2.5 rounded-full bg-card py-1.5 pr-4 pl-1.5"
        >
          <span className="grid size-8 place-items-center rounded-full bg-well text-soft">{p.icon}</span>
          <span className="flex flex-col leading-tight">
            {p.above && <span className="text-xs text-soft">{p.above}</span>}
            <span className="text-sm font-medium">{p.text}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Mine, in my colour: the first thing on the screen, and a calm place to arrive at when it is done. */
function Yours({ mine }: { mine: Chore[] }) {
  const { w } = useWords()
  const { household, personId, person, today } = useSession()
  const me = person(personId)!
  const room = useRoom()
  const done = dayFor(household, personId, today).done.filter((c) => c.personId === personId)
  if (!mine.length && !done.length) return null
  return (
    <section aria-labelledby="yours" className="overflow-hidden rounded-card bg-card">
      <div
        className="flex items-center gap-3 px-4 py-4"
        style={{ background: `var(--${me.hue})`, color: `var(--on-${me.hue})` }}
      >
        <span className="rounded-full ring-4 ring-card/70">
          <Face person={me} size="l" hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="yours" className="text-xl font-semibold tracking-tight">
            {mine.length ? w('Yours today', 'Tue di oggi') : w('Your part is done', 'La tua parte è fatta')}
          </h2>
          <p className="text-sm opacity-80">
            {mine.length
              ? mine.length === 1
                ? w('One thing left', 'Ne resta una')
                : w(`${mine.length} things left`, `Ne restano ${mine.length}`)
              : w('Thank you. The rest can wait.', 'Grazie. Il resto può aspettare.')}
          </p>
        </div>
        {!mine.length && <Check aria-hidden className="size-8" strokeWidth={2.5} />}
      </div>
      {mine.length > 0 && (
        <ul className="divide-y divide-line">
          {mine.map((c) => (
            <li key={c.id} className="flex min-h-18 items-center gap-1 pr-4 pl-1.5">
              <PictureTick chore={c} hue={me.hue} />
              <span className="min-w-0 flex-1 py-2">
                <span className="block text-lg leading-snug font-medium">{c.title}</span>
                {room(c) && <span className="block text-sm text-soft">{room(c)}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {done.length > 0 && (
        <p className="flex items-center gap-2 border-t border-line px-4 py-3 text-sm text-soft">
          <Check aria-hidden className="size-4 shrink-0" strokeWidth={2} />
          <span className="truncate">{done.map((d) => d.title).join(', ')}</span>
        </p>
      )}
    </section>
  )
}

/** Chores of anyone's as tiles: the picture, the title, and one button. */
function UpForGrabs({ chores }: { chores: Chore[] }) {
  const { t, w } = useWords()
  const actions = useChoreActions()
  const room = useRoom()
  return (
    <Section title={w('Up for grabs', 'Chi la prende?')}>
      <ul className="grid grid-cols-2 gap-3">
        {chores.map((c) => (
          <li key={c.id} className="flex flex-col gap-3 rounded-card bg-card p-4">
            <ChorePicture picture={pictureOf(c, room(c))} />
            <span className="flex-1">
              <span className="block leading-snug font-medium">{c.title}</span>
              {room(c) && <span className="block text-sm text-soft">{room(c)}</span>}
            </span>
            <Button aria-label={t.takeNamed(c.title)} onClick={() => actions.take(c)} className="w-full">
              {t.take}
            </Button>
          </li>
        ))}
      </ul>
    </Section>
  )
}

/** The others as faces; one tap shows what is theirs today. Who has more or less is never said. */
function EveryoneElse({ chores }: { chores: Chore[] }) {
  const { household, person } = useSession()
  const room = useRoom()
  const people = inSharedOrder(household.people).filter((p) => chores.some((c) => whose(c) === p.id))
  const [chosen, setChosen] = useState(people[0]?.id)
  const theirs = chores.filter((c) => whose(c) === chosen)
  const who = person(chosen ?? null)
  return (
    <div className="flex flex-col gap-3">
      <div role="group" className="-mx-5 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none]">
        {people.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === chosen}
            onClick={() => setChosen(p.id)}
            className="group flex w-20 shrink-0 flex-col items-center gap-1.5 rounded-2xl py-2 text-sm text-soft aria-pressed:font-medium aria-pressed:text-ink"
          >
            <span
              className="rounded-full p-0.5 ring-2 ring-transparent group-aria-pressed:ring-current"
              style={{ color: `var(--on-${p.hue})` }}
            >
              <Face person={p} size="l" hidden />
            </span>
            <span className="w-full truncate text-center">{p.name}</span>
          </button>
        ))}
      </div>
      {who && (
        <CardList aria-label={who.name}>
          {theirs.map((c) => (
            <li key={c.id} className="flex min-h-16 items-center gap-1 pr-4 pl-1.5">
              <PictureTick chore={c} hue={who.hue} />
              <span className="min-w-0 flex-1 py-2">
                <span className="block">{c.title}</span>
                {room(c) && <span className="block text-sm text-soft">{room(c)}</span>}
              </span>
            </li>
          ))}
        </CardList>
      )}
    </div>
  )
}
