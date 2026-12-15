import { useState } from 'react'
import type { Area } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { Face, FacePicker } from '../ui/Face'
import { Card } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useSession } from './context'

/** "Would you look after the kitchen?", for the person asked, or for everyone on a shared screen. */
export function AreaRequests() {
  const t = useMessages()
  const say = useSay()
  const { act, household, person, personId, shared } = useSession()
  const [accepting, setAccepting] = useState<string>()
  const waiting = household.areas.filter((a) => a.passing && (shared || a.passing.to === personId))
  const answer = (area: Area, accepts: boolean) => {
    const { from, to } = area.passing!
    const undo = act({ type: 'answer', area: area.id, person: to, on: accepts })
    say(accepts ? t.isYours(area.name, person(to)!.name) : t.staysWith(area.name, person(from)!.name), undo)
  }
  const asked = waiting.find((a) => a.id === accepting)
  return (
    <>
      {waiting.map((area) => {
        const from = person(area.passing!.from)!
        const to = person(area.passing!.to)!
        return (
          <Card
            key={area.id}
            className="flex flex-col gap-3 wide:flex-row wide:flex-wrap wide:items-center wide:justify-between"
          >
            <div className="flex items-center gap-3">
              <Face person={from} size="m" hidden />
              <div className="min-w-0">
                <p>{shared ? t.askedOther(from.name, to.name, area.name) : t.asked(from.name, area.name)}</p>
                {area.includes && <p className="text-soft">{area.includes}</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button kind="main" onClick={() => (shared ? setAccepting(area.id) : answer(area, true))}>
                {t.accept}
              </Button>
              <Button onClick={() => answer(area, false)}>{t.notNow}</Button>
            </div>
          </Card>
        )
      })}
      {asked && (
        <Sheet title={t.whoAreYou} onClose={() => setAccepting(undefined)}>
          <FacePicker
            label={t.whoAreYou}
            people={household.people}
            onPick={(id) => {
              if (id === asked.passing!.to) answer(asked, true)
              setAccepting(undefined)
            }}
          />
        </Sheet>
      )}
    </>
  )
}
