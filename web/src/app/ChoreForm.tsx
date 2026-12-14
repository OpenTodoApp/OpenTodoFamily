import { useState } from 'react'
import { monthly, usualHolder } from '../household/chores'
import { addDays } from '../household/days'
import type { Chore, Repeat } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet, TextField } from '../ui/controls'
import { Face, FaceButton, FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'

const repeats = {
  once: undefined,
  daily: { days: 1, from: 'fixed' },
  weekly: { days: 7, from: 'fixed' },
  loosely: { days: 14, from: 'elastic' },
  monthly,
} satisfies Record<string, Repeat | undefined>
type Often = keyof typeof repeats

const often = (r?: Repeat): Often | 'other' =>
  r?.rule
    ? r.rule === monthly.rule
      ? 'monthly'
      : 'other'
    : ((Object.keys(repeats) as Often[]).find((k) => {
        const p: Repeat | undefined = repeats[k]
        return p?.days === r?.days && p?.from === r?.from
      }) ?? 'other')

/** Adds a chore, or changes the one it is given. */
export function ChoreForm({ chore, onClose }: { chore?: Chore; onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household, today } = useSession()
  const [title, setTitle] = useState(chore?.title ?? '')
  const [who, setWho] = useState<string | null | undefined>(chore?.holderId)
  const [day, setDay] = useState(chore?.day ?? today)
  const [areaId, setAreaId] = useState(chore?.areaId ?? '')
  const [repeat, setRepeat] = useState(() => often(chore?.repeat))
  const [doneMeans, setDoneMeans] = useState(chore?.doneMeans ?? '')
  const [order, setOrder] = useState(chore?.turns ?? [])
  const tomorrow = addDays(today, 1)
  const usual = who !== undefined ? who : usualHolder(household, areaId)
  const turns = repeat !== 'once' && order.length > 1 ? order : undefined
  const holderId = turns && !turns.includes(usual ?? '') ? turns[0] : usual
  const turn = (id: string) =>
    setOrder((now) => {
      if (now.includes(id)) return now.filter((p) => p !== id)
      return !now.length && holderId && holderId !== id ? [holderId, id] : [...now, id]
    })
  const kept = chore?.repeat
  const every = kept && (kept.rule ? t.asInOpenTodo : t.everyDays(kept.days))

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const input = {
      title: title.trim(),
      day,
      holderId,
      areaId: areaId || undefined,
      repeat: repeat === 'other' ? kept : repeats[repeat],
      doneMeans: doneMeans.trim() || undefined,
      turns,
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
        <div>
          <p className="mb-1 text-sm font-medium text-soft">{turns ? t.whoseTurn : t.who}</p>
          <FacePicker
            label={turns ? t.whoseTurn : t.who}
            people={turns ? household.people.filter((p) => turns.includes(p.id)) : household.people}
            anyone={turns ? undefined : t.anyone}
            chosen={holderId}
            onPick={setWho}
          />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-soft">{t.when}</p>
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
        <details open={!!chore}>
          <summary className="flex min-h-11 items-center text-sm font-medium text-soft">{t.more}</summary>
          <div className="flex flex-col gap-4 pt-2">
            <div>
              <p className="mb-2 text-sm font-medium text-soft">{t.repeats}</p>
              <Chips
                label={t.repeats}
                value={repeat}
                onChange={setRepeat}
                options={[
                  ...(Object.keys(repeats) as Often[]).map((value) => ({ value, label: t[value] })),
                  ...(every && often(kept) === 'other' ? [{ value: 'other' as const, label: every }] : []),
                ]}
              />
            </div>
            {repeat !== 'once' && household.people.length > 1 && (
              <div>
                <p className="mb-1 text-sm font-medium text-soft">{t.inTurns}</p>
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
            {household.areas.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium text-soft">{t.area}</p>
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
            <TextField
              label={t.doneMeans}
              hint={t.optional}
              value={doneMeans}
              onChange={(e) => setDoneMeans(e.target.value)}
              autoComplete="off"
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
