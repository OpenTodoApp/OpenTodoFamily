import { useState } from 'react'
import type { Recipe } from '../household/types'
import { problem, useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'
import { CheckField } from '../ui/fields'
import { useSay } from '../ui/Toast'
import type { ToMealie } from './context'
import { mealieWords } from './mealieWords'

/** Says why a meal from Mealie offers no change. */
export function Planned() {
  const t = useMessages()
  return <p>{mealieWords(t.lang).planned}</p>
}

/** The ingredients go to the home's list in Mealie, which leaves out what is on it. */
export function BuyInMealie({
  recipe,
  list,
  toMealie,
  onClose,
}: {
  recipe: Recipe
  list: string
  toMealie: ToMealie
  onClose: () => void
}) {
  const t = useMessages()
  const w = mealieWords(t.lang)
  const say = useSay()
  const [all] = useState(() => [...new Set(recipe.ingredients.map((i) => i.trim()).filter(Boolean))])
  const [out, setOut] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const lines = all.filter((i) => !out.includes(i))
  return (
    <Sheet title={t.whatToBuy} onClose={onClose}>
      <div className="divide-y divide-line rounded-card bg-card px-4 *:py-2">
        {all.map((i) => (
          <CheckField
            key={i}
            label={i}
            on={!out.includes(i)}
            set={(on) => setOut(on ? out.filter((n) => n !== i) : [...out, i])}
          />
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <Button
        kind="main"
        disabled={!lines.length || busy}
        onClick={() => {
          setBusy(true)
          setError(undefined)
          toMealie(lines).then(
            (done) => {
              say(w.onList(done.added, list), done.added ? done.undo : undefined)
              onClose()
            },
            (e: { code?: string; unreachable?: boolean }) => {
              setBusy(false)
              setError(e.code && !e.unreachable ? problem(t, e.code) : t.noAnswer)
            },
          )
        }}
      >
        {busy ? t.wait : w.toList(list)}
      </Button>
    </Sheet>
  )
}
