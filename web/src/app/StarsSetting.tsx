// The settings of the home's stars and rewards, and of the school holidays: for the whole home, for whoever may change them.
import { ChevronRight, X } from 'lucide-react'
import { useState } from 'react'
import { addDays } from '../household/days'
import { useMessages } from '../i18n'
import { Button, IconButton, Sheet } from '../ui/controls'
import { Face, FaceButton } from '../ui/Face'
import { CheckField, TextField } from '../ui/fields'
import { Card, CardList, labelClass, Row, Section } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { RewardsList } from './Rewards'
import { schoolWords } from './schoolWords'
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

/** When school is closed: a chore can be left out then. */
export function HolidaysSetting() {
  const t = useMessages()
  const w = schoolWords(t.lang)
  const { household, today, shared, allowed } = useSession()
  const [open, setOpen] = useState(false)
  if (shared || !allowed('chores') || household.missing.includes('chores')) return null
  const next = household.holidays?.find((h) => h.to >= today)
  return (
    <Section title={w.holidays} aria-label={w.holidays}>
      <CardList>
        <li>
          <Row
            compact
            opens
            title={next ? `${t.dayMonth(next.from)} – ${t.dayMonth(next.to)}` : t.add}
            onClick={() => setOpen(true)}
            end={arrow}
          />
        </li>
      </CardList>
      {open && <HolidaysSheet onClose={() => setOpen(false)} />}
    </Section>
  )
}

function HolidaysSheet({ onClose }: { onClose: () => void }) {
  const t = useMessages()
  const w = schoolWords(t.lang)
  const say = useSay()
  const { act, household, today } = useSession()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  // Those that are over go away with the next change.
  const all = (household.holidays ?? []).filter((h) => h.to >= today)
  const set = (holidays: typeof all) => say(t.changed(w.holidays), act({ type: 'setHolidays', holidays }))
  const name = (h: { from: string; to: string }) => `${t.dayMonth(h.from)} – ${t.dayMonth(h.to)}`
  return (
    <Sheet title={w.holidays} onClose={onClose}>
      <p className="text-soft">{w.hint}</p>
      {all.length > 0 && (
        <CardList>
          {all.map((h) => (
            <li key={`${h.from} ${h.to}`} className="flex min-h-12 items-center py-0.5 pr-1.5 pl-4">
              <span className="min-w-0 flex-1">{name(h)}</span>
              <IconButton
                icon={X}
                iconSize="s"
                label={`${t.remove}: ${name(h)}`}
                onClick={() => set(all.filter((x) => x !== h))}
              />
            </li>
          ))}
        </CardList>
      )}
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          set([...all, { from, to }])
          setFrom('')
          setTo('')
        }}
      >
        <div className="grid gap-4 min-[26rem]:grid-cols-2">
          <TextField label={w.from} type="date" required value={from} onChange={(e) => setFrom(e.target.value)} />
          <TextField
            label={w.to}
            type="date"
            required
            min={from > today ? from : today}
            max={from && addDays(from, 199)}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <Button kind="main" type="submit" disabled={!from || !to || to < from}>
          {t.add}
        </Button>
      </form>
    </Sheet>
  )
}
