import { describe, expect, it } from 'vitest'
import { en } from './en'
import { de } from './de'
import { it as italian } from './it'
import { ru } from './ru'
import { browserLang, isLang, type Lang } from './index'

/** Every language the app ships, by the name the app calls it. */
const languages: Record<Lang, { lang: Lang }> = { it: italian, en, de, ru }

const said = (name: string) => Object.defineProperty(navigator, 'language', { value: name, configurable: true })

describe('the languages of the app', () => {
  it.each(Object.keys(languages) as Lang[])('%s is one of them, and says so', (name) => {
    expect(isLang(name)).toBe(true)
    expect(languages[name].lang).toBe(name)
  })

  it('does not take a language it has not got', () => {
    expect(isLang('nl')).toBe(false)
    expect(isLang('ru-RU')).toBe(false) // a browser's name, not ours
  })

  it.each([
    ['ru', 'ru'],
    ['ru-RU', 'ru'],
    ['ru-BY', 'ru'],
    ['it-IT', 'it'],
    ['de-AT', 'de'],
    ['en-GB', 'en'],
    ['nl', 'en'],
  ])('opens in %s as %s', (browser, expected) => {
    said(browser)
    expect(browserLang()).toBe(expected)
  })
})
