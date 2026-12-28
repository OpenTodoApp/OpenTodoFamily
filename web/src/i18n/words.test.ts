import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** Every file that has the words people read. */
const files = [
  'src/i18n/en.ts',
  'src/i18n/it.ts',
  'src/i18n/de.ts',
  'src/i18n/ru.ts',
  'src/app/kitchenWords.ts',
  'src/app/pictureWords.ts',
  'src/live/copy.ts',
  'src/app/WhoCan.tsx',
  'src/app/ThisWeek.tsx',
  'src/app/Area.tsx',
  'src/app/WeekCard.tsx',
  'src/app/Settings.tsx',
]

/**
 * What a person of the home does is their part, never "help", which says the work is someone else's. "Help" is only for
 * someone from outside the home who helps now and then: the texts whose key starts with `helper`.
 */
describe('a person’s part is not help', () => {
  it.each(files)('%s', (file) => {
    let key = ''
    const wrong: string[] = []
    readFileSync(file, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        key = /^\s*['"]?([\w-]+)['"]?\s*:/.exec(line)?.[1] ?? key
        const words = [...line.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]).join(' ')
        // "Помощь" would say the work is someone else's, exactly as "help" and "aiuto" do.
        if (/\bhelp|aiut|помог|помощ/i.test(words) && !key.startsWith('helper'))
          // prettier-ignore
          wrong.push(`${i + 1} ${key}: ${line.trim()}`)
      })
    expect(wrong).toEqual([])
  })
})
