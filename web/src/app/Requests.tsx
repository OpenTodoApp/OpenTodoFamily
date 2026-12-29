import { useState } from 'react'
import type { Area } from '../household/types'
import { useMessages } from '../i18n'
import { plainText } from '../household/plain'
import { Button, Sheet } from '../ui/controls'
import { Face, FacePicker } from '../ui/Face'
import { Card } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useSession } from './context'

/**
 * "Would you look after the kitchen?", for the person asked, or for everyone on a shared screen. When someone offered to
 * take it, whoever holds it is the one asked.
 */
export function AreaRequests() {
  const t = useMessages()
  const say = useSay()
  const { act, household, person, personId, shared } = useSession()
  const [accepting, setAccepting] = useState<string>()
  const askedOf = (area: Area) => (area.passing!.offered ? area.passing!.from : area.passing!.to)
  const waiting = household.areas.filter((a) => a.passing && (shared || askedOf(a) === personId))
  const answer = (area: Area, accepts: boolean) => {
    const { from, to } = area.passing!
    const undo = act({ type: 'answer', area: area.id, person: askedOf(area), on: accepts })
    say(accepts ? t.isYours(area.name, person(to)!.name) : t.staysWith(area.name, person(from)!.name), undo)
  }
  const asked = waiting.find((a) => a.id === accepting)
  return (
    <>
      {waiting.map((area) => {
        const offered = area.passing!.offered
        // Whoever asked, and whoever is asked.
        const from = person(offered ? area.passing!.to : area.passing!.from)!
        const to = person(offered ? area.passing!.from : area.passing!.to)!
        return (
          <Card
            key={area.id}
            className="flex flex-col gap-2 px-3 py-2.5 wide:flex-row wide:flex-wrap wide:items-center wide:justify-between"
          >
            <div className="flex items-center gap-3">
              <Face person={from} size="m" hidden />
              <div className="min-w-0">
                <p className="leading-snug">
                  {offered
                    ? shared
                      ? t.offeredOther(from.name, to.name, area.name)
                      : t.offered(from.name, area.name)
                    : shared
                      ? t.askedOther(from.name, to.name, area.name)
                      : t.asked(from.name, area.name)}
                </p>
                {area.includes && <p className="truncate text-sm text-soft">{plainText(area.includes)}</p>}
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
              if (id === askedOf(asked)) answer(asked, true)
              setAccepting(undefined)
            }}
          />
        </Sheet>
      )}
    </>
  )
}
