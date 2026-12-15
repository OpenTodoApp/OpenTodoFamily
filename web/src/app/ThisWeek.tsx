import { useEffect, useState } from 'react'
import { weekOf } from '../household/weekly'
import { useMessages } from '../i18n'
import { Card } from '../ui/layout'
import { useSession } from './context'

const key = 'family-week-said'

/** Its words, apart: Today loads this only when a room in turns is this person's. */
const words = (lang: 'en' | 'it') =>
  lang === 'it'
    ? (rooms: string) => `Questa settimana tocca a te: ${rooms}`
    : (rooms: string) => `This week it’s yours: ${rooms}`

/** Says once, on the first Today of the week, which rooms in turns are this person's. Kept on this device only. */
export default function ThisWeek() {
  const t = useMessages()
  const { household, personId, today } = useSession()
  const week = weekOf(today)
  const mine = household.areas.filter((a) => a.weekly && a.holderIds[0] === personId)
  const [said] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as { week: number; ids: string[] } | null
      return saved?.week === week ? saved.ids : []
    } catch {
      return []
    }
  })
  const fresh = mine.filter((a) => !said.includes(a.id))
  const ids = fresh.map((a) => a.id).join()
  useEffect(() => {
    if (!ids) return
    try {
      localStorage.setItem(key, JSON.stringify({ week, ids: [...said, ...ids.split(',')] }))
    } catch {
      /* said again next time */
    }
  }, [ids, said, week])
  if (!fresh.length) return null
  return (
    <Card>
      <p role="status">{words(t.lang)(new Intl.ListFormat(t.lang).format(fresh.map((a) => a.name)))}</p>
    </Card>
  )
}
