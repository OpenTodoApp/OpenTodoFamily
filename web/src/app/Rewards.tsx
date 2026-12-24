// What stars can be spent on (OpenSpec change rewards): one person's rewards, to ask for them, and the home's list, to
// change it. Someone else says yes in Today, see SayYes.tsx.
import { ChevronRight, Minus, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { freeStars } from '../household/stars'
import type { Hue, Reward } from '../household/types'
import { useMessages } from '../i18n'
import { Button, IconButton, Sheet } from '../ui/controls'
import { Drawing } from '../ui/Drawing'
import { Face } from '../ui/Face'
import { TextField } from '../ui/fields'
import { CardList, labelClass, Section } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { StarMark } from './Stars'
import { starWords } from './starWords'

/** The drawings a reward can have, each in its colour. */
const drawings: Record<string, Hue> = {
  icecream: 'pink',
  pizza: 'orange',
  music: 'violet',
  tent: 'green',
  gamepad: 'blue',
  book: 'teal',
  ball: 'red',
  bike: 'blue',
  palette: 'yellow',
  headphones: 'violet',
  coffee: 'orange',
  flower: 'pink',
  plane: 'teal',
  heart: 'red',
}

export function RewardDrawing({ icon, className = 'size-10' }: { icon?: string; className?: string }) {
  const name = icon && icon in drawings ? icon : 'heart'
  return (
    <span
      className={`drawn shrink-0 ${className}`}
      style={{ '--c': `var(--${drawings[name]}-full)` } as React.CSSProperties}
    >
      <Drawing name={name} className="size-full" />
    </span>
  )
}

export function Price({ stars, className = '' }: { stars: number; className?: string }) {
  const t = useMessages()
  return (
    <span className={`inline-flex items-center gap-1 font-semibold tabular-nums ${className}`}>
      <StarMark className="size-4.5" />
      <span aria-hidden>{stars}</span>
      <span className="sr-only">{t.stars(stars)}</span>
    </span>
  )
}

/** One person's rewards: what they have to spend, and the list with a way to ask for each. */
export default function RewardsSheet({ who, onClose }: { who: string; onClose: () => void }) {
  const m = useMessages()
  const t = starWords(m.lang)
  const say = useSay()
  const { act, allowed, household, person, personId, shared } = useSession()
  const [changing, setChanging] = useState(false)
  const rewards = household.rewards
  const of = person(who)
  if (!rewards || !of) return null
  if (changing) return <RewardsList onClose={() => setChanging(false)} />
  const free = freeStars(household, who)
  const waiting = (household.stars?.waiting ?? []).reduce((n, w) => (w.personId === who ? n + w.stars : n), 0)
  const wishes = rewards.asked.filter((w) => w.personId === who)
  const had = rewards.had.filter((w) => w.personId === who).slice(0, 5)
  const wishFor = (r: Reward) => wishes.find((w) => w.name === r.name)
  // What was asked stays here, also when the home took it off its list or gave it another name.
  const shown = [...wishes.filter((w) => !rewards.list.some((r) => r.name === w.name)), ...rewards.list]
  return (
    <Sheet title={who === personId && !shared ? t.rewards : t.rewardsOf(of.name)} onClose={onClose}>
      <div className="flex items-center gap-4">
        <Face person={of} size="l" hidden />
        <div>
          <p className="flex items-center gap-2 font-display text-4xl leading-none font-bold tabular-nums">
            <StarMark className="size-8" />
            {rewards.left[who] ?? 0} <span className="font-sans text-base font-normal text-soft">{t.toSpend}</span>
          </p>
          {waiting > 0 && <p className="mt-1 text-soft">{t.waiting(waiting)}</p>}
        </div>
      </div>
      {shown.length === 0 && <p className="text-soft">{t.none}</p>}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3">
        {shown.map((r) => {
          const wish = wishFor(r)
          return (
            <li key={r.id} className="flex flex-col gap-2 rounded-card bg-card p-4">
              <RewardDrawing icon={r.icon} className="size-16" />
              <span className="flex-1 leading-snug font-semibold break-words">{r.name}</span>
              <span className="flex items-center gap-2">
                <Price stars={wish?.stars ?? r.stars} />
                {wish && <span className="text-sm text-soft">{t.asked}</span>}
              </span>
              {wish ? (
                <Button
                  aria-label={`${t.takeBack}: ${r.name}`}
                  onClick={() => act({ type: 'dropReward', reward: wish.id, person: who })}
                >
                  {t.takeBack}
                </Button>
              ) : free >= r.stars ? (
                <Button
                  kind="main"
                  aria-label={`${t.ask}: ${r.name}`}
                  onClick={() => say(t.askedToast(r.name), act({ type: 'askReward', reward: r.id, person: who }))}
                >
                  {t.ask}
                </Button>
              ) : (
                <div className="flex min-h-11 flex-col justify-center gap-1.5">
                  <span aria-hidden className="h-2.5 overflow-hidden rounded-full bg-well">
                    <span
                      className="block h-full rounded-full bg-(--yellow-full)"
                      style={{ width: `${(Math.max(0, free) / r.stars) * 100}%` }}
                    />
                  </span>
                  <span className="text-sm text-soft">{t.toGo(r.stars - free)}</span>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {had.length > 0 && (
        <Section title={t.had} level={3}>
          <CardList>
            {had.map((w) => (
              <li key={w.id} className="flex min-h-12 items-center gap-3 px-4 py-2">
                <RewardDrawing icon={w.icon} className="size-7" />
                <span className="min-w-0 flex-1 break-words">{w.name}</span>
                <Price stars={w.stars} />
              </li>
            ))}
          </CardList>
        </Section>
      )}
      {!shared && allowed('people') && (
        <Button kind="quiet" onClick={() => setChanging(true)} className="-ml-4 self-start">
          {t.theList}
          <ChevronRight aria-hidden className="ml-1 inline size-4" strokeWidth={1.75} />
        </Button>
      )}
    </Sheet>
  )
}

/** The home's list, for whoever may change it. A tap on one opens it in the form below. */
export function RewardsList({ onClose }: { onClose: () => void }) {
  const m = useMessages()
  const t = starWords(m.lang)
  const say = useSay()
  const { act, household } = useSession()
  const [one, setOne] = useState<Partial<Reward>>()
  const list = household.rewards?.list ?? []
  const ideas = t.ideas.filter(([name]) => !list.some((r) => r.name === name))
  const add = (name: string, stars: number, icon: string) => {
    const undo = act({ type: 'addReward', name, stars, icon })
    if (undo) say(m.added(name), undo)
  }
  if (one) return <RewardForm reward={one} onClose={() => setOne(undefined)} />
  return (
    <Sheet title={t.theList} onClose={onClose}>
      {list.length > 0 && (
        <CardList>
          {list.map((r) => (
            <li key={r.id} className="flex items-center pr-1.5">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setOne(r)}
                className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 py-2 text-left"
              >
                <RewardDrawing icon={r.icon} className="size-8" />
                <span className="min-w-0 flex-1 break-words">{r.name}</span>
                <Price stars={r.stars} />
              </button>
              <IconButton
                icon={X}
                iconSize="s"
                label={`${m.remove}: ${r.name}`}
                onClick={() => say(m.removed(r.name), act({ type: 'removeReward', reward: r.id }))}
              />
            </li>
          ))}
        </CardList>
      )}
      {list.length < 4 && ideas.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {ideas.map(([name, stars, icon]) => (
            <li key={name}>
              <Button onClick={() => add(name, stars, icon)} className="flex items-center gap-2 text-left text-sm">
                <RewardDrawing icon={icon} className="size-6" />
                {name}
                <Price stars={stars} />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button kind="main" onClick={() => setOne({})}>
        {t.newReward}
      </Button>
    </Sheet>
  )
}

function RewardForm({ reward, onClose }: { reward: Partial<Reward>; onClose: () => void }) {
  const m = useMessages()
  const t = starWords(m.lang)
  const say = useSay()
  const { act } = useSession()
  const [name, setName] = useState(reward.name ?? '')
  const [stars, setStars] = useState(reward.stars ?? 10)
  const [icon, setIcon] = useState(reward.icon ?? 'heart')
  const by = (n: number) => setStars(Math.min(999, Math.max(1, stars + n)))
  return (
    <Sheet title={reward.id ? reward.name : t.newReward} onClose={onClose}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          const input = { name: name.trim(), stars, icon }
          const undo = act(
            reward.id ? { type: 'changeReward', reward: reward.id, ...input } : { type: 'addReward', ...input },
          )
          if (undo) say(reward.id ? m.changed(input.name) : m.added(input.name), undo)
          onClose()
        }}
      >
        <TextField
          label={m.what}
          value={name}
          maxLength={60}
          autoFocus={!reward.id}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
        />
        <div className="flex items-center gap-3">
          <span id="reward-price" className={`min-w-0 flex-1 ${labelClass}`}>
            {t.price}
          </span>
          <IconButton icon={Minus} label={t.cheaper} disabled={stars <= 1} onClick={() => by(-1)} />
          <span className="flex items-center gap-1.5">
            <StarMark />
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              required
              aria-labelledby="reward-price"
              value={stars || ''}
              onChange={(e) => setStars(Math.min(999, Math.max(0, Math.floor(Number(e.target.value)))))}
              className="min-h-11 w-16 rounded-xl border border-edge bg-card text-center text-xl font-semibold tabular-nums"
            />
          </span>
          <IconButton icon={Plus} label={t.dearer} disabled={stars >= 999} onClick={() => by(1)} />
        </div>
        <div>
          <p className={`mb-2 ${labelClass}`}>{t.drawing}</p>
          <div
            role="group"
            aria-label={t.drawing}
            className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-2"
          >
            {Object.keys(drawings).map((d, i) => (
              <button
                key={d}
                type="button"
                aria-label={`${t.drawing} ${i + 1}`}
                aria-pressed={d === icon}
                onClick={() => setIcon(d)}
                className={`grid h-13 place-items-center rounded-xl border ${d === icon ? 'border-2 border-act bg-tint' : 'border-line bg-card'}`}
              >
                <RewardDrawing icon={d} className="size-9" />
              </button>
            ))}
          </div>
        </div>
        <Button kind="main" type="submit" disabled={!name.trim()}>
          {reward.id ? m.save : m.add}
        </Button>
      </form>
    </Sheet>
  )
}
