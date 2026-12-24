// When school is closed, and how it counts its days (OpenSpec changes school-days and school-day-rotation): for the whole
// home, for whoever may change its chores.
import { ChevronRight, Minus, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { addDays } from '../household/days'
import { isSchoolDay, nextOf, numberOf } from '../household/schooldays'
import type { Away } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, IconButton, Sheet } from '../ui/controls'
import { CheckField, TextField } from '../ui/fields'
import { CardList, labelClass, Row, Section } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { schoolWords } from './schoolWords'

const arrow = <ChevronRight aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />

/** One date, or two. */
function useNameOf() {
  const t = useMessages()
  return ({ from, to }: Away) => (from === to ? t.date(from) : `${t.dayMonth(from)} – ${t.dayMonth(to)}`)
}

export default function SchoolSetting() {
  const t = useMessages()
  const w = schoolWords(t.lang)
  const nameOf = useNameOf()
  const { household, today, shared, allowed } = useSession()
  const [open, setOpen] = useState<'off' | 'count'>()
  if (shared || !allowed('chores') || household.missing.includes('chores')) return null
  const next = household.holidays?.find((h) => h.to >= today)
  const close = () => setOpen(undefined)
  return (
    <Section title={w.holidays} aria-label={w.holidays}>
      <CardList>
        <li>
          <Row
            compact
            opens
            title={<span className="block first-letter:uppercase">{next ? nameOf(next) : t.add}</span>}
            onClick={() => setOpen('off')}
            end={arrow}
          />
        </li>
        <li>
          <Row
            compact
            opens
            title={w.byNumber}
            detail={household.schoolDays ? w.toDay(household.schoolDays.count) : w.off}
            onClick={() => setOpen('count')}
            end={arrow}
          />
        </li>
      </CardList>
      {open === 'off' && <DaysOff onClose={close} />}
      {open === 'count' && <SchoolCount onClose={close} />}
    </Section>
  )
}

function DaysOff({ onClose }: { onClose: () => void }) {
  const t = useMessages()
  const w = schoolWords(t.lang)
  const nameOf = useNameOf()
  const say = useSay()
  const { act, household, today } = useSession()
  const [how, setHow] = useState<'one' | 'more'>('one')
  const [from, setFrom] = useState('')
  const [last, setLast] = useState('')
  const to = how === 'one' ? from : last
  // Those that are over go away with the next change.
  const all = (household.holidays ?? []).filter((h) => h.to >= today)
  const set = (holidays: Away[]) => say(t.changed(w.holidays), act({ type: 'setHolidays', holidays }))
  const there = all.some((h) => h.from === from && h.to === to)
  const full = all.length >= 40
  return (
    <Sheet title={w.holidays} onClose={onClose}>
      <p className="text-soft">{w.hint}</p>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          set([...all, { from, to }])
          setFrom('')
          setLast('')
        }}
      >
        <Chips
          label={w.on}
          value={how}
          onChange={setHow}
          options={[
            { value: 'one', label: w.oneDay },
            { value: 'more', label: w.moreDays },
          ]}
        />
        <div className="grid gap-4 min-[26rem]:grid-cols-2">
          <TextField
            label={how === 'one' ? w.on : w.from}
            type="date"
            required
            min={how === 'one' ? today : undefined}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          {how === 'more' && (
            <TextField
              label={w.to}
              type="date"
              required
              min={from > today ? from : today}
              max={from && addDays(from, 199)}
              value={last}
              onChange={(e) => setLast(e.target.value)}
            />
          )}
        </div>
        <Button kind="main" type="submit" disabled={!from || !to || to < from || to < today || there || full}>
          {t.add}
        </Button>
      </form>
      {all.length > 0 && (
        <CardList>
          {all.map((h) => (
            <li key={`${h.from} ${h.to}`} className="flex min-h-12 items-center py-0.5 pr-1.5 pl-4">
              <span className="min-w-0 flex-1 first-letter:uppercase">{nameOf(h)}</span>
              <IconButton
                icon={X}
                iconSize="s"
                label={`${t.remove}: ${nameOf(h)}`}
                onClick={() => set(all.filter((x) => x !== h))}
              />
            </li>
          ))}
        </CardList>
      )}
    </Sheet>
  )
}

/** Day 1 to Day 5, over and over: how many there are, and which one today is. */
function SchoolCount({ onClose }: { onClose: () => void }) {
  const t = useMessages()
  const w = schoolWords(t.lang)
  const say = useSay()
  const { act, household, today } = useSession()
  const { schoolDays: school, holidays = [] } = household
  const set = (count: number, number: number) =>
    say(t.changed(w.byNumber), act({ type: 'setSchoolDays', count, number: Math.min(count, number) }))
  const now = school ? numberOf(school, holidays, today) : 1
  const onToday = isSchoolDay(holidays, today)
  const numbers = Array.from({ length: school?.count ?? 0 }, (_, i) => i + 1)
  return (
    <Sheet title={w.byNumber} onClose={onClose}>
      <CheckField label={w.byNumber} hint={w.byNumberHint} on={!!school} set={(on) => (on ? set(5, 1) : set(0, 0))} />
      {school && (
        <>
          <div className="flex items-center gap-3">
            <span id="school-count" className={`min-w-0 flex-1 ${labelClass}`}>
              {w.howMany}
            </span>
            <IconButton
              icon={Minus}
              label={w.fewerDays}
              disabled={school.count <= 2}
              onClick={() => set(school.count - 1, now)}
            />
            <output aria-labelledby="school-count" className="min-w-8 text-center text-xl font-semibold tabular-nums">
              {school.count}
            </output>
            <IconButton
              icon={Plus}
              label={w.anotherDay}
              disabled={school.count >= 10}
              onClick={() => set(school.count + 1, now)}
            />
          </div>
          <div>
            <p className={`mb-2 first-letter:uppercase ${labelClass}`}>
              {onToday ? w.todayIs : w.nextIs(t.date(nextOf(school, holidays, numbers, today)))}
            </p>
            <Chips
              label={onToday ? w.todayIs : w.nextIs(t.date(nextOf(school, holidays, numbers, today)))}
              value={String(now)}
              onChange={(n) => set(school.count, Number(n))}
              options={numbers.map((n) => ({ value: String(n), label: w.day(n) }))}
            />
          </div>
        </>
      )}
    </Sheet>
  )
}
