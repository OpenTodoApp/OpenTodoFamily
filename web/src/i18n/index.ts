import { createContext, useContext } from 'react'
import { en, type Messages } from './en'
import { it } from './it'

export const catalogues = { it, en }
export type Lang = keyof typeof catalogues

export const browserLang = (): Lang => (navigator.language.toLowerCase().startsWith('it') ? 'it' : 'en')

export const MessagesContext = createContext<Messages>(en)
export const useMessages = () => useContext(MessagesContext)

/** What a person reads for an error code of the server. */
export const problem = (t: Messages, code: string) =>
  Object.hasOwn(t.errors, code) ? t.errors[code as keyof typeof t.errors] : t.errors.internal
