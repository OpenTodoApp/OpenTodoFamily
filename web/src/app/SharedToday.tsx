import { ChevronRight } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { eventFor } from '../household/calendars'
import { dayFor, doers, whose } from '../household/chores'
import { inSharedOrder } from '../household/order'
import { rideAt } from '../household/rides'
import { pictureOf } from '../household/pictures'
import type { Chore, Hue, Person } from '../household/types'
import { useMessages } from '../i18n'
import { ChorePicture } from '../ui/ChorePicture'
import { Sheet } from '../ui/controls'
import { Face } from '../ui/Face'
import { useOneTap } from '../ui/useOneTap'
import { useChoreActions, WhoDidIt } from './ticking'
import { useSession } from './context'
import { kitchenWords } from './kitchenWords'
import { StarMark, StarsSheet, starWords } from './Stars'

const One = lazy(() => import('./One'))

/**
 * Today on the shared screen, for those who use it most: people without a phone of their own.
 * One large column for each person with chores left, in the home's order; a tap on a face goes through
 * theirs one at a time. The whole row is the tick.
 */
export default function SharedToday({ requests: cards }: { requests: React.ReactNode }) {
  const m = useMessages()
  const t = { ...m, ...kitchenWords(m.lang) }
  const { household, personId, today, store } = useSession()
  const actions = useChoreActions()
  const [single, setSingle] = useState<string>()
  const [asking, setAsking] = useState<string>()
  const [requests, setRequests] = useState(false)
  const [stars, setStars] = useState(false)
  const day = dayFor(household, personId, today)
  const due = [...day.mine, ...day.anyones, ...day.others]
  const people = inSharedOrder(household.people)
  const busy = people
    .map((p): [Person, Chore[]] => [p, due.filter((c) => whose(c) === p.id)])
    .filter(([, chores]) => chores.length > 0)
  const finished = doers(household, today).filter((p) => !busy.some(([b]) => b.id === p.id))
  const waiting = household.areas.filter((a) => a.passing)
  const asked = household.chores.find((c) => c.id === (asking && store.idNow(asking)) && !c.finished)
  const roomOf = (c: Chore) => household.areas.find((a) => a.id === c.areaId)?.name
  /** When a ride is, and the room: what tells the chore apart besides its title. */
  const below = (c: Chore) => {
    const event = eventFor(household, c)
    return [event && rideAt(event, c.ride!.way).time, roomOf(c)].filter(Boolean).join(' · ')
  }

  const column = (key: string, head: React.ReactNode, chores: Chore[], hue?: Hue) => (
    <section key={key} aria-labelledby={`col-${key}`} className="flex flex-col overflow-hidden rounded-card bg-card">
      {head}
      <ul className="divide-y divide-line">
        {chores.map((c) => (
          <BigRow
            key={c.id}
            chore={c}
            room={roomOf(c)}
            below={below(c)}
            hue={hue}
            onTick={() => (whose(c) === null ? setAsking(c.id) : actions.tick(c, whose(c)))}
          />
        ))}
      </ul>
    </section>
  )

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {busy.length > 0 && (
        <div className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] items-start gap-4">
          {busy.map(([p, chores]) =>
            column(
              p.id,
              <button
                type="button"
                onClick={() => setSingle(p.id)}
                className="flex min-h-16 items-center gap-2.5 px-3 py-2.5 text-left"
                style={{ background: `var(--${p.hue})`, color: `var(--on-${p.hue})` }}
              >
                <span className="rounded-full bg-card ring-2 ring-card">
                  <Face person={p} size="m" hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span id={`col-${p.id}`} className="block truncate text-xl font-semibold">
                    {p.name}
                  </span>
                  <span className="block text-sm">{t.choresLeft(chores.length)}</span>
                  <span className="sr-only">, {t.oneAtATime}</span>
                </span>
              </button>,
              chores,
              p.hue,
            ),
          )}
        </div>
      )}
      {day.anyones.length > 0 && (
        <section aria-labelledby="col-anyone" className="overflow-hidden rounded-card bg-card">
          <h2 id="col-anyone" className="flex min-h-14 items-center px-3 pt-2 text-xl font-semibold">
            {t.anyones}
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] border-t border-line">
            {day.anyones.map((c) => (
              <BigRow key={c.id} chore={c} room={roomOf(c)} below={below(c)} onTick={() => setAsking(c.id)} />
            ))}
          </ul>
        </section>
      )}
      {(finished.length > 0 || waiting.length > 0 || household.stars) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card bg-card px-4 py-2">
          {finished.length > 0 && (
            <p className="flex min-h-12 items-center gap-3">
              <span className="text-soft">{t.allDoneToday}</span>
              {finished.map((p) => (
                <Face key={p.id} person={p} size="m" />
              ))}
            </p>
          )}
          {waiting.length > 0 && (
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setRequests(true)}
              className={`flex min-h-12 items-center gap-2 font-medium text-link ${finished.length ? 'ml-auto' : ''}`}
            >
              {t.requestsFor(
                waiting.length,
                [...new Set(waiting.map((a) => a.passing!.to))].map(
                  (id) => household.people.find((p) => p.id === id)?.name ?? '',
                ),
              )}
              <ChevronRight aria-hidden className="size-5" strokeWidth={1.75} />
            </button>
          )}
          {household.stars && (
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setStars(true)}
              className={`flex min-h-12 items-center gap-2 font-medium text-link ${waiting.length ? '' : 'ml-auto'}`}
            >
              <StarMark />
              {starWords(t.lang).stars}
              <ChevronRight aria-hidden className="size-5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      )}
      {stars && <StarsSheet onClose={() => setStars(false)} />}
      {requests && waiting.length > 0 && (
        <Sheet title={t.requests} onClose={() => setRequests(false)}>
          {cards}
        </Sheet>
      )}
      {asked && <WhoDidIt chore={asked} onClose={() => setAsking(undefined)} />}
      {single && (
        <Suspense>
          <One who={single} onClose={() => setSingle(undefined)} />
        </Suspense>
      )}
    </div>
  )
}

/** A chore as a large button: its picture, its title, its room. A tap ticks it, and the picture becomes a tick. */
function BigRow({
  chore,
  room,
  below,
  hue,
  onTick,
}: {
  chore: Chore
  room?: string
  below: string
  hue?: Hue
  onTick: () => void
}) {
  const m = useMessages()
  const t = { ...m, ...kitchenWords(m.lang) }
  const oneTap = useOneTap()
  const [done, setDone] = useState(false)
  return (
    <li>
      <button
        type="button"
        aria-pressed={done}
        onClick={(e) => {
          if (!oneTap(e) || done) return
          if (whose(chore) === null || matchMedia('(prefers-reduced-motion: reduce)').matches) return onTick()
          setDone(true)
          setTimeout(() => {
            onTick()
            setDone(false) // a chore that stays, as when the server refuses
          }, 400)
        }}
        className="flex min-h-16 w-full items-center gap-2.5 px-3 py-2 text-left"
      >
        <ChorePicture picture={pictureOf(chore, room)} hue={hue} done={done} />
        <span className="min-w-0 flex-1">
          <span className="sr-only">{t.tick('')}</span>
          <span
            className={`block leading-snug font-medium text-pretty break-words ${done ? 'text-soft line-through' : ''}`}
          >
            {chore.title}
          </span>
          {below && <span className="block text-sm text-soft">{below}</span>}
        </span>
      </button>
    </li>
  )
}
