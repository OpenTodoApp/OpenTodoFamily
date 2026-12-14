import { createContext, useContext, useState } from 'react'
import { whose } from '../household/chores'
import { daysBetween } from '../household/days'
import { inOrder } from '../household/turns'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { Face } from '../ui/Face'
import { Tick } from '../ui/Tick'
import { useOneTap } from '../ui/useOneTap'
import { ChoreForm } from './ChoreForm'
import { useSession } from './context'
import { useChoreActions, WhoDidIt } from './ticking'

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
  const { household, today, shared } = useSession()
  const oneTap = useOneTapOfList()
  const days = daysBetween(chore.day, today)
  const when = days > 0 ? t.since(days, chore.day) : days < 0 ? t.on(-days, chore.day) : undefined
  const below = [household.areas.find((a) => a.id === chore.areaId)?.name, when].filter(Boolean).join(' · ')
  return (
    <li className="flex min-h-14 items-center pr-3">
      {onTick ? (
        <Tick label={t.tick(chore.title)} onClick={(e) => oneTap(e) && onTick()} />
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
        <span className={`block break-words ${shared ? 'text-sm text-balance hyphens-auto' : ''}`}>{chore.title}</span>
        {below && <span className={`block text-soft ${shared ? 'text-xs' : 'text-sm'}`}>{below}</span>}
      </button>
      {children}
    </li>
  )
}

const OneTapContext = createContext<ReturnType<typeof useOneTap>>(() => true)
const useOneTapOfList = () => useContext(OneTapContext)

export function Group({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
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
      {chore.turns && (
        <p className="-mt-3 text-soft">
          {t.nextTurns(
            inOrder(chore)
              .slice(1)
              .flatMap((id) => person(id)?.name ?? []),
          )}
        </p>
      )}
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

/** Rows of chores that can be ticked, taken and opened, and the sheets that belong to them. */
export function useChoreRows() {
  const t = useMessages()
  const { household, personId, person, shared, store } = useSession()
  const actions = useChoreActions()
  const oneTap = useOneTap()
  const [open, setOpen] = useState<string>()
  const [asking, setAsking] = useState<string>()
  const [stopAsking] = useState(() => () => setAsking(undefined))
  const opened = household.chores.find((c) => c.id === (open && store.idNow(open)) && !c.finished)
  const asked = household.chores.find((c) => c.id === (asking && store.idNow(asking)) && !c.finished)
  return {
    row: (c: Chore, end?: React.ReactNode, tickable = true) => {
      const owner = whose(c)
      const onTick = () => (shared && owner === null ? setAsking(c.id) : actions.tick(c, owner ?? personId))
      return (
        <ChoreRow key={c.id} chore={c} onOpen={() => setOpen(c.id)} onTick={tickable ? onTick : undefined}>
          {end}
        </ChoreRow>
      )
    },
    face: (c: Chore) => {
      const p = person(whose(c))
      return p && <Face person={p} />
    },
    taker: (c: Chore) => (
      <Button
        kind="quiet"
        aria-label={t.takeNamed(c.title)}
        onClick={(e) => oneTap(e) && actions.take(c)}
        className="-mr-2 shrink-0 text-sm"
      >
        {t.take}
      </Button>
    ),
    /** Goes around everything that has such rows. */
    around: (children: React.ReactNode) => (
      <OneTapContext value={oneTap}>
        {children}
        {opened && <ChoreDetails chore={opened} onClose={() => setOpen(undefined)} />}
        {asked && <WhoDidIt chore={asked} onClose={stopAsking} />}
      </OneTapContext>
    ),
  }
}
