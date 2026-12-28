import { useState } from 'react'
import { choresOf } from '../household/chores'
import { addDays, mondayOf } from '../household/days'
import { nameProblem } from '../household/people'
import { every, firstDays, type Room } from '../household/rooms'
import { useMessages, type Lang } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { TextField } from '../ui/fields'
import { RoomIcon } from '../ui/RoomIcon'
import { useSay } from '../ui/Toast'
import { Holders, Often } from './Area'
import { useSession } from './context'
import { CardList, labelClass } from '../ui/layout'

type Usual = [room: string, things: [string, number][]]
/** What homes usually clean, and every how many days. */
// prettier-ignore
const usual: Record<Lang, Usual[]> = {
  it: [
    ['Cucina', [['Piano cottura', 3], ['Pavimento', 7], ['Frigorifero', 30], ['Forno', 60], ['Cappa', 180]]],
    ['Bagno', [['Lavandino e WC', 7], ['Doccia', 7], ['Asciugamani puliti', 7], ['Specchio', 14]]],
    ['Soggiorno', [['Aspirapolvere', 7], ['Polvere', 14], ['Finestre', 60]]],
    ['Camera', [['Aspirapolvere', 7], ['Lenzuola', 14], ['Sotto il letto', 30]]],
    ['Cameretta', [['Giochi in ordine', 3], ['Aspirapolvere', 7], ['Lenzuola', 14]]],
    ['Ingresso', [['Pavimento', 7], ['Scarpe in ordine', 7]]],
    ['Lavanderia', [['Pavimento', 14], ['Filtro della lavatrice', 60]]],
  ],
  en: [
    ['Kitchen', [['Hob', 3], ['Floor', 7], ['Fridge', 30], ['Oven', 60], ['Cooker hood', 180]]],
    ['Bathroom', [['Sink and toilet', 7], ['Shower', 7], ['Clean towels', 7], ['Mirror', 14]]],
    ['Living room', [['Vacuum', 7], ['Dust', 14], ['Windows', 60]]],
    ['Bedroom', [['Vacuum', 7], ['Sheets', 14], ['Under the bed', 30]]],
    ['Children’s room', [['Toys tidied', 3], ['Vacuum', 7], ['Sheets', 14]]],
    ['Hall', [['Floor', 7], ['Shoes tidied', 7]]],
    ['Laundry', [['Floor', 14], ['Washing machine filter', 60]]],
  ],
  de: [
    ['Küche', [['Herd', 3], ['Boden', 7], ['Kühlschrank', 30], ['Backofen', 60], ['Dunstabzug', 180]]],
    ['Bad', [['Waschbecken und WC', 7], ['Dusche', 7], ['Frische Handtücher', 7], ['Spiegel', 14]]],
    ['Wohnzimmer', [['Staubsaugen', 7], ['Staubwischen', 14], ['Fenster', 60]]],
    ['Schlafzimmer', [['Staubsaugen', 7], ['Bettwäsche', 14], ['Unter dem Bett', 30]]],
    ['Kinderzimmer', [['Spielzeug aufräumen', 3], ['Staubsaugen', 7], ['Bettwäsche', 14]]],
    ['Flur', [['Boden', 7], ['Schuhe aufräumen', 7]]],
    ['Waschküche', [['Boden', 14], ['Flusensieb der Waschmaschine', 60]]],
  ],
  ru: [
    ['Кухня', [['Плита', 3], ['Пол', 7], ['Холодильник', 30], ['Духовка', 60], ['Вытяжка', 180]]],
    ['Ванная', [['Раковина и туалет', 7], ['Душ', 7], ['Чистые полотенца', 7], ['Зеркало', 14]]],
    ['Гостиная', [['Пропылесосить', 7], ['Вытереть пыль', 14], ['Окна', 60]]],
    ['Спальня', [['Пропылесосить', 7], ['Бельё', 14], ['Под кроватью', 30]]],
    ['Детская', [['Игрушки на место', 3], ['Пропылесосить', 7], ['Бельё', 14]]],
    ['Прихожая', [['Пол', 7], ['Обувь на место', 7]]],
    ['Прачечная', [['Пол', 14], ['Фильтр стиральной машины', 60]]],
  ],
}

interface Planned {
  name: string
  holderIds: string[]
  things: { title: string; days: number; on: boolean }[]
}

/** Which rooms, what and how often, who. */
export default function Plan({ onClose }: { onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household, today } = useSession()
  const [step, setStep] = useState(0)
  const [rooms, setRooms] = useState<Planned[]>([])
  const [own, setOwn] = useState<string[]>([])
  const [name, setName] = useState('')
  const [day, setDay] = useState('')
  const full = household.areas.filter((a) => choresOf(household, a.id).length > 0)
  const free = (room: string) => !nameProblem(full, room)
  const problem = name.trim() ? nameProblem([...full, ...rooms.map((r) => ({ id: r.name, name: r.name }))], name) : undefined // prettier-ignore

  const toggle = (room: string) =>
    setRooms((now) => {
      if (now.some((r) => r.name === room)) return now.filter((r) => r.name !== room)
      const things = usual[t.lang].find(([n]) => n === room)?.[1] ?? []
      const there = household.areas.find((a) => a.name.toLowerCase() === room.toLowerCase())
      return [
        ...now,
        {
          name: room,
          holderIds: there?.holderIds ?? [],
          things: things.map(([title, days]) => ({ title, days, on: true })),
        },
      ]
    })
  const change = (room: Planned, over: Partial<Planned>) =>
    setRooms((now) => now.map((r) => (r === room ? { ...r, ...over } : r)))
  const thing = (room: Planned, i: number, over: Partial<Planned['things'][0]>) =>
    change(room, { things: room.things.map((x, n) => (n === i ? { ...x, ...over } : x)) })

  const chosen = rooms.flatMap((r) => r.things.filter((x) => x.on))
  const finish = () => {
    const days = firstDays(chosen.map((x) => x.days), today, day ? Number(day) : undefined) // prettier-ignore
    const plan: Room[] = rooms.map((r) => ({
      name: r.name,
      holderIds: r.holderIds,
      chores: r.things
        .filter((x) => x.on)
        .map((x) => ({ title: x.title, day: days[chosen.indexOf(x)], repeat: every(x.days, !!day) })),
    }))
    const undo = act({ type: 'addRooms', rooms: plan })
    if (undo) say(chosen.length ? t.planReady(days.filter((d) => d === today).length) : t.added(rooms.map((r) => r.name).join(', ')), undo) // prettier-ignore
    onClose()
  }

  const next = (label: string, go: () => void, disabled = false) => (
    <div className="flex gap-2">
      {step > 0 && <Button onClick={() => setStep(step - 1)}>{t.door.goBack}</Button>}
      <Button kind="main" onClick={go} disabled={disabled} className="flex-1">
        {label}
      </Button>
    </div>
  )

  if (step === 0)
    return (
      <Sheet key={0} title={t.whichRooms} onClose={onClose}>
        <div role="group" aria-label={t.whichRooms} className="flex flex-wrap gap-2">
          {[...usual[t.lang].map(([n]) => n).filter(free), ...own].map((room) => (
            <button
              key={room}
              type="button"
              aria-pressed={rooms.some((r) => r.name === room)}
              onClick={() => toggle(room)}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-card px-4 py-2 aria-pressed:border-link aria-pressed:bg-tint"
            >
              <RoomIcon name={room} />
              {room}
            </button>
          ))}
        </div>
        <form
          className="flex items-start gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const room = name.trim()
            if (!room || problem) return
            const known = usual[t.lang].find(([n]) => n.toLowerCase() === room.toLowerCase())?.[0] ?? room
            if (known === room && !own.includes(room) && !usual[t.lang].some(([n]) => n === room))
              setOwn([...own, room])
            toggle(known)
            setName('')
          }}
        >
          <div className="min-w-0 flex-1">
            <TextField
              label={t.anotherRoom}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="off"
              error={problem && t.errors[problem]}
            />
          </div>
          <Button type="submit" disabled={!name.trim() || !!problem} className="mt-[1.625rem] min-h-12">
            {t.add}
          </Button>
        </form>
        {next(t.door.next, () => setStep(1), !rooms.length)}
      </Sheet>
    )

  if (step === 1)
    return (
      <Sheet key={1} title={t.whatAndHowOften} onClose={onClose}>
        {rooms.map((r) => (
          <section key={r.name}>
            <h3 className={`mb-2 px-1 ${labelClass}`}>{r.name}</h3>
            {r.things.length ? (
              <CardList>
                {r.things.map((x, i) => (
                  <li key={x.title} className="flex min-h-14 items-center gap-2 pr-3 pl-4">
                    <label className="flex min-h-14 min-w-0 flex-1 items-center gap-3">
                      <input
                        type="checkbox"
                        checked={x.on}
                        onChange={(e) => thing(r, i, { on: e.target.checked })}
                        className="size-6 shrink-0 accent-(--act)"
                      />
                      <span className="min-w-0 break-words">{x.title}</span>
                    </label>
                    <Often
                      label={t.howOften(x.title)}
                      repeat={every(x.days, false)}
                      onChange={(days) => thing(r, i, { days })}
                    />
                  </li>
                ))}
              </CardList>
            ) : (
              <p className="px-1 text-soft">{t.thingsLater}</p>
            )}
          </section>
        ))}
        {next(t.door.next, () => setStep(2))}
      </Sheet>
    )

  return (
    <Sheet key={2} title={t.who} onClose={onClose}>
      {rooms.map((r) => (
        <Holders
          key={r.name}
          label={r.name}
          hint={r.holderIds.length === 0 ? t.noOne : r.holderIds.length > 1 ? t.inTurns : undefined}
          ids={r.holderIds}
          onTap={(id) =>
            change(r, {
              holderIds: r.holderIds.includes(id) ? r.holderIds.filter((p) => p !== id) : [...r.holderIds, id],
            })
          }
        />
      ))}
      {chosen.some((x) => x.days >= 7) && (
        <div>
          <h3 className={`mb-2 ${labelClass}`}>{t.cleaningDay}</h3>
          <Chips
            label={t.cleaningDay}
            value={day}
            onChange={setDay}
            options={[
              { value: '', label: t.noDay },
              ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({
                value: String(i),
                label: t.shortDay(addDays(mondayOf(today), i)).name,
              })),
            ]}
          />
        </div>
      )}
      {next(t.createPlan(chosen.length), finish)}
    </Sheet>
  )
}
