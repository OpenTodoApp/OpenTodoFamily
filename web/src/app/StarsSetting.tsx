// The settings of the home's stars and rewards, for whoever may change them.
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useMessages } from '../i18n'
import { Face, FaceButton } from '../ui/Face'
import { CheckField, TextField } from '../ui/fields'
import { Card, CardList, labelClass, Row, Section } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { RewardsList } from './Rewards'
import { starWords } from './starWords'

const arrow = <ChevronRight aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />

/** Each person's stars, on or off for the whole home, and with them their name, whose wait for a yes, and rewards. */
export default function StarsSetting() {
  const t = useMessages()
  const w = starWords(t.lang)
  const say = useSay()
  const { act, household, personId, shared, allowed } = useSession()
  const [open, setOpen] = useState(false)
  const stars = household.stars
  const [name, setName] = useState(stars?.name ?? '')
  if (shared || !allowed('people')) return null
  const waitFor = stars?.waitFor ?? []
  const called = () => {
    if (name.trim() === (stars?.name ?? '')) return
    say(t.changed(w.setting), act({ type: 'setStarsName', name: name.trim() }))
  }
  return (
    <Section title={w.setting}>
      <Card className="flex flex-col gap-5">
        <CheckField
          label={w.show}
          hint={w.hint}
          on={!!stars}
          set={(on) => say(t.changed(w.setting), act({ type: 'setStars', on }))}
        />
        {stars && (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                called()
              }}
            >
              <TextField
                label={w.name}
                hint={w.stars}
                value={name}
                maxLength={20}
                autoComplete="off"
                enterKeyHint="done"
                onChange={(e) => setName(e.target.value)}
                onBlur={called}
              />
            </form>
            {household.people.length > 1 && !waitFor.includes(personId) && (
              <div>
                <p className={labelClass}>{w.waitFor}</p>
                <p className="mb-2 text-sm text-soft">{w.waitForHint}</p>
                <div role="group" aria-label={w.waitFor} className="flex flex-wrap gap-1">
                  {household.people
                    .filter((p) => p.id !== personId)
                    .map((p) => (
                      <FaceButton
                        key={p.id}
                        aria-pressed={waitFor.includes(p.id)}
                        name={p.name}
                        face={<Face person={p} size="m" hidden />}
                        onClick={() =>
                          say(
                            t.changed(w.setting),
                            act({
                              type: 'setStarsWait',
                              waitFor: waitFor.includes(p.id)
                                ? waitFor.filter((id) => id !== p.id)
                                : [...waitFor, p.id],
                            }),
                          )
                        }
                      />
                    ))}
                </div>
              </div>
            )}
            <CheckField
              label={w.setRewards}
              hint={w.setRewardsHint}
              on={!!household.rewards}
              set={(on) => say(t.changed(w.rewards), act({ type: 'setRewards', on }))}
            />
          </>
        )}
      </Card>
      {stars && household.rewards && (
        <CardList>
          <li>
            <Row compact opens title={w.theList} onClick={() => setOpen(true)} end={arrow} />
          </li>
        </CardList>
      )}
      {open && <RewardsList onClose={() => setOpen(false)} />}
    </Section>
  )
}
