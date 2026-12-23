import { createContext, lazy, Suspense, useContext, useState } from 'react'
import { whose } from '../household/chores'
import { daysBetween } from '../household/days'
import { eventFor } from '../household/calendars'
import { rideAt } from '../household/rides'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Face } from '../ui/Face'
import { CardList, Section } from '../ui/layout'
import { pictureOf } from '../household/pictures'
import { ChorePicture } from '../ui/ChorePicture'
import { PictureTick } from '../ui/Tick'
import { useOneTap } from '../ui/useOneTap'
import { useSession } from './context'
import { useChoreActions, WhoDidIt } from './ticking'

const ChoreSheet = lazy(() => import('./ChoreSheet'))

function ChoreRow({
  chore,
  onTick,
  onOpen,
  dated,
  asks,
  under,
  children,
}: {
  chore: Chore
  dated: boolean
  /** Under the whole row, such as a question with its answers. */
  under?: React.ReactNode
  onTick?: () => void
  /** A tick asks who did it first. */
  asks: boolean
  onOpen: () => void
  children?: React.ReactNode
}) {
  const t = useMessages()
  const { household, shared, person } = useSession()
  const oneTap = useOneTapOfList()
  const [done, setDone] = useState(false)
  /** The filled circle is seen for a moment before the row goes. */
  const finish = () => {
    if (done) return
    if (asks || matchMedia('(prefers-reduced-motion: reduce)').matches) return onTick!()
    setDone(true)
    setTimeout(() => {
      onTick!()
      setDone(false) // a chore that stays, as when the server refuses
    }, 260)
  }
  const room = household.areas.find((a) => a.id === chore.areaId)?.name
  const below = useBelow()(chore, dated)
  const picture = pictureOf(chore, room)
  const line = (
    <div className="flex min-h-14 items-center pr-3">
      {onTick ? (
        <PictureTick
          label={t.tick(chore.title)}
          picture={picture}
          hue={person(whose(chore))?.hue}
          done={done}
          onClick={(e) => oneTap(e) && finish()}
        />
      ) : picture ? (
        <span aria-hidden className="grid size-14 shrink-0 place-items-center">
          <ChorePicture picture={picture} hue={person(whose(chore))?.hue} />
        </span>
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
    </div>
  )
  return (
    <li>
      {line}
      {under}
    </li>
  )
}

/** What tells a chore apart besides its title: when a ride is, its room, and on which day when it is not today. */
export function useBelow() {
  const t = useMessages()
  const { household, today } = useSession()
  return (chore: Chore, dated = true) => {
    const days = daysBetween(chore.day, today)
    const when = !dated
      ? undefined
      : days > 0
        ? t.since(days, chore.day)
        : days < 0
          ? t.on(-days, chore.day)
          : undefined
    const event = eventFor(household, chore)
    const room = household.areas.find((a) => a.id === chore.areaId)?.name
    return [event && rideAt(event, chore.ride!.way).time, room, when].filter(Boolean).join(' · ')
  }
}

const OneTapContext = createContext<ReturnType<typeof useOneTap>>(() => true)
const useOneTapOfList = () => useContext(OneTapContext)

export function Group({
  title,
  end,
  children,
}: {
  title: React.ReactNode
  /** Beside the title. */
  end?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Section title={title} action={end || undefined}>
      <CardList>{children}</CardList>
    </Section>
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
    /** `dated` says on which day it is, unless what is around it does. */
    row: (c: Chore, end?: React.ReactNode, tickable = true, dated = true, under?: React.ReactNode) => {
      const owner = whose(c)
      const asks = shared && owner === null
      const onTick = () => (asks ? setAsking(c.id) : actions.tick(c, owner ?? personId))
      return (
        <ChoreRow
          key={c.id}
          chore={c}
          dated={dated}
          asks={asks}
          onOpen={() => setOpen(c.id)}
          onTick={tickable ? onTick : undefined}
          under={under}
        >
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
    /** Opens a chore's sheet, for what shows a chore other than as a row. */
    open: (c: Chore) => setOpen(c.id),
    /** A sheet is open. */
    sheetOpen: !!opened,
    take: actions.take,
    /** Ticks a chore as a row would. */
    tick: (c: Chore) => (shared && whose(c) === null ? setAsking(c.id) : actions.tick(c, whose(c) ?? personId)),
    /** Goes around everything that has such rows. */
    around: (children: React.ReactNode) => (
      <OneTapContext value={oneTap}>
        {children}
        {opened && (
          <Suspense>
            <ChoreSheet chore={opened} onClose={() => setOpen(undefined)} />
          </Suspense>
        )}
        {asked && <WhoDidIt chore={asked} onClose={stopAsking} />}
      </OneTapContext>
    ),
  }
}
