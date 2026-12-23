import { Check, ChevronDown } from 'lucide-react'
import { lazy, Suspense, useState, type CSSProperties, type ReactNode } from 'react'
import { dayFor, whose } from '../household/chores'
import { inSharedOrder } from '../household/order'
import { pictureOf } from '../household/pictures'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { ChoreDrawing } from '../ui/ChorePicture'
import { Button } from '../ui/controls'
import { Face, FaceButton } from '../ui/Face'
import { CardList, Section } from '../ui/layout'
import { useFinish } from '../ui/useFinish'
import { useOneTap } from '../ui/useOneTap'
import { useBelow, type useChoreRows } from './chores'
import { useMayOpen, useSession } from './context'
import { useMood } from './mood'
import { useChoreActions } from './ticking'
import { useDayline } from './useDayline'

const PillSheet = lazy(() => import('./PillSheet'))

type Rows = ReturnType<typeof useChoreRows>

/** Whether the day has anything to say in a pill. */
export function useHasPills(now: number) {
  const { next, meal, allDay } = useDayline(now)
  return !!(next || meal || allDay.length)
}

/** The day on a phone: the next event, the meal still to come and what lasts all day, each a pill that opens it. */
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
  const { helper } = useSession()
  const mayOpen = useMayOpen()
  const { next, meal, allDay } = useDayline(now)
  /** What is open: the event or the meal with this id. */
  const [opened, setOpened] = useState<string>()
  const pills = [
    next && { ...next, above: [next.from, next.who?.name], opens: mayOpen(next.on) && next.on.event.id },
    meal && { who: meal.cook, above: [meal.name, meal.cook?.name], title: meal.dish, opens: !helper && meal.id },
    ...allDay.map((e) => ({ who: undefined, above: [], title: e.event.title, opens: mayOpen(e) && e.event.id })),
  ].filter((p) => !!p)
  return (
    <ul
      aria-label={t.theDay}
      tabIndex={0}
      className={`-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] ${className}`}
    >
      {pills.map(({ who, above, title, opens }, i) => {
        const line = above.filter(Boolean).join(' · ')
        const Pill = opens === false ? 'div' : 'button'
        return (
          <li key={i} className="flex shrink-0 snap-start">
            <Pill
              {...(opens !== false && { type: 'button', 'aria-haspopup': 'dialog', onClick: () => setOpened(opens) })}
              className={`flex min-h-15 items-center gap-2.5 rounded-[1.375rem] py-1.5 pr-4 text-left ${who ? 'pl-2' : 'bg-card pl-4'}`}
              style={who && { background: `var(--${who.hue})`, color: `var(--on-${who.hue})` }}
            >
              {who && <Face person={who} size="m" hidden />}
              <span className="flex flex-col leading-tight">
                {line && <span className="text-sm">{line} </span>}
                <span className="font-semibold">{title}</span>
              </span>
            </Pill>
          </li>
        )
      })}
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
        {opened !== undefined && (
          <Suspense>
            <PillSheet id={opened} onClose={() => setOpened(undefined)} />
          </Suspense>
        )}
      </li>
    </ul>
  )
}

/** Mine, in my colour, first: a large tile for each, and a calm place to arrive at once they are done. */
export function YoursCard({ rows, end }: { rows: Rows; end?: ReactNode }) {
  const t = useMessages()
  const { household, personId, person, today } = useSession()
  const me = person(personId)
  const day = dayFor(household, personId, today)
  const left = day.mine.length
  if (!me || (!left && !day.done.some((c) => c.personId === personId))) return null
  const colours = { background: `var(--${me.hue}-full)`, color: `var(--on-${me.hue}-full)` }
  if (!left)
    return (
      <section aria-label={t.partDone} className="arrives flex items-center gap-5 rounded-[2rem] p-5" style={colours}>
        <span className="leaps">
          <Face person={me} size="xxl" mood="happy" onFull hidden />
        </span>
        <h2 className="font-display text-3xl leading-none font-bold tracking-tight text-balance">{t.partDone}</h2>
      </section>
    )
  return (
    <section aria-label={t.mine} className="flex flex-col gap-2">
      <div className="flex min-h-11 items-center justify-between gap-3 px-1">
        <h2 className="font-display text-2xl leading-tight font-bold tracking-tight">{t.yoursLeft(left, me.name)}</h2>
        {end}
      </div>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-2.5">
        {day.mine.map((c) => (
          <Tile key={c.id} chore={c} rows={rows} colours={colours} />
        ))}
      </ul>
    </section>
  )
}

/** One of mine. The upper half, with the drawing and an empty ring, ticks it; the title opens it. */
function Tile({ chore, rows, colours }: { chore: Chore; rows: Rows; colours: CSSProperties }) {
  const t = useMessages()
  const { household } = useSession()
  const below = useBelow()(chore)
  const oneTap = useOneTap()
  const [done, finish] = useFinish(() => rows.tick(chore))
  const room = household.areas.find((a) => a.id === chore.areaId)?.name
  return (
    <li className="arrives flex flex-col rounded-[1.75rem]" style={colours}>
      <button
        type="button"
        aria-label={t.tick(chore.title)}
        onClick={(e) => oneTap(e) && finish()}
        className="flex items-start justify-between rounded-[1.75rem] p-3.5 pb-1 active:scale-97 motion-safe:transition-transform"
      >
        <span className="grid size-20 place-items-center rounded-3xl bg-white/45">
          <ChoreDrawing picture={pictureOf(chore, room)} className="size-16" />
        </span>
        <span
          className={`grid size-10 place-items-center rounded-full ${done ? 'pops bg-act text-on-act' : 'border-[2.5px] bg-white/45'}`}
        >
          {done && <Check aria-hidden className="size-6" strokeWidth={3} />}
        </span>
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => rows.open(chore)}
        className="flex min-h-18 flex-1 flex-col justify-end rounded-[1.75rem] px-4 pt-1 pb-3.5 text-left"
      >
        <span className="block font-display text-lg leading-tight font-bold break-words hyphens-auto">
          {chore.title}
        </span>
        {below && <span className="block text-sm font-medium">{below}</span>}
      </button>
    </li>
  )
}

/** One question for a chore suggested to this person, with its two answers. */
export interface Asking {
  ids: Set<string>
  ask: string
  notToday: string
  refuse: (id: string) => void
}

/** Chores of anyone's, each with one button to take it. */
export function UpForGrabs({ chores, rows, asking }: { chores: Chore[]; rows: Rows; asking?: Asking }) {
  const t = useMessages()
  const actions = useChoreActions()
  const oneTap = useOneTap()
  const asked = (c: Chore) => !!asking?.ids.has(c.id)
  const take = (c: Chore) => (
    <Button
      kind="soft"
      aria-label={t.takeNamed(c.title)}
      onClick={(e) => oneTap(e) && actions.take(c)}
      className="shrink-0"
    >
      {t.take}
    </Button>
  )
  return (
    <Section title={t.anyones}>
      <CardList>
        {[...chores.filter(asked), ...chores.filter((c) => !asked(c))].map((c) =>
          asked(c)
            ? rows.row(
                c,
                undefined,
                true,
                true,
                <div className="flex flex-wrap items-center gap-2 pr-3 pb-3 pl-17">
                  <p className="basis-full">{asking!.ask}</p>
                  {take(c)}
                  <Button
                    kind="quiet"
                    aria-label={`${asking!.notToday}: ${c.title}`}
                    onClick={() => asking!.refuse(c.id)}
                  >
                    {asking!.notToday}
                  </Button>
                </div>,
              )
            : rows.row(c, take(c)),
        )}
      </CardList>
    </Section>
  )
}

/** The others' chores behind their faces: one tap shows whose. Nothing says who has more. */
export function EveryoneElse({ chores, rows }: { chores: Chore[]; rows: Rows }) {
  const t = useMessages()
  const { household } = useSession()
  const people = inSharedOrder(household.people).filter((p) => chores.some((c) => whose(c) === p.id))
  const moodOf = useMood()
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
            face={<Face person={p} size="l" mood={moodOf(p.id)} hidden />}
            name={p.name}
          />
        ))}
      </div>
      <CardList aria-label={who.name}>{chores.filter((c) => whose(c) === who.id).map((c) => rows.row(c))}</CardList>
    </Section>
  )
}
