import { Check, Plus } from 'lucide-react'
import { useMessages } from '../i18n'
import { useSession } from './context'

/** A home with no chores yet starts with the usual ones, one tap each. */
export function FirstChores() {
  const t = useMessages()
  const { household, today, act } = useSession()
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-medium text-soft">{t.firstChores}</h2>
      <ul className="flex flex-wrap gap-2">
        {t.usualChores.map(([title, repeat]) => {
          const there = household.chores.some((c) => c.title === title)
          const Icon = there ? Check : Plus
          return (
            <li key={title}>
              <button
                type="button"
                disabled={there}
                onClick={() => act({ type: 'addChore', input: { title, day: today, holderId: null, repeat } })}
                className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-card px-3 py-2 disabled:text-soft"
              >
                <Icon aria-hidden className="size-4 text-soft" strokeWidth={2} />
                {title}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
