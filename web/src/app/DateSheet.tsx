import { Gift } from 'lucide-react'
import { useState } from 'react'
import { nextTime } from '../household/dates'
import { daysBetween } from '../household/days'
import { accounts } from '../household/lists'
import { itemKey } from '../household/shopping'
import type { HomeDate } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { CheckField, TextField } from '../ui/fields'
import { FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { useDateName } from './Dates'
import { ListSheet } from './ListSheet'
import { labelClass } from '../ui/layout'

/** Adds a date, or changes the one it is given. */
export default function DateSheet({ date, onClose }: { date?: HomeDate; onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const called = useDateName()
  const { act, household, lists, personId, shared, today } = useSession()
  const [kind, setKind] = useState<'birthday' | 'other'>(!date || date.birthday ? 'birthday' : 'other')
  const [person, setPerson] = useState(date?.personId ?? null)
  const [name, setName] = useState(date?.personId ? '' : (date?.name ?? ''))
  const [day, setDay] = useState(date?.day ?? '')
  const [yearly, setYearly] = useState(date?.yearly ?? false)
  const [giving, setGiving] = useState(false)
  const birthday = kind === 'birthday'
  const known = household.people.find((p) => p.id === person)
  const shown = birthday && known ? known.name : name.trim()
  // A day that is over never comes, unless it is yearly. Nobody is born in the future.
  const wrong = !!day && (birthday ? day > today : !yearly && day < today)

  const present = date && t.presentFor(date.name)
  const list = present && lists.find((l) => itemKey(l.name) === itemKey(present))
  if (giving && date) {
    const others = accounts(household, personId).filter((p) => p.id !== date.personId)
    return <ListSheet first={{ name: present!, with: others.map((p) => p.id) }} onClose={onClose} />
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!shown || !day || wrong) return
    const input = { name: shown, day, yearly: birthday || yearly, birthday, person: birthday && known ? person : null }
    const undo = act(date ? { type: 'changeDate', date: date.id, ...input } : { type: 'addDate', ...input })
    const left = daysBetween(today, nextTime(input, today))
    if (undo) say(`${called(input)}: ${(left ? t.inDays(left) : t.today).toLowerCase()}`, undo)
    onClose()
  }

  return (
    <Sheet title={date ? called(date) : t.newDate} onClose={onClose}>
      {date?.birthday && !shared && date.personId !== personId && (
        <Button
          onClick={() => {
            if (!list) return setGiving(true)
            onClose()
            location.hash = `#/lists/${list.id}`
          }}
          className="flex items-center justify-center gap-2"
        >
          <Gift aria-hidden className="size-5" strokeWidth={1.75} />
          {t.presentIdeas}
        </Button>
      )}
      <form onSubmit={save} className="flex flex-col gap-5">
        <Chips
          label={t.whatDate}
          value={kind}
          onChange={setKind}
          options={[
            { value: 'birthday', label: t.birthday },
            { value: 'other', label: t.otherDate },
          ]}
        />
        {birthday && (
          <div>
            <p className={`mb-1 ${labelClass}`}>{t.whoseBirthday}</p>
            <FacePicker
              label={t.whoseBirthday}
              people={household.people}
              chosen={person ?? undefined}
              onPick={(id) => setPerson(id === person ? null : id)}
            />
          </div>
        )}
        {!(birthday && known) && (
          <TextField
            label={birthday ? t.orAnother : t.what}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
            maxLength={60}
          />
        )}
        <TextField
          label={birthday ? t.dayOfBirth : t.when}
          type="date"
          value={day}
          max={birthday ? today : undefined}
          note={birthday ? t.birthHint : undefined}
          onChange={(e) => setDay(e.target.value)}
          error={wrong ? (birthday ? t.notYet : t.isOver) : undefined}
        />
        {!birthday && <CheckField label={t.everyYear} on={yearly} set={setYearly} />}
        <Button kind="main" type="submit" disabled={!shown || !day || wrong}>
          {date ? t.save : t.add}
        </Button>
        {date && (
          <Button
            kind="quiet"
            onClick={() => {
              say(t.removed(called(date)), act({ type: 'removeDate', date: date.id }))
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
