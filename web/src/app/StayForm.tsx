import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { addDays, mondayOf } from '../household/days'
import { flip, maxChanges, rhythmOf, rhythms, type Rhythm } from '../household/homes'
import { homeOn } from '../household/stays'
import type { Day, Person, Stay, Which } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, IconButton } from '../ui/controls'
import { TextField } from '../ui/fields'
import { labelClass } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { stayOf } from '../household/bags'
import { BagField, thingsOf } from './Bag'
import { bagWords } from './bagWords'
import { useSession } from './context'
import { homeWords } from './homeWords'

const shown = 28

/** The coming weeks as days to tap: filled in the first home, with a line around in the second. */
function Weeks({ stay, set }: { stay: Stay; set: (stay: Stay) => void }) {
  const t = useMessages()
  const w = homeWords(t.lang)
  const { household, today } = useSession()
  const [start, setStart] = useState(() => mondayOf(today))
  const homes = household.homes!
  const days = Array.from({ length: shown }, (_, i) => addDays(start, i))
  const look = (home?: Which) =>
    home === 'a'
      ? 'bg-act text-on-act'
      : home === 'b'
        ? 'border-2 border-(--act) font-semibold'
        : 'border border-dashed border-edge text-soft'
  const tap = (day: Day) => {
    const next = flip(stay, day)
    if ((next.changes?.length ?? 0) <= maxChanges) set(next)
  }
  return (
    <div>
      <div className="flex items-center">
        <h3 className="mr-auto text-sm text-soft">{w.tap}</h3>
        <IconButton icon={ChevronLeft} label={w.before} onClick={() => setStart(addDays(start, -shown))} />
        <IconButton icon={ChevronRight} label={w.after} onClick={() => setStart(addDays(start, shown))} />
      </div>
      <p aria-live="polite" className="mb-2 font-semibold">
        {t.dayMonth(start)} – {t.dayMonth(days.at(-1)!)}
      </p>
      <div aria-hidden className="grid grid-cols-7 pb-1 text-center text-xs text-soft">
        {days.slice(0, 7).map((d) => (
          <span key={d}>{t.shortDay(d).name}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const home = homeOn(stay, d)
          return (
            <button
              key={d}
              type="button"
              aria-current={d === today ? 'date' : undefined}
              aria-label={`${t.date(d)}: ${home ? homes[home] : w.unsaid}`}
              onClick={() => tap(d)}
              className={`min-h-11 rounded-xl ${look(home)} ${d === today ? 'underline underline-offset-4' : ''}`}
            >
              {Number(d.slice(8))}
            </button>
          )
        })}
      </div>
      <ul aria-hidden className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {(['a', 'b'] as const).map((which) => (
          <li key={which} className="flex min-w-0 items-center gap-2">
            <span className={`size-4 shrink-0 rounded-md ${look(which)}`} />
            <span className="break-words">{homes[which]}</span>
          </li>
        ))}
      </ul>
      {(stay.changes?.length ?? 0) >= maxChanges && (
        <p role="status" className="mt-2 text-sm">
          {w.full}
        </p>
      )}
    </div>
  )
}

/** Where someone lives: in one of the two homes, or in both and when. */
export function StayForm({ person, onDone }: { person: Person; onDone: () => void }) {
  const t = useMessages()
  const w = homeWords(t.lang)
  const say = useSay()
  const { act, allowed, household, today } = useSession()
  const homes = household.homes!
  const event = stayOf(person.id)
  const [things, setThings] = useState(thingsOf(household, event))
  const [where, setWhere] = useState<Which | 'both' | undefined>(person.stay ? (person.stay.home ?? 'both') : undefined)
  const [stay, setStay] = useState<Stay>(() => {
    const { home: _, ...rest } = person.stay ?? {}
    return rest
  })
  const known = rhythmOf(stay)
  const named = (['a', 'b'] as const).map((value) => ({ value, label: homes[value] }))
  // Someone may have written other days in OpenTodo.
  const own = !!stay.runs && !known
  const choose = (r: Rhythm | 'free' | 'own') => {
    if (r === 'own') return
    if (r === 'free') return setStay(stay.changes ? { changes: stay.changes } : {})
    setStay({ from: mondayOf(today), first: 'a', ...stay, runs: [...rhythms[r]] })
  }
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (!where) return
        const stays = act({ type: 'setStay', person: person.id, stay: where === 'both' ? stay : { home: where } })
        // Only who goes by a rhythm has a next time to get ready for.
        const bag = { title: bagWords(t.lang).whose(person.name), person: person.id, things: where === 'both' && stay.runs ? (things ?? '').split('\n') : [] } // prettier-ignore
        const packs = allowed('chores') && things !== undefined && act({ type: 'setRides', event, rides: [], bag })
        say(t.changed(person.name), () => {
          if (packs) packs()
          stays?.()
        })
        onDone()
      }}
    >
      <Chips label={w.lives} value={where} options={[...named, { value: 'both', label: w.both }]} onChange={setWhere} />
      {where === 'both' && (
        <>
          <div>
            <h3 className={`mb-2 ${labelClass}`}>{w.rhythm}</h3>
            <Chips
              label={w.rhythm}
              value={own ? 'own' : (known ?? 'free')}
              options={[
                ...(own ? [{ value: 'own' as const, label: w.own }] : []),
                ...(Object.keys(rhythms) as Rhythm[]).map((r) => ({ value: r, label: w.rhythms[r] })),
                { value: 'free' as const, label: w.free },
              ]}
              onChange={choose}
            />
          </div>
          {stay.runs && (
            <>
              <div>
                <h3 className={`mb-2 ${labelClass}`}>{w.startsAt}</h3>
                <Chips
                  label={w.startsAt}
                  value={stay.first}
                  options={named}
                  onChange={(first) => setStay({ ...stay, first })}
                />
              </div>
              <TextField
                label={w.from}
                type="date"
                required
                value={stay.from}
                onChange={(e) => e.target.value && setStay({ ...stay, from: e.target.value })}
              />
            </>
          )}
          <Weeks stay={stay} set={setStay} />
          {stay.runs && allowed('chores') && <BagField value={things} onChange={setThings} />}
        </>
      )}
      <Button kind="main" type="submit" disabled={!where}>
        {t.save}
      </Button>
    </form>
  )
}
