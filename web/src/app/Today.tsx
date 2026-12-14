import { Check, CookingPot } from 'lucide-react'
import { createContext, useContext, useEffect, useState } from 'react'
import { dayFor, whose } from '../household/chores'
import { daysBetween } from '../household/days'
import { dinnerOn } from '../household/dinner'
import type { Chore, Person } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { Face, FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useOneTap } from '../ui/useOneTap'
import { ChoreForm } from './ChoreForm'
import { DinnerSheet } from './DinnerSheet'
import { AreaRequests } from './Home'
import { FirstChores } from './FirstChores'
import { Gone } from './Gone'
import { useSession } from './context'

function useChoreActions() {
  const { act, personId } = useSession()
  const t = useMessages()
  const say = useSay()
  return {
    take: (c: Chore) => say(t.taken(c.title), act({ type: 'take', chore: c.id, person: personId })),
    giveBack: (c: Chore) => say(t.given(c.title), act({ type: 'giveBack', chore: c.id, person: personId })),
    tick: (c: Chore, by: string | null) =>
      say(t.ticked(c.title), act({ type: 'tick', chore: c.id, day: c.day, person: by })),
  }
}

function ChoreRow({
  chore,
  onTick,
  onOpen,
  children,
}: {
  chore: Chore
  onTick?: () => void
  onOpen: () => void
  children?: React.ReactNode
}) {
  const t = useMessages()
  const { today, shared } = useSession()
  const oneTap = useOneTapOfList()
  const days = daysBetween(chore.day, today)
  const when = days > 0 ? t.since(days, chore.day) : days < 0 ? t.on(-days, chore.day) : undefined
  return (
    <li className="flex min-h-14 items-center pr-3">
      {onTick ? (
        <button
          type="button"
          aria-label={t.tick(chore.title)}
          onClick={(e) => oneTap(e) && onTick()}
          className="group grid size-14 shrink-0 place-items-center rounded-full"
        >
          <span
            aria-hidden
            className="grid size-6 place-items-center rounded-full border-[1.5px] border-edge text-transparent group-active:border-act group-active:bg-act group-active:text-on-act"
          >
            <Check className="size-4" strokeWidth={2.5} />
          </span>
        </button>
      ) : (
        <span className="w-4 shrink-0" />
      )}
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onOpen}
        className="min-h-14 min-w-0 flex-1 rounded-xl py-2 text-left"
      >
        {/* The columns of a shared screen are narrow: a little smaller, its large letters still read from afar. */}
        <span className={`block break-words ${shared ? 'text-sm text-balance' : ''}`}>{chore.title}</span>
        {when && <span className={`block text-soft ${shared ? 'text-xs' : 'text-sm'}`}>{when}</span>}
      </button>
      {children}
    </li>
  )
}

const OneTapContext = createContext<ReturnType<typeof useOneTap>>(() => true)
const useOneTapOfList = () => useContext(OneTapContext)

function Group({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-medium text-soft">{title}</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">{children}</ul>
    </section>
  )
}

function ChoreDetails({ chore, onClose }: { chore: Chore; onClose: () => void }) {
  const t = useMessages()
  const { person, personId, household, today, shared, allowed } = useSession()
  const actions = useChoreActions()
  const [editing, setEditing] = useState(false)
  const owner = person(whose(chore))
  const area = household.areas.find((a) => a.id === chore.areaId)
  const days = daysBetween(today, chore.day)
  if (editing) return <ChoreForm chore={chore} onClose={onClose} />
  return (
    <Sheet title={chore.title} onClose={onClose}>
      <div className="flex items-center gap-3">
        {owner && <Face person={owner} hidden />}
        <p>
          {[owner?.name ?? t.anyone, area?.name, days > 0 ? t.on(days, chore.day) : undefined]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      {chore.doneMeans && (
        <div className="rounded-card bg-card p-4">
          <h3 className="mb-1 text-sm font-medium text-soft">{t.doneMeans}</h3>
          <p className="whitespace-pre-line">{chore.doneMeans}</p>
        </div>
      )}
      {!shared && days <= 0 && whose(chore) === personId && (
        <Button
          onClick={() => {
            actions.giveBack(chore)
            onClose()
          }}
        >
          {t.cannot}
        </Button>
      )}
      {!shared && days <= 0 && whose(chore) === null && (
        <Button
          kind="main"
          onClick={() => {
            actions.take(chore)
            onClose()
          }}
        >
          {t.take}
        </Button>
      )}
      {allowed('chores') && (
        <Button kind="quiet" onClick={() => setEditing(true)} className="-my-2 -ml-4 self-start">
          {t.change}
        </Button>
      )}
    </Sheet>
  )
}

/** Asks whose tick it was; left alone for ten seconds, it closes and nothing has happened. */
function WhoDidIt({ chore, onClose }: { chore: Chore; onClose: () => void }) {
  const t = useMessages()
  const { household } = useSession()
  const actions = useChoreActions()
  useEffect(() => {
    const timer = setTimeout(onClose, 10_000)
    return () => clearTimeout(timer)
  }, [onClose])
  return (
    <Sheet title={t.whoDid} onClose={onClose}>
      <p>{chore.title}</p>
      <FacePicker
        label={t.whoDid}
        people={household.people}
        onPick={(id) => {
          actions.tick(chore, id)
          onClose()
        }}
      />
      <Button
        onClick={() => {
          actions.tick(chore, null)
          onClose()
        }}
      >
        {t.someone}
      </Button>
    </Sheet>
  )
}

/** Tonight in one line. */
function Tonight() {
  const t = useMessages()
  const { household, person, shared, today } = useSession()
  const [open, setOpen] = useState(false)
  if (household.missing.includes('dinner')) return null
  const dinner = dinnerOn(household, today)
  const cook = person(dinner?.cookId)
  return (
    <section aria-label={t.dinner}>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`flex min-h-14 w-full items-center gap-3 rounded-card bg-card px-4 py-2 text-left ${shared ? 'text-lg' : ''}`}
      >
        <CookingPot aria-hidden className="size-6 shrink-0 text-soft" strokeWidth={1.75} />
        <span className={`min-w-0 flex-1 break-words ${dinner ? '' : 'text-soft'}`}>
          {dinner ? dinner.dish : t.whatsForDinner}
        </span>
        {cook && <Face person={cook} />}
      </button>
      {open && <DinnerSheet day={today} onClose={() => setOpen(false)} />}
    </section>
  )
}

export function Today() {
  const t = useMessages()
  const { household, personId, person, today, shared, allowed } = useSession()
  const actions = useChoreActions()
  const oneTap = useOneTap()
  const [open, setOpen] = useState<string>()
  const [asking, setAsking] = useState<string>()
  const [starting] = useState(household.chores.length === 0 && !household.missing.includes('chores'))
  const [stopAsking] = useState(() => () => setAsking(undefined))
  const day = dayFor(household, personId, today)
  const due = [...day.mine, ...day.anyones, ...day.others]
  const opened = household.chores.find((c) => c.id === open && !c.finished)
  const asked = household.chores.find((c) => c.id === asking && !c.finished)

  const row = (c: Chore, end?: React.ReactNode, tickable = true) => {
    const owner = whose(c)
    const onTick = () => (shared && owner === null ? setAsking(c.id) : actions.tick(c, owner ?? personId))
    return (
      <ChoreRow key={c.id} chore={c} onOpen={() => setOpen(c.id)} onTick={tickable ? onTick : undefined}>
        {end}
      </ChoreRow>
    )
  }
  const face = (c: Chore) => {
    const p = person(whose(c))
    return p && <Face person={p} />
  }
  const taker = (c: Chore) => (
    <Button
      kind="quiet"
      aria-label={t.takeNamed(c.title)}
      onClick={(e) => oneTap(e) && actions.take(c)}
      className="-mr-2 shrink-0 text-sm"
    >
      {t.take}
    </Button>
  )
  const column = (key: string, title: React.ReactNode, chores: Chore[]) => (
    <div key={key} className="w-44 shrink-0 grow basis-44 snap-start">
      <Group title={title}>{chores.map((c) => row(c))}</Group>
    </div>
  )
  const busy = household.people
    .map((p): [Person, Chore[]] => [p, due.filter((c) => whose(c) === p.id)])
    .filter(([, chores]) => chores.length > 0)

  const done = day.done.length > 0 && (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-medium text-soft">{t.done}</h2>
      <ul className="px-1">
        {day.done.map((c) => {
          const by = person(c.personId)
          return (
            <li key={`${c.choreId} ${c.day}`} className="flex min-h-10 items-center gap-3 text-soft">
              <Check aria-hidden className="size-4 shrink-0" strokeWidth={2} />
              <span className="min-w-0 flex-1 truncate">{c.title}</span>
              {by && <Face person={by} />}
            </li>
          )
        })}
      </ul>
    </section>
  )

  return (
    <OneTapContext value={oneTap}>
      <div className="flex flex-col gap-6">
        <AreaRequests />
        <Gone list="chores" />
        <Tonight />
        {starting && allowed('chores') && <FirstChores />}
        {due.length === 0 && !(starting && allowed('chores')) && (
          <p className="rounded-card bg-card p-6 text-center text-soft">{t.empty}</p>
        )}
        {shared ? (
          <div className="-mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2">
            {day.anyones.length > 0 &&
              column(
                'anyone',
                <span className="flex min-h-11 items-center text-base text-ink">{t.anyones}</span>,
                day.anyones,
              )}
            {busy.map(([p, chores]) =>
              column(
                p.id,
                <span className="flex items-center gap-3 text-base text-ink">
                  <Face person={p} size="m" hidden />
                  {p.name}
                </span>,
                chores,
              ),
            )}
          </div>
        ) : (
          // On a computer what is mine or could be is on the left, the rest beside it.
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8 lg:*:min-w-0 lg:*:flex-1 *:empty:hidden">
            <div className="flex flex-col gap-6">
              {day.mine.length > 0 && <Group title={t.mine}>{day.mine.map((c) => row(c))}</Group>}
              {day.anyones.length > 0 && <Group title={t.anyones}>{day.anyones.map((c) => row(c, taker(c)))}</Group>}
            </div>
            <div className="flex flex-col gap-6">
              {day.others.length > 0 && <Group title={t.others}>{day.others.map((c) => row(c, face(c)))}</Group>}
              {day.later.length > 0 && <Group title={t.later}>{day.later.map((c) => row(c, face(c), false))}</Group>}
              {done}
            </div>
          </div>
        )}
        {shared && done}
      </div>
      {opened && <ChoreDetails chore={opened} onClose={() => setOpen(undefined)} />}
      {asked && <WhoDidIt chore={asked} onClose={stopAsking} />}
    </OneTapContext>
  )
}
