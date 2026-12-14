import { ArrowRightLeft, ChevronLeft, ChevronRight, Copy, Ellipsis, Eraser, Plus, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { addDays, daysBetween } from '../household/days'
import {
  againIn,
  clearDays,
  copyDays,
  mealOn,
  mealsOf,
  swapDays,
  week,
  weeksAhead,
  weeksBack,
  type MealChange,
} from '../household/meals'
import type { Day, Household, Meal } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { Face } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { MealSheet } from './MealSheet'

const capital = (text: string) => text[0].toUpperCase() + text.slice(1)

/** Today, tomorrow, or the day with its date: a weekday alone could be one of any week. */
function useNameOf() {
  const t = useMessages()
  const { today } = useSession()
  return (day: Day) => {
    const days = daysBetween(today, day)
    return days === 0 ? t.today : days === 1 ? t.tomorrow : capital(t.date(day))
  }
}

/** Changes many meals as one, and says so with one Undo. */
function useMany() {
  const { act } = useSession()
  const say = useSay()
  const t = useMessages()
  return (meals: MealChange[], text: string) => {
    const undo = meals.length ? act({ type: 'setMeals', meals }) : undefined
    say(undo ? text : t.nothingFree, undo)
  }
}

/** A week with every meal in it. Those before the last one are asked for, and stay while the page is open. */
function useWeek(away: number): { from?: Household; failed: boolean; retry: () => void } {
  const { household, today, weekOfMeals } = useSession()
  const monday = week(today, away)[0]
  const old = away < -1 && !!weekOfMeals
  const [got, setGot] = useState<Record<Day, Meal[] | 'failed'>>({})
  const there = got[monday]
  useEffect(() => {
    if (!old || there) return
    let left = false
    weekOfMeals(monday).then(
      (meals) => !left && setGot((g) => ({ ...g, [monday]: meals })),
      () => !left && setGot((g) => ({ ...g, [monday]: 'failed' })),
    )
    return () => {
      left = true
    }
  }, [old, there, monday, weekOfMeals])
  if (!old) return { from: household, failed: false, retry: () => {} }
  return {
    from: Array.isArray(there) ? { ...household, meals: there } : undefined,
    failed: there === 'failed',
    retry: () => setGot(({ [monday]: _, ...g }) => g),
  }
}

type Open =
  | { sheet: 'meal'; day: Day; mealtime: string; among?: { id: string; name: string }[] }
  | { sheet: 'day' | 'move' | 'copy'; day: Day }
  | { sheet: 'week' }

/** `views` leads to the recipes; it stands beside the week where there is room. */
export function Week({ views }: { views: ReactNode }) {
  const t = useMessages()
  const { household, today, shared } = useSession()
  const many = useMany()
  const [away, setAway] = useState(0)
  const [open, setOpen] = useState<Open>()
  const { from, failed, retry } = useWeek(away)
  const days = week(today, away)
  const over = away < 0
  const planned = from ? clearDays(from, days).length : 0
  const close = () => setOpen(undefined)
  // What has no mealtime needs a place only when there is something.
  const columns = household.mealtimes.map(({ id, name }) => ({ id, name }))
  if (!columns.length || (from && days.some((d) => mealOn(from, d, '')))) columns.push({ id: '', name: t.noSection })
  const table = columns.length <= 5
  const to = over ? againIn(today) : away + 1
  const copyWeek = () => {
    const pairs = days.map((d, i) => ({ from: d, to: week(today, to)[i] })).filter((p) => p.to >= today)
    const meals = copyDays(household, from!, pairs)
    many(meals, t.mealsCopied(meals.length))
    setAway(to)
    close()
  }
  return (
    <section aria-label={t.weekAway(away)} className="flex flex-col gap-4">
      <div className="flex min-h-11 flex-wrap items-center gap-y-4">
        {views}
        <h2 aria-live="polite" className="min-w-0 flex-1 px-1 text-lg leading-snug font-semibold">
          {t.weekAway(away)}
          <span className="block text-sm font-normal text-soft">{t.dates(days[0], days[6])}</span>
        </h2>
        {away !== 0 && (
          <Button kind="quiet" onClick={() => setAway(0)}>
            {t.backToNow}
          </Button>
        )}
        <Round label={t.weekBefore} disabled={away <= -weeksBack} onClick={() => setAway(away - 1)}>
          <ChevronLeft aria-hidden className="size-5" strokeWidth={1.75} />
        </Round>
        <Round label={t.weekAfter} disabled={away >= weeksAhead} onClick={() => setAway(away + 1)}>
          <ChevronRight aria-hidden className="size-5" strokeWidth={1.75} />
        </Round>
        {!over && (
          <Round label={t.moreOnWeek} disabled={!planned} onClick={() => setOpen({ sheet: 'week' })}>
            <Ellipsis aria-hidden className="size-5" strokeWidth={1.75} />
          </Round>
        )}
      </div>
      {failed && (
        <div className="flex flex-col items-center gap-3 rounded-card bg-card p-6 text-center text-soft">
          {t.noOldWeek}
          <Button onClick={retry}>{t.tryAgain}</Button>
        </div>
      )}
      {from && over && !planned && (
        <p className="rounded-card bg-card p-6 text-center text-soft">{t.nothingThatWeek}</p>
      )}
      {from && (!over || planned > 0) && (
        <div
          className={`divide-y divide-line overflow-hidden rounded-card bg-card ${shared ? `text-lg ${table ? '@2xl:text-base' : ''}` : ''}`}
          style={{ '--meals': `5.75rem repeat(${columns.length}, minmax(0, 1fr)) 2.75rem` } as CSSProperties}
        >
          {table && (
            <div aria-hidden className={`hidden min-h-11 items-center text-sm text-soft ${row}`}>
              <span />
              {columns.map((m) => (
                <span key={m.id} className="px-2 break-words">
                  {m.name}
                </span>
              ))}
            </div>
          )}
          {days.map((day) => (
            <DayRow key={day} day={day} from={from} columns={columns} table={table} fixed={over} onOpen={setOpen} />
          ))}
        </div>
      )}
      {over && planned > 0 && (
        <Button kind="main" onClick={copyWeek} className="flex items-center justify-center gap-2 sm:self-start">
          <RotateCcw aria-hidden className="size-5" strokeWidth={1.75} />
          {t.planAgain}
        </Button>
      )}
      {open?.sheet === 'meal' && (
        <MealSheet
          day={open.day}
          mealtime={open.mealtime}
          among={open.among}
          onAnother={(mealtime) => setOpen({ ...open, mealtime })}
          onClose={close}
        />
      )}
      {open?.sheet === 'week' && (
        <Sheet title={t.weekAway(away)} onClose={close}>
          <Choices>
            {away < weeksAhead && <Choice icon={<Copy {...small} />} text={t.copyToNext} onClick={copyWeek} />}
            <Choice
              icon={<Eraser {...small} />}
              text={away ? t.clearWeek : t.clearFromToday}
              onClick={() => {
                const meals = clearDays(household, days.filter((d) => d >= today)) // prettier-ignore
                many(meals, t.cleared(t.weekAway(away)))
                close()
              }}
            />
          </Choices>
        </Sheet>
      )}
      {from && (open?.sheet === 'day' || open?.sheet === 'move' || open?.sheet === 'copy') && (
        <DaySheet {...open} from={from} fixed={over} onOpen={setOpen} onClose={close} />
      )}
    </section>
  )
}

/** In a table, every row has the same columns. */
const row = '@2xl:grid @2xl:grid-cols-(--meals)'
const small = { 'aria-hidden': true, className: 'size-5 shrink-0 text-soft', strokeWidth: 1.75 } as const

function Round({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-full text-soft disabled:opacity-40"
    >
      {children}
    </button>
  )
}

function DayRow({
  day,
  from,
  columns,
  table,
  fixed,
  onOpen,
}: {
  day: Day
  from: Household
  columns: { id: string; name: string }[]
  table: boolean
  /** The week is over: it is read, not changed. */
  fixed: boolean
  onOpen: (open: Open) => void
}) {
  const t = useMessages()
  const { today, person } = useSession()
  const name = useNameOf()(day)
  const ref = useRef<HTMLElement>(null)
  const isToday = day === today
  useEffect(() => {
    // Late in a full week, today may be below the first screen of a phone.
    const box = isToday && ref.current?.getBoundingClientRect()
    if (box && box.bottom > innerHeight - 120) ref.current?.scrollIntoView({ block: 'center' })
  }, [isToday])
  const { name: short, number } = t.shortDay(day)
  const free = columns.filter((m) => !mealOn(from, day, m.id) && (m.id || columns.length === 1))
  const some = free.length < columns.filter((m) => m.id || columns.length === 1).length || !!mealOn(from, day, '')
  const past = day < today
  const add = () => onOpen({ sheet: 'meal', day, mealtime: free.at(-1)!.id, among: free })
  return (
    <section
      ref={ref}
      aria-label={name}
      className={`flex items-start gap-1 py-1 pr-1 pl-4 ${table ? `${row} @2xl:items-stretch @2xl:gap-0 @2xl:p-0` : ''}`}
    >
      <h3
        aria-label={name}
        className={`w-11 shrink-0 pt-1.5 text-sm leading-tight font-normal ${isToday ? 'text-link' : 'text-soft'} ${table ? '@2xl:flex @2xl:w-auto @2xl:items-center @2xl:gap-2 @2xl:p-0 @2xl:pl-4' : ''}`}
      >
        <span className="block first-letter:uppercase">{short}</span>
        <span className={`block text-lg leading-tight font-semibold ${isToday ? '' : 'text-ink'}`}>{number}</span>
      </h3>
      <div className={`min-w-0 flex-1 ${table ? '@2xl:contents' : ''}`}>
        {columns.map((m) => {
          const meal = mealOn(from, day, m.id)
          const cook = person(meal?.cookId)
          const empty = `hidden min-h-12 items-center px-2 text-soft ${table ? '@2xl:flex' : ''}`
          if (!meal)
            return past || (!m.id && columns.length > 1) ? (
              <span key={m.id} className={empty} />
            ) : (
              <button
                key={m.id}
                type="button"
                aria-haspopup="dialog"
                aria-label={m.id ? t.plan(m.name) : t.choose}
                onClick={() => onOpen({ sheet: 'meal', day, mealtime: m.id })}
                className={empty}
              >
                <Plus aria-hidden className="size-4 text-edge" strokeWidth={1.75} />
              </button>
            )
          const inside = (
            <>
              <span className="min-w-0 flex-1 break-words">
                {columns.length > 1 && (
                  <span className={`block text-sm leading-tight text-soft ${table ? '@2xl:sr-only' : ''}`}>
                    {m.name}{' '}
                  </span>
                )}
                {meal.dish}
              </span>
              {cook && <Face person={cook} />}
            </>
          )
          const cell = `flex min-h-12 w-full items-center gap-2 py-1 text-left ${table ? '@2xl:px-2 @2xl:leading-tight' : ''}`
          return fixed ? (
            <div key={m.id} className={cell}>
              {inside}
            </div>
          ) : (
            <button
              key={m.id}
              type="button"
              aria-haspopup="dialog"
              onClick={() => onOpen({ sheet: 'meal', day, mealtime: m.id })}
              className={cell}
            >
              {inside}
            </button>
          )
        })}
        {!some && past && (
          <p className={`flex min-h-12 items-center text-soft ${table ? '@2xl:hidden' : ''}`}>{t.nothingThere}</p>
        )}
        {!some && !past && (
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label={t.addMeal(name)}
            onClick={add}
            className={`-ml-1 flex min-h-12 w-full items-center gap-1.5 text-soft ${table ? '@2xl:hidden' : ''}`}
          >
            <Plus aria-hidden className="size-4" strokeWidth={1.75} />
            {t.add}
          </button>
        )}
      </div>
      {some && !past && free.length > 0 && (
        <span className={table ? '@2xl:hidden' : ''}>
          <Round label={t.addMeal(name)} onClick={add}>
            <Plus aria-hidden className="size-5" strokeWidth={1.75} />
          </Round>
        </span>
      )}
      {some && (
        <span className={table ? '@2xl:self-center' : ''}>
          <Round label={t.moreOn(name)} onClick={() => onOpen({ sheet: 'day', day })}>
            <Ellipsis aria-hidden className="size-5" strokeWidth={1.75} />
          </Round>
        </span>
      )}
    </section>
  )
}

const Choices = ({ children }: { children: ReactNode }) => (
  <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">{children}</ul>
)

function Choice({
  icon,
  text,
  hint,
  disabled,
  onClick,
}: {
  icon?: ReactNode
  text: string
  hint?: string
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <li>
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className="flex min-h-13 w-full items-center gap-3 px-4 py-2 text-left disabled:text-soft"
      >
        {icon}
        <span className="min-w-0 flex-1 break-words">{text}</span>
        {hint && <span className="text-right text-sm text-soft">{hint}</span>}
      </button>
    </li>
  )
}

/** What can happen to a whole day, and to which day it goes. */
function DaySheet({
  sheet,
  day,
  from,
  fixed,
  onOpen,
  onClose,
}: {
  sheet: 'day' | 'move' | 'copy'
  day: Day
  from: Household
  fixed: boolean
  onOpen: (open: Open) => void
  onClose: () => void
}) {
  const t = useMessages()
  const { household, today } = useSession()
  const many = useMany()
  const nameOf = useNameOf()
  const name = nameOf(day)
  if (sheet === 'day')
    return (
      <Sheet title={name} onClose={onClose}>
        <Choices>
          {day >= today && (
            <Choice icon={<ArrowRightLeft {...small} />} text={t.move} onClick={() => onOpen({ sheet: 'move', day })} />
          )}
          <Choice icon={<Copy {...small} />} text={t.copy} onClick={() => onOpen({ sheet: 'copy', day })} />
          {!fixed && (
            <Choice
              icon={<Eraser {...small} />}
              text={t.clear}
              onClick={() => {
                many(clearDays(household, [day]), t.cleared(name))
                onClose()
              }}
            />
          )}
        </Choices>
      </Sheet>
    )
  // To the end of the week after the one that is planned now, or after this day's own.
  const last = week(day > today ? day : today, 1)[6]
  const targets = Array.from({ length: daysBetween(today, last) + 1 }, (_, i) => addDays(today, i))
  return (
    <Sheet title={sheet === 'move' ? t.moveTo(name) : t.copyTo(name)} onClose={onClose}>
      <Choices>
        {targets
          .filter((to) => to !== day)
          .map((to) => {
            const taken = mealsOf(household, to).some((m) => m.meal)
            const meals = sheet === 'move' ? swapDays(household, day, to) : copyDays(household, from, [{ from: day, to }]) // prettier-ignore
            const hint = !meals.length ? t.full : !taken ? undefined : sheet === 'move' ? t.swaps : t.fills
            return (
              <Choice
                key={to}
                text={nameOf(to)}
                hint={hint}
                disabled={!meals.length}
                onClick={() => {
                  many(meals, sheet === 'move' ? t.moved(name) : t.mealsCopied(meals.length))
                  onClose()
                }}
              />
            )
          })}
      </Choices>
    </Sheet>
  )
}
