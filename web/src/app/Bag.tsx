import { bagOf } from '../household/bags'
import type { Household } from '../household/types'
import { useMessages } from '../i18n'
import { TextArea } from '../ui/fields'
import { quiet } from '../ui/layout'
import { bagWords } from './bagWords'

/** What a bag has, one per line, or nothing where there is none. */
export const thingsOf = (h: Household, event: string) =>
  bagOf(h, event)
    ?.steps?.map((s) => s.title)
    .join('\n')

/** One quiet line until someone wants it: most appointments need nothing. */
export function BagField({ value, onChange }: { value?: string; onChange: (value: string) => void }) {
  const t = bagWords(useMessages().lang)
  return value === undefined ? (
    <button type="button" onClick={() => onChange('')} className={quiet}>
      {t.ask}
    </button>
  ) : (
    <TextArea label={t.what} hint={t.hint} value={value} onChange={(e) => onChange(e.target.value)} />
  )
}
