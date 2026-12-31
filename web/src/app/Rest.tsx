import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { eventsOn } from '../household/calendars'
import { dayFor, doers, whose } from '../household/chores'
import { addDays } from '../household/days'
import { eventOf } from '../household/drawnEvents'
import { useMessages } from '../i18n'
import { DishDrawing } from '../ui/DishDrawing'
import { Drawing } from '../ui/Drawing'
import { Face } from '../ui/Face'
import { useSession } from './context'
import { House, isEvening } from './LitHouse'
import { useMood } from './mood'
import { clockFormatter, useTimeFormat, useTimeLabel } from './timeFormat'
import { useDayline, useNow } from './useDayline'

/** The home at a glance, for whoever passes by. Any touch or key gives the app back, and does nothing else. */
export default function Rest({ onWake }: { onWake: () => void }) {
  const t = useMessages()
  const format = useTimeFormat()
  const timeLabel = useTimeLabel()
  const { household, person, personId, today } = useSession()
  const mood = useMood()
  const ref = useRef<HTMLDialogElement>(null)
  const now = useNow(5000)
  const clock = clockFormatter(t.lang, format).formatToParts(now)
  const { next, allDay, meal } = useDayline(now)
  // After supper the day that comes says more than the one that ends.
  const evening = new Date(now).getHours() >= 20
  const tomorrow = evening ? eventsOn(household, addDays(today, 1)).slice(0, 3) : []
  const [lost, setLost] = useState<string>()
  const picture = household.picture !== lost && household.picture
  const day = dayFor(household, personId, today)
  const due = [...day.mine, ...day.anyones, ...day.others]
  const rows = [undefined, ...household.people]
    .map((p) => ({ p, chores: due.filter((c) => whose(c) === (p?.id ?? null)) }))
    .filter((r) => r.chores.length > 0)
  useLayoutEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])
  // A full home on a small tablet: everything gets as much smaller as it takes to be seen.
  const all = useRef<HTMLDivElement>(null)
  const cards = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const fit = () => {
      const tooTall = () => all.current!.getBoundingClientRect().height > ref.current!.clientHeight + 1
      // The hour and the house stay large as long as the cards alone can make room.
      const shrink = (part: HTMLElement, least: number) => {
        part.style.zoom = '1'
        for (let zoom = 0.95; zoom >= least && tooTall(); zoom -= 0.05) part.style.zoom = String(zoom)
      }
      all.current!.style.zoom = '1'
      shrink(cards.current!, 0.65)
      shrink(all.current!, 0.5)
    }
    fit()
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  })
  // The same pixels lit all day can stay visible on some screens.
  const minute = Math.floor(now / 60_000)
  const shift = { transform: `translate(${(minute % 5) * 3 - 6}px, ${(Math.floor(minute / 5) % 5) * 3 - 6}px)` }
  return (
    <dialog
      ref={ref}
      aria-label={t.atRest}
      onCancel={(e) => {
        e.preventDefault()
        onWake()
      }}
      onKeyDown={(e) => {
        e.preventDefault()
        onWake()
      }}
      // The click and not the first contact, so that nothing below gets the rest of the touch.
      onClick={onWake}
      data-evening={isEvening(now) || undefined}
      data-late={evening || undefined}
      className={`m-0 h-dvh max-h-none w-full max-w-none cursor-pointer overflow-hidden text-ink outline-none ${picture ? 'bg-page' : 'scene bg-(--sky)'}`}
    >
      {picture && (
        <>
          <img src={picture} alt="" onError={() => setLost(picture)} className="fixed inset-0 size-full object-cover" />
          <div className="fixed inset-0 bg-black/55" />
        </>
      )}
      <div
        ref={all}
        style={shift}
        className="relative flex min-h-full flex-col justify-between gap-8 p-10 landscape:grid landscape:grid-cols-[auto_minmax(0,1fr)] landscape:gap-x-12"
      >
        <div className="flex flex-col justify-between gap-8 landscape:h-full">
          <header className={picture ? 'text-white' : 'over-house'}>
            <p className="font-display text-[8.5rem] leading-[0.85] font-bold tracking-tighter whitespace-nowrap tabular-nums">
              {clock.map(({ type, value }) =>
                type === 'dayPeriod' ? (
                  <span key={type} className="text-4xl tracking-normal">
                    {value}
                  </span>
                ) : (
                  value
                ),
              )}
            </p>
            <p className="mt-5 font-display text-3xl font-bold first-letter:uppercase">{t.date(today)}</p>
          </header>
          {!picture && (
            <div
              aria-hidden
              className="relative mx-auto h-[250px] w-[390px] shrink-0 origin-bottom landscape:-mb-4 landscape:lg:scale-130"
            >
              <House>
                <rect x="-1600" y="244" width="4000" height="1200" fill="var(--hill)" />
              </House>
            </div>
          )}
        </div>
        <div ref={cards} className="relative flex flex-col justify-center gap-4">
          {(next || meal || allDay.length > 0) && !evening && (
            <div className={`flex flex-col gap-5 ${card}`}>
              {next && (
                <Glance
                  drawing={<Drawing name={`event-${eventOf(next.title)}`} className="size-16 shrink-0" />}
                  above={next.from}
                  text={next.title}
                  end={next.who && <Face person={next.who} size="l" />}
                />
              )}
              {meal && (
                <Glance
                  drawing={<DishDrawing dish={meal.dish} className="size-16 shrink-0" />}
                  above={meal.name || t.meals}
                  text={meal.dish}
                  end={meal.cook && <Face person={meal.cook} size="l" />}
                />
              )}
              {allDay.length > 0 && (
                <p className="line-clamp-2 text-xl text-soft">{allDay.map((e) => e.event.title).join(', ')}</p>
              )}
            </div>
          )}
          <ul className={`flex flex-col gap-4 ${card}`}>
            {rows.length === 0 && (
              <li className="flex flex-col gap-5">
                <span className="font-display text-3xl font-bold text-balance">{t.empty}</span>
                <span className="flex flex-wrap gap-3 empty:hidden">
                  {doers(household, today).map((p) => (
                    <Face key={p.id} person={p} size="l" mood={mood(p.id)} />
                  ))}
                </span>
              </li>
            )}
            {rows.slice(0, rows.length > 6 ? 5 : 6).map(({ p, chores }) => (
              <li key={p?.id ?? ''} className="flex items-center gap-4">
                {p ? (
                  <Face person={p} size="l" mood={mood(p.id)} />
                ) : (
                  <span
                    aria-hidden
                    className="grid size-14 shrink-0 place-items-center rounded-full border border-dashed border-edge text-2xl text-soft"
                  >
                    ?
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  {!p && <span className="block text-soft">{t.anyones}</span>}
                  <span className="line-clamp-2 text-2xl leading-snug font-medium break-words">{chores[0].title}</span>
                </span>
                {chores.length > 1 && <span className="shrink-0 text-soft">{t.andMore(chores.length - 1)}</span>}
              </li>
            ))}
            {rows.length > 6 && (
              <li className="flex gap-2 pl-1">
                {rows.slice(5, 11).map(({ p }) => p && <Face key={p.id} person={p} mood={mood(p.id)} />)}
              </li>
            )}
          </ul>
          {evening && tomorrow.length > 0 && (
            <section aria-label={t.tomorrow} className={`flex flex-col gap-5 ${card}`}>
              <p className="font-display text-2xl font-bold">{t.tomorrow}</p>
              {tomorrow.map(({ event, from, personId, people }) => {
                const who = person(people[0] ?? personId)
                return (
                  <Glance
                    key={event.id}
                    drawing={<Drawing name={`event-${eventOf(event.title)}`} className="size-14 shrink-0" />}
                    above={from ? timeLabel(from) : t.allDay}
                    text={event.title}
                    end={who && <Face person={who} size="l" />}
                  />
                )
              })}
            </section>
          )}
        </div>
      </div>
    </dialog>
  )
}

const card = 'rounded-[2rem] bg-page/95 p-6'

function Glance({ drawing, above, text, end }: { drawing: ReactNode; above: string; text: string; end?: ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      {drawing}
      <p className="min-w-0 flex-1">
        <span className="block text-xl text-soft">{above}</span>
        <span className="line-clamp-2 font-display text-3xl leading-tight font-bold tracking-tight break-words">
          {text}
        </span>
      </p>
      {end}
    </div>
  )
}
