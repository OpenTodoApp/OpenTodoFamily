import {
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Ellipsis,
  Eraser,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { addDays, daysBetween } from '../household/days'
import {
  againIn,
  clearDays,
  copyDays,
  mealOn,
  mealsOf,
  suggestions,
  swapDays,
  week,
  weeksAhead,
  weeksBack,
  type MealChange,
} from '../household/meals'
import type { Day, Household, Meal } from '../household/types'
import { useMessages } from '../i18n'
import { Button, IconButton, Sheet } from '../ui/controls'
import { CardList, Empty } from '../ui/layout'
import { DishDrawing } from '../ui/DishDrawing'
import { Face } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { MealSheet } from './MealSheet'
import { mealWords } from './mealWords'
import { Tonight } from './Tonight'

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
  /** On a phone this week begins with today; the days before it are asked for. */
  const [before, setBefore] = useState(false)
  const over = away < 0
  const planned = from ? clearDays(from, days).length : 0
  const close = () => setOpen(undefined)
  // What has no mealtime needs a place only when there is something.
  const columns = household.mealtimes.map(({ id, name }) => ({ id, name }))
  if (!columns.length || (from && days.some((d) => mealOn(from, d, '')))) columns.push({ id: '', name: t.noSection })
  const table = columns.length <= 5
  const main = columns.findLast((m) => m.id) ?? columns[0]
  // One idea for each day that has nothing yet, in this week and the next; today's stands at the top.
  const free = over || away > 1 || !from ? [] : days.filter((d) => d > today && !mealsOf(from, d).some((m) => m.meal))
  const ideas = suggestions(household, today, main.id).slice(away === 0 ? 1 : 0)
  const ideaFor = (day: Day) => ideas[free.indexOf(day)] as string | undefined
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
        <IconButton
          icon={ChevronLeft}
          label={t.weekBefore}
          disabled={away <= -weeksBack}
          onClick={() => setAway(away - 1)}
        />
        <IconButton
          icon={ChevronRight}
          label={t.weekAfter}
          disabled={away >= weeksAhead}
          onClick={() => setAway(away + 1)}
        />
        {!over && (
          <IconButton
            icon={Ellipsis}
            label={t.moreOnWeek}
            disabled={!planned}
            onClick={() => setOpen({ sheet: 'week' })}
          />
        )}
      </div>
      {away === 0 && !shared && (
        <Tonight mealtime={main} onOpen={() => setOpen({ sheet: 'meal', day: today, mealtime: main.id })} />
      )}
      {failed && <Empty action={<Button onClick={retry}>{t.tryAgain}</Button>}>{t.noOldWeek}</Empty>}
      {from && over && !planned && <Empty>{t.nothingThatWeek}</Empty>}
      {from && (!over || planned > 0) && (
        <div
          className={`flex flex-col gap-2.5 ${table ? '@2xl:block @2xl:divide-y @2xl:divide-line @2xl:overflow-hidden @2xl:rounded-card @2xl:bg-card' : ''} ${shared ? `text-lg ${table ? '@2xl:text-sm' : ''}` : ''}`}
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
          {away === 0 && !before && days[0] < today && (
            <button
              type="button"
              onClick={() => setBefore(true)}
              className={`flex min-h-11 w-full items-center gap-2 px-4 text-left text-sm font-medium text-link ${table ? '@2xl:hidden' : ''}`}
            >
              <ChevronUp aria-hidden className="size-4" strokeWidth={2} />
              {mealWords(t.lang).daysBefore}
            </button>
          )}
          {days.map((day) => (
            <DayRow
              key={day}
              folded={away === 0 && !before && day < today}
              tonight={away === 0 && !shared && day === today ? main.id : undefined}
              day={day}
              from={from}
              columns={columns}
              table={table}
              fixed={over}
              idea={free.includes(day) ? ideaFor(day) : undefined}
              onOpen={setOpen}
            />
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
        <DaySheet
          {...open}
          from={from}
          fixed={over}
          free={columns.filter((m) => !mealOn(from, open.day, m.id) && (m.id || columns.length === 1))}
          onOpen={setOpen}
          onClose={close}
        />
      )}
    </section>
  )
}

/** In a table, every row has the same columns. */
const row = '@2xl:grid @2xl:grid-cols-(--meals)'
const small = { 'aria-hidden': true, className: 'size-5 shrink-0 text-soft', strokeWidth: 1.75 } as const

function DayRow({
  day,
  from,
  columns,
  table,
  fixed,
  idea,
  folded,
  tonight,
  onOpen,
}: {
  day: Day
  from: Household
  columns: { id: string; name: string }[]
  table: boolean
  /** The week is over: it is read, not changed. */
  fixed: boolean
  /** A dish of the home's for a day that has nothing yet. */
  idea?: string
  /** Over, and not asked for yet; the table shows it all the same. */
  folded: boolean
  /** The mealtime that stands above the week already: only the table says it again. */
  tonight?: string
  onOpen: (open: Open) => void
}) {
  const m = useMessages()
  const t = { ...m, ...mealWords(m.lang) }
  const say = useSay()
  const { act, today, person, shared } = useSession()
  const name = useNameOf()(day)
  const ref = useRef<HTMLElement>(null)
  const isToday = day === today
  useEffect(() => {
    // Late in a full week, today may be below the first screen; elsewhere tonight stands at the top.
    const box = isToday && shared && ref.current?.getBoundingClientRect()
    if (box && box.bottom > innerHeight - 120) ref.current?.scrollIntoView({ block: 'center' })
  }, [isToday, shared])
  const { name: short, number } = t.shortDay(day)
  const free = columns.filter((m) => !mealOn(from, day, m.id) && (m.id || columns.length === 1))
  const some = free.length < columns.filter((m) => m.id || columns.length === 1).length || !!mealOn(from, day, '')
  const past = day < today
  /** The meal of the day that is drawn large on a phone, in the colour of who cooks it. */
  const main = columns.findLast((m) => m.id !== tonight && mealOn(from, day, m.id))?.id
  const whoCooks = past || main === undefined ? undefined : person(mealOn(from, day, main)?.cookId)
  const ideaAt = idea && free.at(-1)!.id
  /** All that the day has is said above. */
  const said = tonight !== undefined && columns.every((m) => m.id === tonight || !mealOn(from, day, m.id))
  const wideOnly = table ? 'hidden @2xl:flex' : 'hidden'
  const yes = (className: string) => (
    <Button
      aria-label={t.yesTo(idea!, name)}
      onClick={() => say(t.added(idea!), act({ type: 'setMeal', day, mealtime: ideaAt!, dish: idea!, person: null }))}
      className={className}
    >
      {t.yes}
    </Button>
  )
  const add = () => onOpen({ sheet: 'meal', day, mealtime: free.at(-1)!.id, among: free })
  return (
    <section
      ref={ref}
      aria-label={name}
      className={`items-start gap-1 rounded-card bg-(--of) text-(--on-of) py-2.5 pr-1 pl-4 ${folded ? 'hidden' : 'flex'} ${table ? `${row} @2xl:items-stretch @2xl:gap-0 @2xl:rounded-none @2xl:bg-transparent @2xl:p-0 @2xl:text-ink` : ''}`}
      style={
        {
          '--of': whoCooks ? `var(--${whoCooks.hue})` : 'var(--card)',
          '--on-of': whoCooks ? `var(--on-${whoCooks.hue})` : 'var(--ink)',
        } as CSSProperties
      }
    >
      <h3
        aria-label={name}
        className={`w-11 shrink-0 pt-1.5 text-sm leading-tight font-normal ${whoCooks ? (isToday ? '@2xl:text-link' : '@2xl:text-soft') : isToday ? 'text-link' : 'text-soft'} ${table ? '@2xl:flex @2xl:w-auto @2xl:items-center @2xl:gap-2 @2xl:p-0 @2xl:pl-4' : ''}`}
      >
        <span className="block first-letter:uppercase">{short}</span>
        <span
          className={`block text-lg leading-tight font-semibold ${isToday || past ? '' : whoCooks ? '@2xl:text-ink' : 'text-ink'}`}
        >
          {number}
        </span>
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
              <div key={m.id} className={empty}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={`${m.id ? t.plan(m.name) : t.choose}${m.id === ideaAt ? `. ${t.idea(idea!)}` : ''}`}
                  onClick={() => onOpen({ sheet: 'meal', day, mealtime: m.id })}
                  className="min-h-12 min-w-11 flex-1 text-left leading-tight break-words"
                >
                  {m.id === ideaAt ? (
                    t.idea(idea!)
                  ) : (
                    <Plus aria-hidden className="size-4 text-edge" strokeWidth={1.75} />
                  )}
                </button>
                {m.id === ideaAt && yes('px-3 in-data-shared:px-2')}
              </div>
            )
          const inside = (
            <>
              <DishDrawing
                dish={meal.dish}
                className={`shrink-0 ${m.id === main && !past ? 'size-16 @2xl:size-9' : 'size-9'} ${past ? 'opacity-60' : ''} ${table && columns.length > 3 ? '@2xl:hidden @4xl:block' : ''}`}
              />
              <span
                className={`min-w-0 flex-1 break-words ${past ? 'text-soft' : m.id === main ? 'font-display text-xl leading-tight font-bold tracking-tight @2xl:font-sans @2xl:text-[length:inherit] @2xl:font-normal @2xl:tracking-normal' : ''}`}
              >
                {columns.length > 1 && (
                  <span
                    className={`block font-sans text-sm leading-tight font-normal tracking-normal ${whoCooks ? '' : 'text-soft'} ${table ? '@2xl:sr-only' : ''}`}
                  >
                    {m.name}{' '}
                  </span>
                )}
                {meal.dish}
              </span>
              {cook && <Face person={cook} />}
            </>
          )
          const cell = `${m.id === tonight ? wideOnly : 'flex'} min-h-12 w-full items-center gap-2 py-1 text-left ${table ? '@2xl:px-2 @2xl:leading-tight' : ''}`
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
        {(!some || said) && !past && (
          <div className={`flex items-center gap-2 ${table ? '@2xl:hidden' : ''}`}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={idea ? `${t.addMeal(name)}. ${t.idea(idea)}` : t.addMeal(name)}
              onClick={add}
              className={`flex min-h-12 min-w-0 flex-1 items-center gap-2 text-left text-soft ${idea ? '' : '-ml-1'}`}
            >
              {idea ? (
                <DishDrawing dish={idea} className="size-9 shrink-0" />
              ) : (
                <Plus aria-hidden className="size-4" strokeWidth={1.75} />
              )}
              <span className="min-w-0 break-words">{idea ? t.idea(idea) : t.add}</span>
            </button>
            {idea && yes('mr-2')}
          </div>
        )}
      </div>
      {some && (
        <span className={table ? '@2xl:self-center' : ''}>
          <IconButton icon={Ellipsis} label={t.moreOn(name)} onClick={() => onOpen({ sheet: 'day', day })} />
        </span>
      )}
    </section>
  )
}

const Choices = ({ children }: { children: ReactNode }) => <CardList>{children}</CardList>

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
        className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left disabled:text-soft"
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
  free,
  onOpen,
  onClose,
}: {
  sheet: 'day' | 'move' | 'copy'
  day: Day
  from: Household
  fixed: boolean
  /** The mealtimes that have nothing yet. */
  free: { id: string; name: string }[]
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
          {day >= today && free.length > 0 && (
            <Choice
              icon={<Plus {...small} />}
              text={mealWords(t.lang).addOne}
              onClick={() => onOpen({ sheet: 'meal', day, mealtime: free.at(-1)!.id, among: free })}
            />
          )}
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
