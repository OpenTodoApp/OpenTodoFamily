import { useEffect } from 'react'
import type { Chore } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { FacePicker } from '../ui/Face'
import { useSay } from '../ui/Toast'
import { useSession } from './context'

export function useChoreActions() {
  const { act, personId, household } = useSession()
  const t = useMessages()
  const say = useSay()
  return {
    take: (c: Chore) => say(t.taken(c.title), act({ type: 'take', chore: c.id, person: personId })),
    giveBack: (c: Chore) => say(t.given(c.title), act({ type: 'giveBack', chore: c.id, person: personId })),
    tick: (c: Chore, by: string | null) => {
      navigator.vibrate?.(10)
      const done = t.ticked(c.title)
      say(
        household.stars && by ? `${done} · ${t.stars(c.stars || 1)}` : done,
        act({ type: 'tick', chore: c.id, day: c.day, person: by }),
      )
    },
  }
}

/** Asks whose tick it was; left alone for ten seconds, it closes and nothing has happened. */
export function WhoDidIt({ chore, onClose }: { chore: Chore; onClose: () => void }) {
  const t = useMessages()
  const { household } = useSession()
  const actions = useChoreActions()
  useEffect(() => {
    const timer = setTimeout(onClose, 10_000)
    return () => clearTimeout(timer)
  }, [onClose])
  return (
    <Sheet title={t.whoDid} onClose={onClose}>
      <p>{chore.title}</p>
      <FacePicker
        label={t.whoDid}
        people={household.people}
        onPick={(id) => {
          actions.tick(chore, id)
          onClose()
        }}
      />
      <Button
        onClick={() => {
          actions.tick(chore, null)
          onClose()
        }}
      >
        {t.someone}
      </Button>
    </Sheet>
  )
}
