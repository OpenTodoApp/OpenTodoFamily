import { ChevronRight, Gift } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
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
import { useFinish } from '../ui/useFinish'
import { useOneTap } from '../ui/useOneTap'
import { rested } from './AtRest'
import { useChoreActions, WhoDidIt } from './ticking'
import { useSession } from './context'
import { useMood } from './mood'
import { kitchenWords } from './kitchenWords'
import { StarMark, StarsSheet } from './Stars'
import { starWords } from './starWords'
import { useTimeLabel } from './timeFormat'

const RewardsSheet = lazy(() => import('./Rewards'))
const One = lazy(() => import('./One'))

/**
 * Today on the shared screen, for those who use it most: people without a phone of their own.
 * What anyone can take first, then one large column for each person with chores left, in the home's order; a tap on a face goes through
 * theirs one at a time. The whole row is the tick.
 */
export default function SharedToday({ requests: cards }: { requests: React.ReactNode }) {
  const timeLabel = useTimeLabel()
  const m = useMessages()
  const t = { ...m, ...kitchenWords(m.lang) }
  const { household, personId, today, store } = useSession()
  const actions = useChoreActions()
  const moodOf = useMood()
  const [single, setSingle] = useState<string>()
  const [asking, setAsking] = useState<string>()
  const [requests, setRequests] = useState(false)
  const [stars, setStars] = useState(false)
  /** Whose rewards are open. */
  const [rewards, setRewards] = useState<string>()
  const day = dayFor(household, personId, today)
  const due = [...day.mine, ...day.anyones, ...day.others]
  const people = inSharedOrder(household.people)
  const busy = people
    .map((p): [Person, Chore[]] => [p, due.filter((c) => whose(c) === p.id)])
    .filter(([, chores]) => chores.length > 0)
  // Whoever finishes keeps their place while someone is in front of the screen, so that no other column moves under a
  // finger. Once it rests, their face joins the row of those who are done.
  const ids = busy.map(([p]) => p.id).join()
  const [kept, setKept] = useState({ today, ids: [] as string[] })
  const before = kept.today === today ? kept.ids : []
  if (kept.today !== today || busy.some(([p]) => !before.includes(p.id)))
    setKept({ today, ids: [...new Set([...before, ...busy.map(([p]) => p.id)])] })
  useEffect(() => {
    const clear = () => setKept({ today, ids: ids ? ids.split(',') : [] })
    addEventListener(rested, clear)
    return () => removeEventListener(rested, clear)
  }, [today, ids])
  const columns = busy.length
    ? people
        .filter((p) => before.includes(p.id) || busy.some(([b]) => b.id === p.id))
        .map((p): [Person, Chore[]] => [p, busy.find(([b]) => b.id === p.id)?.[1] ?? []])
    : []
  const finished = doers(household, today).filter((p) => !columns.some(([c]) => c.id === p.id))
  const waiting = household.areas.filter((a) => a.passing)
  const asked = household.chores.find((c) => c.id === (asking && store.idNow(asking)) && !c.finished)
  const roomOf = (c: Chore) => household.areas.find((a) => a.id === c.areaId)?.name
  /** When a ride is, and the room: what tells the chore apart besides its title. */
  const below = (c: Chore) => {
    const event = eventFor(household, c)
    const time = event && rideAt(event, c.ride!.way).time
    return [time && timeLabel(time), roomOf(c)].filter(Boolean).join(' · ')
  }

  const column = (key: string, head: React.ReactNode, chores: Chore[], hue?: Hue) => (
    <section key={key} aria-labelledby={`col-${key}`} className="flex flex-col overflow-hidden rounded-card bg-card">
      {head}
      <ul className="divide-y divide-line empty:hidden">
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
      {(columns.length > 0 || day.anyones.length > 0) && (
        <div className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] items-start gap-4">
          {day.anyones.length > 0 &&
            column(
              'anyone',
              <h2
                id="col-anyone"
                className="flex min-h-16 items-center border-b border-line px-3 py-2.5 font-display text-2xl font-bold"
              >
                {t.anyones}
              </h2>,
              day.anyones,
            )}
          {columns.map(([p, chores]) => {
            const Head = chores.length ? 'button' : 'div'
            return column(
              p.id,
              <div
                className="flex items-center"
                style={{ background: `var(--${p.hue}-full)`, color: `var(--on-${p.hue}-full)` }}
              >
                <Head
                  {...(chores.length && { type: 'button', onClick: () => setSingle(p.id) })}
                  className="flex min-h-16 min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left"
                >
                  <Face person={p} size="l" mood={moodOf(p.id)} onFull hidden />
                  <span className="min-w-0 flex-1">
                    <span id={`col-${p.id}`} className="block truncate font-display text-2xl leading-tight font-bold">
                      {p.name}
                    </span>
                    <span className="block text-sm">{chores.length ? t.choresLeft(chores.length) : t.allDone}</span>
                    {chores.length > 0 && <span className="sr-only">, {t.oneAtATime}</span>}
                  </span>
                </Head>
                {household.stars && household.rewards && (
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    aria-label={starWords(t.lang).rewardsOf(p.name)}
                    onClick={() => setRewards(p.id)}
                    className="mr-2 grid size-12 shrink-0 place-items-center rounded-2xl bg-white/70 text-[#17191c]"
                  >
                    <Gift aria-hidden className="size-6" strokeWidth={1.75} />
                  </button>
                )}
              </div>,
              chores,
              p.hue,
            )
          })}
        </div>
      )}
      {(finished.length > 0 || waiting.length > 0 || household.stars) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card bg-card px-4 py-2">
          {finished.length > 0 && (
            <p className="flex min-h-12 items-center gap-3">
              <span className="text-soft">{t.allDoneToday}</span>
              {finished.map((p) => (
                <Face key={p.id} person={p} size="m" mood={moodOf(p.id)} />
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
              {household.stars.name ?? starWords(t.lang).stars}
              <ChevronRight aria-hidden className="size-5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      )}
      {stars && !rewards && <StarsSheet onClose={() => setStars(false)} onRewards={setRewards} />}
      {rewards && (
        <Suspense>
          <RewardsSheet who={rewards} onClose={() => setRewards(undefined)} />
        </Suspense>
      )}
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
  const [done, finish] = useFinish(onTick, whose(chore) === null, 400)
  return (
    <li>
      <button
        type="button"
        aria-pressed={done}
        onClick={(e) => oneTap(e) && finish()}
        className="flex min-h-16 w-full items-center gap-2.5 px-3 py-2 text-left"
      >
        <span className={done ? 'pops' : ''}>
          <ChorePicture picture={pictureOf(chore, room)} hue={hue} done={done} />
        </span>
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
