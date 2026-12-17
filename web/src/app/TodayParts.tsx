import { Check, ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { dayFor, whose } from '../household/chores'
import { inSharedOrder } from '../household/order'
import { pictureOf } from '../household/pictures'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Face, FaceButton } from '../ui/Face'
import { CardList, Section } from '../ui/layout'
import { PictureTick } from '../ui/Tick'
import { useOneTap } from '../ui/useOneTap'
import { useBelow, type useChoreRows } from './chores'
import { useSession } from './context'
import { useChoreActions } from './ticking'
import { useDayline } from './useDayline'

type Rows = ReturnType<typeof useChoreRows>

/** Whether the day has anything to say in a pill. */
export function useHasPills(now: number) {
  const { next, meal, allDay } = useDayline(now)
  return !!(next || meal || allDay.length)
}

/** The day on a phone: the next event, the meal still to come and what lasts all day, each a pill. */
export function DayPills({
  now,
  open,
  onOpen,
  className = '',
}: {
  now: number
  /** The whole day is shown below. */
  open: boolean
  onOpen: () => void
  className?: string
}) {
  const t = useMessages()
  const { next, meal, allDay } = useDayline(now)
  const pills = [
    next && {
      key: 'next',
      icon: next.who && <Face person={next.who} hidden />,
      above: [next.from, next.who?.name].filter(Boolean).join(' · '),
      text: next.title,
    },
    meal && {
      key: 'meal',
      icon: meal.cook ? <Face person={meal.cook} hidden /> : null,
      above: [meal.name, meal.cook?.name].filter(Boolean).join(' · '),
      text: meal.dish,
    },
    ...allDay.map((title, i) => ({
      key: `all ${i}`,
      icon: null,
      above: '',
      text: title,
    })),
  ].filter((p) => !!p)
  return (
    <ul
      aria-label={t.theDay}
      tabIndex={0}
      className={`-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] ${className}`}
    >
      {pills.map((p) => (
        <li
          key={p.key}
          className="flex shrink-0 snap-start items-center gap-2.5 rounded-full bg-card py-1.5 pr-4 pl-1.5"
        >
          {p.icon && (
            <span aria-hidden className="grid size-8 place-items-center rounded-full bg-well text-soft">
              {p.icon}
            </span>
          )}
          <span className={`flex flex-col leading-tight ${p.icon ? '' : 'pl-2.5'}`}>
            {p.above && <span className="text-xs text-soft">{p.above}</span>}
            <span className="text-sm font-medium">{p.text}</span>
          </span>
        </li>
      ))}
      <li className="flex shrink-0">
        <button
          type="button"
          aria-expanded={open}
          aria-label={t.theDay}
          onClick={onOpen}
          className="grid min-h-11 w-11 place-items-center self-center rounded-full bg-card text-soft"
        >
          <ChevronDown aria-hidden className={`size-5 ${open ? 'rotate-180' : ''}`} strokeWidth={1.75} />
        </button>
      </li>
    </ul>
  )
}

/** Mine, in my colour, first: how many are left, and a calm place to arrive at once they are done. */
export function YoursCard({ rows, end }: { rows: Rows; end?: ReactNode }) {
  const t = useMessages()
  const { household, personId, person, today } = useSession()
  const me = person(personId)
  const day = dayFor(household, personId, today)
  const done = day.done.filter((c) => c.personId === personId)
  if (!me || (!day.mine.length && !done.length)) return null
  return (
    <section aria-labelledby="yours" className="overflow-hidden rounded-card bg-card">
      <div
        className="flex items-center gap-3 px-4 py-3.5"
        style={{ background: `var(--${me.hue})`, color: `var(--on-${me.hue})` }}
      >
        <span className="rounded-full ring-4 ring-card/70">
          <Face person={me} size="l" hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="yours" className="text-xl font-semibold tracking-tight">
            {day.mine.length ? t.mine : t.partDone}
          </h2>
          {day.mine.length > 0 && <p className="text-sm">{t.yoursLeft(day.mine.length)}</p>}
        </div>
        {day.mine.length ? end : <Check aria-hidden className="size-8" strokeWidth={2.5} />}
      </div>
      {day.mine.length > 0 && (
        <ul className="divide-y divide-line border-t border-line">{day.mine.map((c) => rows.row(c))}</ul>
      )}
    </section>
  )
}

/** One question for a chore suggested to this person, with its two answers. */
export interface Asking {
  ids: Set<string>
  ask: string
  notToday: string
  refuse: (id: string) => void
}

/** Chores of anyone's as tiles: the picture, which ticks it, the title, and one button to take it. */
export function UpForGrabs({ chores, rows, asking }: { chores: Chore[]; rows: Rows; asking?: Asking }) {
  const t = useMessages()
  const { household } = useSession()
  const actions = useChoreActions()
  const oneTap = useOneTap()
  const below = useBelow()
  const asked = (c: Chore) => !!asking?.ids.has(c.id)
  const room = (c: Chore) => household.areas.find((a) => a.id === c.areaId)?.name
  return (
    <Section title={t.anyones}>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[...chores.filter(asked), ...chores.filter((c) => !asked(c))].map((c) => (
          <li
            key={c.id}
            className={`flex flex-col gap-2 rounded-card bg-card p-3 ${asked(c) ? 'col-span-2 sm:col-span-3' : ''}`}
          >
            <span className="-mt-1 -ml-1">
              <PictureTick
                label={t.tick(c.title)}
                picture={pictureOf(c, room(c))}
                onClick={(e) => oneTap(e) && rows.tick(c)}
              />
            </span>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => rows.open(c)}
              className="min-h-11 flex-1 px-1 text-left"
            >
              <span className="block leading-snug font-medium break-words">{c.title}</span>
              {below(c) && <span className="block text-sm text-soft">{below(c)}</span>}
            </button>
            {asked(c) && <p className="px-1">{asking!.ask}</p>}
            <div className="flex gap-2">
              <Button
                aria-label={t.takeNamed(c.title)}
                onClick={(e) => oneTap(e) && actions.take(c)}
                className="flex-1"
              >
                {t.take}
              </Button>
              {asked(c) && (
                <Button
                  kind="quiet"
                  aria-label={`${asking!.notToday}: ${c.title}`}
                  onClick={() => asking!.refuse(c.id)}
                >
                  {asking!.notToday}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  )
}

/** The others' chores behind their faces: one tap shows whose. Nothing says who has more. */
export function EveryoneElse({ chores, rows }: { chores: Chore[]; rows: Rows }) {
  const t = useMessages()
  const { household } = useSession()
  const people = inSharedOrder(household.people).filter((p) => chores.some((c) => whose(c) === p.id))
  const [chosen, setChosen] = useState<string>()
  const who = people.find((p) => p.id === chosen) ?? people[0]
  if (!who) return null
  return (
    <Section title={t.others}>
      <div role="group" aria-label={t.others} className="-mx-5 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none]">
        {people.map((p) => (
          <FaceButton
            key={p.id}
            aria-pressed={p.id === who.id}
            onClick={() => setChosen(p.id)}
            face={<Face person={p} size="l" hidden />}
            name={p.name}
          />
        ))}
      </div>
      <CardList aria-label={who.name}>{chores.filter((c) => whose(c) === who.id).map((c) => rows.row(c))}</CardList>
    </Section>
  )
}
