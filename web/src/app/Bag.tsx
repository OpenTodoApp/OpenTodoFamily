import { bagOf } from '../household/bags'
import type { Household } from '../household/types'
import { useMessages, type Lang } from '../i18n'
import { TextArea } from '../ui/fields'
import { quiet } from '../ui/layout'

const words = {
  en: { ask: 'Something to bring', what: 'What to bring', hint: 'One per line', bag: (of: string) => `Bag for ${of}`, whose: (name: string) => `${name}: bag for the other home` }, // prettier-ignore
  it: { ask: 'Qualcosa da portare', what: 'Cosa portare', hint: 'Una per riga', bag: (of: string) => `Borsa per ${of}`, whose: (name: string) => `${name}: borsa per l’altra casa` }, // prettier-ignore
  de: { ask: 'Etwas zum Mitnehmen', what: 'Was mitnehmen?', hint: 'Eins pro Zeile', bag: (of: string) => `Tasche für ${of}`, whose: (name: string) => `${name}: Tasche fürs andere Zuhause` }, // prettier-ignore
} satisfies Record<Lang, unknown>
export const bagWords = (lang: Lang) => words[lang]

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
