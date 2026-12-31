import { useState } from 'react'
import type { OnDay } from '../household/calendars'
import { whose } from '../household/chores'
import { rideAt, rideOf, ways, type Way } from '../household/rides'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { Face, FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { bagOf } from '../household/bags'
import { BagField, thingsOf } from './Bag'
import { bagWords } from './bagWords'
import { useSession } from './context'
import { useTimeLabel } from './timeFormat'
import { labelClass } from '../ui/layout'

/** An appointment, and who brings someone there and back. */
export default function EventSheet({ event, personId, people: whom, onClose }: OnDay & { onClose: () => void }) {
  const t = useMessages()
  const timeLabel = useTimeLabel()
  const say = useSay()
  const { act, household, person } = useSession()
  const [who, setWho] = useState(() => {
    const now = (way: Way) => {
      const ride = rideOf(household, event.id, way)
      return ride && whose(ride)
    }
    return { there: now('there'), back: now('back') }
  })
  const [things, setThings] = useState(thingsOf(household, event.id))
  const times = ways.map((way) => {
    const { time } = rideAt(event, way)
    return time && timeLabel(time)
  })
  const owners = (whom.length ? whom : [personId]).map(person).filter((p) => !!p)
  const people = household.people.filter((p) => p.id !== personId)

  const save = () => {
    const rides = ways.flatMap((way) => {
      const chosen = who[way]
      if (chosen === undefined) return []
      const title = t.goesChore[way](event.title, person(personId)?.name)
      return [{ way, title, day: rideAt(event, way).day, person: chosen }]
    })
    const packs = bagOf(household, event.id)
    const bag = things === undefined ? undefined : { title: bagWords(t.lang).bag(event.title), person: packs ? packs.holderId : personId, things: things.split('\n') } // prettier-ignore
    const undo = act({ type: 'setRides', event: event.id, rides, bag })
    if (undo) say(t.changed(event.title), undo)
    onClose()
  }
  return (
    <Sheet title={event.title} onClose={onClose}>
      <p className="-mt-3 flex items-center gap-2 text-soft">
        {owners.map((p) => (
          <Face key={p.id} person={p} hidden />
        ))}
        {[...owners.map((p) => p.name), times[0] ? [...new Set(times)].join(' – ') : t.allDay, event.place]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {ways.map((way) => (
        <div key={way}>
          <h3 className={`mb-1 ${labelClass}`}>{t.goes[way]()}</h3>
          <FacePicker
            label={t.goes[way]()}
            people={people}
            anyone={t.anyone}
            chosen={who[way]}
            // A second tap takes the choice away: nobody has to go.
            onPick={(id) => setWho({ ...who, [way]: who[way] === id ? undefined : id })}
          />
        </div>
      ))}
      <BagField value={things} onChange={setThings} />
      <Button kind="main" onClick={save}>
        {t.save}
      </Button>
    </Sheet>
  )
}
