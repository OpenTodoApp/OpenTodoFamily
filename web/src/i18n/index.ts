import { createContext, use, useContext } from 'react'
import type { Messages } from './en'

/** Each language is loaded when someone reads it. */
const loaders = {
  it: () => import('./it').then((m) => m.it),
  en: () => import('./en').then((m) => m.en),
  de: () => import('./de').then((m) => m.de),
  ru: () => import('./ru').then((m) => m.ru),
} satisfies Record<string, () => Promise<Messages>>
export type Lang = keyof typeof loaders
export const isLang = (name: string): name is Lang => Object.hasOwn(loaders, name)

const loaded: Partial<Record<Lang, Promise<Messages>>> = {}
/** Waits for the words of a language, inside a Suspense. */
export const useLanguage = (lang: Lang) => use((loaded[lang] ??= loaders[lang]()))

export const browserLang = (): Lang => {
  const name = navigator.language.toLowerCase()
  return name.startsWith('it') ? 'it' : name.startsWith('de') ? 'de' : name.startsWith('ru') ? 'ru' : 'en'
}

export const MessagesContext = createContext<Messages | null>(null)
export function useMessages() {
  const t = useContext(MessagesContext)
  if (!t) throw new Error('no language')
  return t
}

/** What a person reads for an error code of the server. */
export const problem = (t: Messages, code: string) =>
  Object.hasOwn(t.errors, code) ? t.errors[code as keyof typeof t.errors] : t.errors.internal
