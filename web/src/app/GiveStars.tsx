// Stars by hand (OpenSpec change stars-by-hand): for something that was on no list, or to put right what was counted wrong.
import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { starsOf } from '../household/stars'
import type { Person } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, IconButton, Sheet } from '../ui/controls'
import { TextField } from '../ui/fields'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { StarMark } from './Stars'
import { starWords } from './starWords'

export default function GiveStars({ to, onClose }: { to: Person; onClose: () => void }) {
  const t = starWords(useMessages().lang)
  const say = useSay()
  const { act, household } = useSession()
  const [how, setHow] = useState<'give' | 'take'>('give')
  const [chosen, setChosen] = useState(1)
  const [why, setWhy] = useState('')
  // Nobody has fewer than none.
  const has = starsOf(household, to.id)
  const most = how === 'take' ? Math.min(10, has) : 10
  const stars = Math.min(chosen, most)
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const name = why.trim()
    if (!name || !stars) return
    const undo = act({ type: 'giveStars', person: to.id, stars: how === 'give' ? stars : -stars, name })
    if (undo) say(`${to.name}: ${how === 'give' ? '+' : '−'}${stars}`, undo)
    onClose()
  }
  return (
    <Sheet title={t.starsFor(to.name)} onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-5">
        {has > 0 && (
          <Chips
            label={t.starsFor(to.name)}
            value={how}
            onChange={setHow}
            options={[
              { value: 'give', label: t.give },
              { value: 'take', label: t.take },
            ]}
          />
        )}
        <div className="flex items-center justify-center gap-3">
          <IconButton icon={Minus} label={t.fewer} disabled={stars <= 1} onClick={() => setChosen(stars - 1)} />
          <output
            aria-label={household.stars?.name ?? t.stars}
            className="flex min-w-20 items-center justify-center gap-2 text-3xl font-semibold tabular-nums"
          >
            <StarMark className="size-7" />
            {stars}
          </output>
          <IconButton icon={Plus} label={t.more} disabled={stars >= most} onClick={() => setChosen(stars + 1)} />
        </div>
        <TextField
          label={how === 'give' ? t.whatFor : t.why}
          value={why}
          maxLength={100}
          onChange={(e) => setWhy(e.target.value)}
          enterKeyHint="done"
          autoComplete="off"
        />
        <Button kind="main" type="submit" disabled={!why.trim()}>
          {how === 'give' ? t.give : t.take}
        </Button>
      </form>
    </Sheet>
  )
}
