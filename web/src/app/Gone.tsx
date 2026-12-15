import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Card } from '../ui/layout'
import { useSession } from './context'

/** Says that a list was deleted in OpenTodo, where it would be. */
export function Gone({ list }: { list: 'chores' | 'people' | 'shopping' | 'meals' }) {
  const t = useMessages()
  const { household, repair } = useSession()
  if (!household.missing.includes(list)) return null
  return (
    <Card className="flex flex-col items-start gap-3">
      <p>{t.gone[list]}</p>
      {repair && <Button onClick={repair}>{t.repair}</Button>}
    </Card>
  )
}
