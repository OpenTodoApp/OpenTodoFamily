import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { useSession } from './context'

/** Says that a list was deleted in OpenTodo, where it would be. */
export function Gone({ list }: { list: 'chores' | 'people' | 'shopping' | 'dinner' }) {
  const t = useMessages()
  const { household, repair } = useSession()
  if (!household.missing.includes(list)) return null
  return (
    <div className="flex flex-col items-start gap-3 rounded-card bg-card p-4">
      <p>{t.gone[list]}</p>
      {repair && <Button onClick={repair}>{t.repair}</Button>}
    </div>
  )
}
