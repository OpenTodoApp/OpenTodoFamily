import { useLayoutEffect, useRef, useState } from 'react'
import { dayFor, doers, whose } from '../household/chores'
import { useMessages } from '../i18n'
import { Face } from '../ui/Face'
import { useSession } from './context'
import { useDayline, useNow } from './useDayline'

/** The home at a glance, for whoever passes by. Any touch or key gives the app back, and does nothing else. */
export default function Rest({ onWake }: { onWake: () => void }) {
  const t = useMessages()
  const { household, personId, today } = useSession()
  const ref = useRef<HTMLDialogElement>(null)
  const now = useNow(5000)
  const { next, allDay, meal } = useDayline(now)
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
  useLayoutEffect(() => {
    const fit = () => {
      const element = all.current!
      element.style.zoom = '1'
      for (let zoom = 0.95; zoom > 0.5 && element.scrollHeight > ref.current!.clientHeight + 1; zoom -= 0.05)
        element.style.zoom = String(zoom)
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
      className="m-0 h-dvh max-h-none w-full max-w-none cursor-pointer overflow-hidden bg-page text-ink outline-none"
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
        className={`relative flex min-h-full flex-col justify-between gap-8 p-10 landscape:grid landscape:grid-cols-2 landscape:gap-x-12 ${picture ? 'text-white [--edge:#fff] [--ink:#fff] [--soft:#fff]' : ''}`}
      >
        <div className="flex flex-col gap-10 landscape:h-full landscape:justify-between">
          <header>
            <p className="text-[7.5rem] leading-none font-semibold tracking-tighter tabular-nums">{t.clock(now)}</p>
            <p className="mt-3 text-3xl text-soft first-letter:uppercase">{t.date(today)}</p>
          </header>
          <div className="flex flex-col gap-6">
            {next && (
              <Glance above={next.from} text={next.title} end={next.who && <Face person={next.who} size="l" />} />
            )}
            {meal && (
              <Glance
                above={meal.name || t.meals}
                text={meal.dish}
                end={meal.cook && <Face person={meal.cook} size="l" />}
              />
            )}
            {allDay.length > 0 && <p className="line-clamp-2 text-xl text-soft">{allDay.join(', ')}</p>}
          </div>
        </div>
        <ul className="flex flex-col justify-center gap-5">
          {rows.length === 0 && (
            <li className="flex flex-col gap-5">
              <span className="text-3xl font-semibold text-balance">{t.empty}</span>
              <span className="flex flex-wrap gap-3 empty:hidden">
                {doers(household, today).map((p) => (
                  <Face key={p.id} person={p} size="l" />
                ))}
              </span>
            </li>
          )}
          {rows.slice(0, rows.length > 6 ? 5 : 6).map(({ p, chores }) => (
            <li key={p?.id ?? ''} className="flex items-center gap-5">
              {p ? (
                <Face person={p} size="l" />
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
                <span className="line-clamp-2 text-2xl leading-snug break-words">{chores[0].title}</span>
                {chores.length > 1 && <span className="block text-soft">{t.andMore(chores.length - 1)}</span>}
              </span>
            </li>
          ))}
          {rows.length > 6 && (
            <li className="flex gap-2 pl-1">{rows.slice(5, 11).map(({ p }) => p && <Face key={p.id} person={p} />)}</li>
          )}
        </ul>
      </div>
    </dialog>
  )
}

function Glance({ above, text, end }: { above: string; text: string; end?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-5">
      <p className="min-w-0 flex-1">
        <span className="block text-xl text-soft">{above}</span>
        <span className="line-clamp-2 text-3xl leading-tight font-semibold tracking-tight break-words">{text}</span>
      </p>
      {end}
    </div>
  )
}
