import { useState } from 'react'
import type { Homes, Which } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips } from '../ui/controls'
import { CheckField, TextField } from '../ui/fields'
import { Card, labelClass, Section } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { chooseHere } from './here'
import { homeWords } from './homeWords'

const plain = (name: string) => name.trim().toLowerCase()

/** One of the two homes, or both. */
function PickHome({
  label,
  value,
  onChange,
}: {
  label: string
  value: Which | 'both'
  onChange: (home: Which | 'both') => void
}) {
  const w = homeWords(useMessages().lang)
  const homes = useSession().household.homes!
  return (
    <Chips
      label={label}
      value={value}
      options={[
        { value: 'a', label: homes.a },
        { value: 'b', label: homes.b },
        { value: 'both', label: w.both },
      ]}
      onChange={onChange}
    />
  )
}

/** Where a room is, in its form. */
export function RoomHome({ value, onChange }: { value: Which | ''; onChange: (home: Which | '') => void }) {
  const w = homeWords(useMessages().lang)
  return (
    <div>
      <p className={`mb-2 ${labelClass}`}>{w.lives}</p>
      <PickHome label={w.lives} value={value || 'both'} onChange={(home) => onChange(home === 'both' ? '' : home)} />
    </div>
  )
}

/** Where a shared screen is, so that it shows what there is to do there. */
export function ScreenHome() {
  const w = homeWords(useMessages().lang)
  const { household } = useSession()
  return (
    <Section title={w.screen}>
      <PickHome label={w.screen} value={household.here ?? 'both'} onChange={chooseHere} />
    </Section>
  )
}

/** One home or two, for whoever may change the people. */
export function HomesSetting() {
  const t = useMessages()
  const w = homeWords(t.lang)
  const say = useSay()
  const { act, household } = useSession()
  const homes = household.homes
  const [names, setNames] = useState<Homes>(homes ?? { a: w.first, b: w.second })
  const same = plain(names.a) === plain(names.b)
  const changed = homes && (homes.a !== names.a.trim() || homes.b !== names.b.trim())
  const put = (next: Homes | null) => say(t.changed(w.setting), act({ type: 'setHomes', homes: next }))
  const field = (which: keyof Homes, label: string) => (
    <TextField
      label={label}
      value={names[which]}
      // A person's entry in OpenTodo says them, with these between.
      onChange={(e) => setNames({ ...names, [which]: e.target.value.replace(/[/;]/g, '') })}
      maxLength={40}
      autoComplete="off"
      required
      error={which === 'b' && same ? w.same : undefined}
    />
  )
  return (
    <Section title={w.setting}>
      <CheckField label={w.show} hint={w.hint} on={!!homes} set={(on) => put(on ? names : null)} />
      {homes && (
        <Card>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (!same) put({ a: names.a.trim(), b: names.b.trim() })
            }}
          >
            {field('a', w.first)}
            {field('b', w.second)}
            {changed && (
              <Button kind="main" type="submit" disabled={same || !names.a.trim() || !names.b.trim()}>
                {t.save}
              </Button>
            )}
          </form>
        </Card>
      )}
    </Section>
  )
}
