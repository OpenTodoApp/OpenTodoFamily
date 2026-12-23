import { useState } from 'react'
import type { Homes } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { CheckField, TextField } from '../ui/fields'
import { Card, Section } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { homeWords } from './homeWords'

const plain = (name: string) => name.trim().toLowerCase()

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
