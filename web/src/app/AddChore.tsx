import { useState } from 'react'
import { addChore } from '../household/chores'
import { addDays } from '../household/days'
import type { Repeat } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet, TextField } from '../ui/controls'
import { FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { newId, useSession } from './context'

const repeats = {
  once: undefined,
  daily: { days: 1, from: 'fixed' },
  weekly: { days: 7, from: 'fixed' },
  loosely: { days: 14, from: 'elastic' },
} satisfies Record<string, Repeat | undefined>

export function AddChore({ onClose }: { onClose: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { store, household, today } = useSession()
  const [title, setTitle] = useState('')
  const [who, setWho] = useState<string | null>()
  const [day, setDay] = useState(today)
  const [areaId, setAreaId] = useState('')
  const [repeat, setRepeat] = useState<keyof typeof repeats>('once')
  const holders = household.areas.find((a) => a.id === areaId)?.holderIds ?? []
  const tomorrow = addDays(today, 1)

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const undo = store.act((h) =>
      addChore(h, newId(), { title, day, holderId: who, areaId: areaId || undefined, repeat: repeats[repeat] }),
    )
    say(t.added(title.trim()), undo)
    onClose()
  }

  return (
    <Sheet title={t.newChore} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-5">
        <TextField
          label={t.what}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          enterKeyHint="done"
          autoComplete="off"
        />
        <div>
          <p className="mb-1 text-sm font-medium text-soft">{t.who}</p>
          <FacePicker
            label={t.who}
            people={household.people}
            anyone={t.anyone}
            chosen={who !== undefined ? who : holders.length === 1 ? holders[0] : null}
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
              min={today}
              value={day}
              onChange={(e) => e.target.value && setDay(e.target.value)}
              className="min-h-11 rounded-xl border border-line bg-card px-4"
            />
          </div>
        </div>
        <details className="group">
          <summary className="flex min-h-11 items-center text-sm font-medium text-soft">{t.more}</summary>
          <div className="flex flex-col gap-4 pt-2">
            <div>
              <p className="mb-2 text-sm font-medium text-soft">{t.repeats}</p>
              <Chips
                label={t.repeats}
                value={repeat}
                onChange={setRepeat}
                options={(Object.keys(repeats) as (keyof typeof repeats)[]).map((value) => ({
                  value,
                  label: t[value],
                }))}
              />
            </div>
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
          </div>
        </details>
        <Button kind="main" type="submit" disabled={!title.trim()}>
          {t.add}
        </Button>
      </form>
    </Sheet>
  )
}
