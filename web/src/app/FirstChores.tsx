import { Check, Plus } from 'lucide-react'
import { useMessages } from '../i18n'
import { chip } from '../ui/controls'
import { Section } from '../ui/layout'
import { useSession } from './context'

/** A home with no chores yet starts with the usual ones, one tap each. */
export function FirstChores() {
  const t = useMessages()
  const { household, today, act } = useSession()
  return (
    <Section title={t.firstChores}>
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
                className={`${chip} px-3`}
              >
                <Icon aria-hidden className="size-4 text-soft" strokeWidth={2} />
                {title}
              </button>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
