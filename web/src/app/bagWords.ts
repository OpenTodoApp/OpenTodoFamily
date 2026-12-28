import type { Lang } from '../i18n'

/** The words of what to bring, apart from the rest: only the sheets that ask for it need them. */
const words = {
  en: { ask: 'Something to bring', what: 'What to bring', hint: 'One per line', bag: (of: string) => `Bag for ${of}`, whose: (name: string) => `${name}: bag for the other home` }, // prettier-ignore
  it: { ask: 'Qualcosa da portare', what: 'Cosa portare', hint: 'Una per riga', bag: (of: string) => `Borsa per ${of}`, whose: (name: string) => `${name}: borsa per l’altra casa` }, // prettier-ignore
  de: { ask: 'Etwas zum Mitnehmen', what: 'Was mitnehmen?', hint: 'Eins pro Zeile', bag: (of: string) => `Tasche für ${of}`, whose: (name: string) => `${name}: Tasche fürs andere Zuhause` }, // prettier-ignore
  ru: { ask: 'Что взять с собой', what: 'Что взять?', hint: 'По одному в строке', bag: (of: string) => `Сумка для ${of}`, whose: (name: string) => `${name}: сумка в другой дом` }, // prettier-ignore
} satisfies Record<Lang, unknown>
export const bagWords = (lang: Lang) => words[lang]
