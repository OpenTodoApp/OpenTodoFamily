import { createContext, useContext } from 'react'
import { en, type Messages } from './en'
import { it } from './it'

export const catalogues = { it, en }
export type Lang = keyof typeof catalogues

export const browserLang = (): Lang => (navigator.language.toLowerCase().startsWith('it') ? 'it' : 'en')

export const MessagesContext = createContext<Messages>(en)
export const useMessages = () => useContext(MessagesContext)
