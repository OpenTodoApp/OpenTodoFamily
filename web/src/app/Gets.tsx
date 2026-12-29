import { useMessages } from '../i18n'
import { Face } from '../ui/Face'
import { useSession } from './context'

/** The face of who gets a thing, read out in words; nothing while it is nobody's. */
export function Gets({ id, className = '' }: { id?: string | null; className?: string }) {
  const t = useMessages()
  const { person } = useSession()
  const who = person(id)
  if (!who) return null
  return (
    <span className={`shrink-0 ${className}`}>
      <Face person={who} hidden />
      <span className="sr-only">{t.getsIt(who.name)}</span>
    </span>
  )
}
