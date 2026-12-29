import { ChevronDown, Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { monthly, usualHolder, type ChoreInput } from '../household/chores'
import { addDays } from '../household/days'
import { everyMonths, firstOf, goesByDays, monthsOf, onWeekdays, weekdaysOf } from '../household/holidays'
import { dayparts } from '../household/season'
import { countFor, nextOf } from '../household/schooldays'
import { pictureOf, pictures } from '../household/pictures'
import type { Chore, Daypart, Repeat, Season } from '../household/types'
import { useMessages } from '../i18n'
import { Button, chip, Chips, IconButton, Sheet } from '../ui/controls'
import { CheckField, TextArea, TextField } from '../ui/fields'
import { ChoreDrawing, ChorePicture } from '../ui/ChorePicture'
import { Face, FaceButton, FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { momentWords } from './momentWords'
import { pictureWords } from './pictureWords'
import { schoolWords } from './schoolWords'
import { stepWords } from './stepWords'
import { StarMark } from './Stars'
import { starWords } from './starWords'
import { labelClass } from '../ui/layout'

const repeats = {
  once: undefined,
  daily: { days: 1, from: 'fixed' },
  weekly: { days: 7, from: 'fixed' },
  loosely: { days: 14, from: 'elastic' },
  monthly,
} satisfies Record<string, Repeat | undefined>
type Often = keyof typeof repeats

/** Those that go by the calendar or by the day the chore was done, as someone chooses. */
const canCount = (often: string) => often === 'daily' || often === 'weekly'

/** Every so many of these, for a rhythm that has no name here. */
const units = ['day', 'week', 'month'] as const
type Unit = (typeof units)[number]
/** The longest interval OpenTodo takes; weeks go to it as days. */
const most = 999

/** "3 weeks" in two parts, in the words of the language. */
const unitName = (lang: string, unit: Unit, n: number) =>
  new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'long' })
    .formatToParts(n)
    .find((p) => p.type === 'unit')!.value

/** The rhythm a chore has, as a number and a unit; three weeks for one that has none yet. */
function rhythm(r?: Repeat): { count: number; unit: Unit } {
  const months = monthsOf(r)
  if (months) return { count: months, unit: 'month' }
  if (!r || r.rule) return { count: 3, unit: 'week' }
  return r.days % 7 ? { count: r.days, unit: 'day' } : { count: r.days / 7, unit: 'week' }
}

const often = (r?: Repeat): Often | 'days' | 'custom' | 'other' =>
  weekdaysOf(r)
    ? 'days'
    : r?.rule
      ? r.rule === monthly.rule
        ? 'monthly'
        : monthsOf(r)
          ? 'custom'
          : 'other'
      : ((Object.keys(repeats) as Often[]).find((k) => {
          const p: Repeat | undefined = repeats[k]
          return p?.days === r?.days && (p?.from === r?.from || canCount(k))
        }) ?? 'custom')

/** The name of a day of the week, 0 for Sunday. */
const weekday = (lang: string, d: number, style: 'long' | 'short') =>
  new Intl.DateTimeFormat(lang, { weekday: style, timeZone: 'UTC' }).format(new Date(Date.UTC(2023, 0, 1 + d)))

/** Adds a chore, or changes the one it is given. `start` is what is known of a new one. */
export function ChoreForm({
  chore,
  start,
  onClose,
}: {
  chore?: Chore
  start?: Partial<ChoreInput>
  onClose: () => void
}) {
  const t = useMessages()
  const say = useSay()
  const { act, household, today } = useSession()
  const from = chore ?? start
  const [title, setTitle] = useState(from?.title ?? '')
  const [who, setWho] = useState<string | null | undefined>(from?.holderId)
  const [day, setDay] = useState(from?.day ?? today)
  const [areaId, setAreaId] = useState(from?.areaId ?? '')
  const count = household.schoolDays
  const [repeat, setRepeat] = useState(() =>
    countFor(count, from?.schoolDays) ? ('school' as const) : often(from?.repeat),
  )
  /** Counts from the day it was done, not from the day it was due. */
  const [fromDone, setFromDone] = useState(
    (canCount(repeat) || repeat === 'custom') && from?.repeat?.from === 'elastic',
  )
  const [custom, setCustom] = useState(() => rhythm(from?.repeat))
  const byDone = canCount(repeat) || (repeat === 'custom' && custom.unit !== 'month')
  const [doneMeans, setDoneMeans] = useState(chore?.doneMeans ?? '')
  /** Chosen by someone; empty for the one guessed from the title. */
  const [picture, setPicture] = useState(chore?.picture ?? '')
  /** One per line; undefined until someone wants them. */
  const [steps, setSteps] = useState(chore?.steps?.map((s) => s.title).join('\n'))
  const [order, setOrder] = useState(chore?.turns ?? [])
  /** What it is worth, with each person's stars on; a chore nobody gave stars to is worth one. */
  const [stars, setStars] = useState(chore?.stars || 1)
  /** The days of the week, 0 for Sunday, for "On certain days"; the ones of school at first. */
  const [weekdays, setWeekdays] = useState(() => weekdaysOf(from?.repeat) ?? [1, 2, 3, 4, 5])
  /** The numbered days of the school, for a home that counts them. */
  const [schoolDays, setSchoolDays] = useState(() => from?.schoolDays ?? [1])
  const [notInHolidays, setNotInHolidays] = useState(!!chore?.notInHolidays)
  const [missedOver, setMissedOver] = useState(!!chore?.missedOver)
  const [season, setSeason] = useState(chore?.season)
  const [daypart, setDaypart] = useState<Daypart | ''>(chore?.daypart ?? '')
  const [noYes, setNoYes] = useState(!!chore?.noYes)
  const school = schoolWords(t.lang)
  const moment = momentWords(t.lang)
  const tomorrow = addDays(today, 1)
  const usual = who !== undefined ? who : usualHolder(household, areaId)
  const turns = repeat !== 'once' && order.length > 1 ? order : undefined
  const holderId = turns && !turns.includes(usual ?? '') ? turns[0] : usual
  const turn = (id: string) =>
    setOrder((now) => {
      if (now.includes(id)) return now.filter((p) => p !== id)
      return !now.length && holderId && holderId !== id ? [holderId, id] : [...now, id]
    })
  const kept = from?.repeat

  const bySchool = repeat === 'school'
  const again = () => {
    const chosen =
      repeat === 'other'
        ? kept
        : bySchool
          ? onWeekdays([1, 2, 3, 4, 5])
          : repeat === 'days'
            ? onWeekdays(weekdays)
            : repeat !== 'custom'
              ? repeats[repeat]
              : custom.unit === 'month'
                ? everyMonths(custom.count)
                : { days: custom.count * (custom.unit === 'week' ? 7 : 1), from: 'fixed' as const }
    return byDone && fromDone ? { ...chosen!, from: 'elastic' as const } : chosen
  }
  const comes = again()
  const mayMiss = goesByDays(comes)

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const input = {
      title: title.trim(),
      day: bySchool
        ? nextOf(count!, household.holidays ?? [], schoolDays, day)
        : repeat === 'days'
          ? firstOf(comes!, day)
          : day,
      holderId,
      areaId: areaId || undefined,
      repeat: comes,
      missedOver: mayMiss && missedOver,
      season: (comes && season) || { from: 0, to: 0 },
      daypart,
      notInHolidays: !!comes && (bySchool || notInHolidays),
      // Left as they are while the home does not count them.
      ...(count && { schoolDays: bySchool ? schoolDays : [] }),
      doneMeans: doneMeans.trim() || undefined,
      picture: picture || undefined,
      turns,
      steps: steps?.split('\n'),
      // Left as it is when the home has stars off, so that turning them on again finds it.
      ...(household.stars && { stars }),
      ...(household.stars?.waitFor?.length && { noYes }),
    }
    const undo = act(chore ? { type: 'changeChore', chore: chore.id, input } : { type: 'addChore', input })
    if (undo) say(chore ? t.changed(input.title) : t.added(input.title), undo)
    onClose()
  }

  return (
    <Sheet title={chore ? t.changeChore : t.newChore} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-5">
        <TextField
          label={t.what}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus={!chore}
          enterKeyHint="done"
          autoComplete="off"
        />
        <Steps
          value={steps}
          onChange={setSteps}
          onReady={([name, ...all]) => {
            if (!title.trim()) setTitle(name)
            setSteps(all.join('\n'))
          }}
        />
        <div>
          <p className={`mb-1 ${labelClass}`}>{turns ? t.whoseTurn : t.who}</p>
          <FacePicker
            label={turns ? t.whoseTurn : t.who}
            people={turns ? household.people.filter((p) => turns.includes(p.id)) : household.people}
            anyone={turns ? undefined : t.anyone}
            chosen={holderId}
            onPick={setWho}
          />
        </div>
        <div>
          <p className={`mb-2 ${labelClass}`}>{t.when}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Chips
              label={t.when}
              value={day}
              onChange={setDay}
              options={[
                { value: today, label: t.today },
                { value: tomorrow, label: t.tomorrow },
              ]}
            />
            <input
              type="date"
              aria-label={t.when}
              value={day}
              onChange={(e) => e.target.value && setDay(e.target.value)}
              className="min-h-11 rounded-xl border border-line bg-card px-4"
            />
          </div>
        </div>
        <label>
          <span className={`mb-2 block ${labelClass}`}>{t.repeats}</span>
          <select
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as Often | 'days' | 'custom' | 'school')}
            className="min-h-12 w-full rounded-xl border border-edge bg-card px-3"
          >
            {(Object.keys(repeats) as Often[]).map((value) => (
              <option key={value} value={value}>
                {t[value]}
              </option>
            ))}
            <option value="days">{school.someDays}</option>
            <option value="custom">{t.custom}</option>
            {count && <option value="school">{school.numbered}</option>}
            {often(kept) === 'other' && <option value="other">{t.asInOpenTodo}</option>}
          </select>
        </label>
        {repeat === 'custom' && <Rhythm value={custom} onChange={setCustom} />}
        {repeat === 'days' && (
          <div role="group" aria-label={school.whichDays} className="grid grid-cols-7 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={weekdays.includes(d)}
                onClick={() =>
                  setWeekdays((now) => {
                    const next = now.includes(d) ? now.filter((x) => x !== d) : [...now, d]
                    return next.length ? next : now
                  })
                }
                className={`${chip} justify-center px-0!`}
              >
                <span aria-hidden>{weekday(t.lang, d, 'short')}</span>
                <span className="sr-only">{weekday(t.lang, d, 'long')}</span>
              </button>
            ))}
          </div>
        )}
        {repeat === 'school' && (
          <div role="group" aria-label={school.whichNumbers} className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: count!.count }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                aria-label={school.day(n)}
                aria-pressed={schoolDays.includes(n)}
                onClick={() =>
                  setSchoolDays((now) => {
                    const next = now.includes(n) ? now.filter((x) => x !== n) : [...now, n].sort((a, b) => a - b)
                    return next.length ? next : now
                  })
                }
                className={`${chip} justify-center px-0!`}
              >
                {n}
              </button>
            ))}
          </div>
        )}
        {byDone && <CheckField label={t.fromDone} on={fromDone} set={setFromDone} />}
        {mayMiss && <CheckField label={moment.missedOver} on={missedOver} set={setMissedOver} />}
        {repeat !== 'once' &&
          repeat !== 'school' &&
          (repeat === 'days' || notInHolidays || !!household.holidays?.length) && (
            <CheckField
              label={school.not}
              hint={household.holidays?.length ? undefined : school.sayWhen}
              on={notInHolidays}
              set={setNotInHolidays}
            />
          )}
        {household.stars && <StarsField value={stars} onChange={setStars} />}
        {!!household.stars?.waitFor?.length && (
          <CheckField
            label={moment.waits}
            hint={household.stars.waitFor
              .map((id) => household.people.find((p) => p.id === id)?.name)
              .filter(Boolean)
              .join(', ')}
            on={!noYes}
            set={(on) => setNoYes(!on)}
          />
        )}
        {repeat !== 'once' && household.people.length > 1 && (
          <div>
            <p className={`mb-1 ${labelClass}`}>{t.inTurns}</p>
            <div role="group" aria-label={t.inTurns} className="flex flex-wrap gap-1">
              {household.people.map((p) => {
                const at = order.indexOf(p.id)
                return (
                  <FaceButton
                    key={p.id}
                    aria-pressed={at >= 0}
                    onClick={() => turn(p.id)}
                    name={p.name}
                    face={
                      <span className="relative">
                        <Face person={p} size="m" hidden />
                        {at >= 0 && (
                          <span className="absolute -right-1 -bottom-0.5 grid size-5 place-items-center rounded-full bg-act text-xs font-semibold text-on-act">
                            {at + 1}
                          </span>
                        )}
                      </span>
                    }
                  />
                )
              })}
            </div>
          </div>
        )}
        <details open={!!chore} className="group">
          <summary className={`flex min-h-11 items-center gap-1 ${labelClass}`}>
            {t.more}
            <ChevronDown aria-hidden className="size-4 group-open:rotate-180" strokeWidth={1.75} />
          </summary>
          <div className="flex flex-col gap-4 pt-2">
            <div>
              <p className={`mb-2 ${labelClass}`}>{moment.daypart}</p>
              <Chips
                label={moment.daypart}
                value={daypart}
                onChange={setDaypart}
                options={[
                  { value: '', label: moment.anyTime },
                  ...dayparts.map((value) => ({ value, label: t.dayparts[value] })),
                ]}
              />
            </div>
            {comes && <SeasonField value={season} onChange={setSeason} today={today} />}
            {household.areas.length > 0 && (
              <div>
                <p className={`mb-2 ${labelClass}`}>{t.area}</p>
                <Chips
                  label={t.area}
                  value={areaId}
                  onChange={setAreaId}
                  options={[
                    { value: '', label: t.none },
                    ...household.areas.map((a) => ({ value: a.id, label: a.name })),
                  ]}
                />
              </div>
            )}
            <TextArea
              label={t.doneMeans}
              hint={t.optional}
              value={doneMeans}
              onChange={(e) => setDoneMeans(e.target.value)}
              autoComplete="off"
            />
            <PicturePicker
              shown={pictureOf({ title, picture }, household.areas.find((a) => a.id === areaId)?.name)}
              chosen={picture}
              onChoose={setPicture}
            />
          </div>
        </details>
        <Button kind="main" type="submit" disabled={!title.trim()}>
          {chore ? t.save : t.add}
        </Button>
        {chore && (
          <Button
            kind="quiet"
            onClick={() => {
              say(t.removed(chore.title), act({ type: 'removeChore', chore: chore.id }))
              onClose()
            }}
          >
            {t.remove}
          </Button>
        )}
      </form>
    </Sheet>
  )
}

/** What a chore is made of, in order: behind one line until someone wants it, with some to begin with. */
function Steps({
  value,
  onChange,
  onReady,
}: {
  value?: string
  onChange: (steps: string) => void
  onReady: (ready: string[]) => void
}) {
  const t = stepWords(useMessages().lang)
  if (value === undefined)
    return (
      <Button kind="quiet" onClick={() => onChange('')} className="-my-2 -ml-4 self-start">
        <Plus aria-hidden className="mr-1 inline size-4.5" strokeWidth={2} />
        {t.steps}
      </Button>
    )
  return (
    <div className="flex flex-col gap-2">
      <TextArea label={t.steps} hint={t.onePerLine} value={value} onChange={(e) => onChange(e.target.value)} />
      {!value.trim() && (
        <div className="flex flex-wrap gap-2">
          {t.ready.map((ready) => (
            <Button key={ready[0]} onClick={() => onReady(ready)} className="text-sm">
              {ready[0]}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}

/** What a chore is worth, from 1 to 10 stars. */
function StarsField({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const t = starWords(useMessages().lang)
  const { household } = useSession()
  return (
    <div className="flex items-center gap-3">
      <span id="chore-stars" className={`min-w-0 flex-1 ${labelClass}`}>
        {household.stars?.name ?? t.stars}
      </span>
      <IconButton icon={Minus} label={t.fewer} disabled={value <= 1} onClick={() => onChange(value - 1)} />
      <output
        aria-labelledby="chore-stars"
        className="flex min-w-14 items-center justify-center gap-1 text-xl font-semibold tabular-nums"
      >
        <StarMark />
        {value}
      </output>
      <IconButton icon={Plus} label={t.more} disabled={value >= 10} onClick={() => onChange(value + 1)} />
    </div>
  )
}

/** The part of the year a chore is for: from the first of one month to the end of another. */
function SeasonField({
  value,
  onChange,
  today,
}: {
  value?: Season
  onChange: (season?: Season) => void
  today: string
}) {
  const { lang } = useMessages()
  const t = momentWords(lang)
  const month = Number(today.slice(5, 7))
  const name = new Intl.DateTimeFormat(lang, { month: 'long', timeZone: 'UTC' })
  return (
    <div className="flex flex-col gap-2">
      <CheckField
        label={t.season}
        on={!!value}
        // Half a year from now on, so that today is in it.
        set={(on) => onChange(on ? { from: month, to: ((month + 4) % 12) + 1 } : undefined)}
      />
      {value && (
        <div role="group" aria-label={t.season} className="grid grid-cols-2 gap-2">
          {(['from', 'to'] as const).map((end) => (
            <label key={end}>
              <span className={`mb-1 block ${labelClass}`}>{t[end]}</span>
              <select
                aria-label={t[end]}
                value={value[end]}
                onChange={(e) => onChange({ ...value, [end]: Number(e.target.value) })}
                className="min-h-12 w-full rounded-xl border border-edge bg-card px-3"
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {name.format(Date.UTC(2023, i, 1))}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

/** Every so many days, weeks or months. */
function Rhythm({ value, onChange }: { value: ReturnType<typeof rhythm>; onChange: (v: typeof value) => void }) {
  const t = useMessages()
  const box = 'min-h-12 rounded-xl border border-edge bg-card px-3'
  return (
    <div role="group" aria-label={t.custom} className="flex gap-2">
      <input
        type="number"
        inputMode="numeric"
        aria-label={t.howMany}
        required
        min={1}
        max={value.unit === 'week' ? Math.floor(most / 7) : most}
        value={value.count || ''}
        onChange={(e) => onChange({ ...value, count: Number(e.target.value) })}
        className={`w-24 ${box}`}
      />
      <select
        aria-label={units.map((u) => unitName(t.lang, u, 2)).join(', ')}
        value={value.unit}
        onChange={(e) => onChange({ ...value, unit: e.target.value as Unit })}
        className={`min-w-0 flex-1 ${box}`}
      >
        {units.map((u) => (
          <option key={u} value={u}>
            {unitName(t.lang, u, value.count || 2)}
          </option>
        ))}
      </select>
    </div>
  )
}

/** A chore's drawing: the one guessed from its title, or one chosen here. */
function PicturePicker({
  shown,
  chosen,
  onChoose,
}: {
  shown?: ReturnType<typeof pictureOf>
  chosen: string
  onChoose: (picture: string) => void
}) {
  const t = pictureWords(useMessages().lang)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <ChorePicture picture={shown} />
        <p className="min-w-0 flex-1">
          <span className={`block ${labelClass}`}>{t.picture}</span>
          <span className="block text-sm text-soft">
            {chosen ? t.pictureChosen : shown ? t.pictureGuessed : t.pictureNone}
          </span>
        </p>
      </div>
      <div role="group" aria-label={t.picture} className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-2">
        {pictures.map((p) => (
          <button
            key={p}
            type="button"
            aria-label={t.pictureNames[p]}
            aria-pressed={chosen === p}
            onClick={() => onChoose(chosen === p ? '' : p)}
            className={`grid h-13 place-items-center rounded-xl border ${chosen === p ? 'border-2 border-act bg-tint' : 'border-line bg-card'}`}
          >
            <ChoreDrawing picture={p} className="size-9" />
          </button>
        ))}
      </div>
      {chosen && (
        <Button kind="quiet" onClick={() => onChoose('')} className="self-start">
          {t.guessPicture}
        </Button>
      )}
    </div>
  )
}
