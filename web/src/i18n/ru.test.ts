import { describe, expect, it } from 'vitest'
import { ru } from './ru'

/**
 * Russian counts in three forms: one, a few (2–4, and 22–24) and many. `Intl.PluralRules('ru')` says which, so these
 * are the counts where a wrong form is visible.
 */
const counts = [1, 2, 5, 21, 22, 25, 101, 111]

describe('a count in Russian', () => {
  it.each(counts)('%i is counted in its own form', (n) => {
    expect(ru.stars(n)).toBe(
      n % 10 === 1 && n % 100 !== 11
        ? `${n} звезда`
        : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
          ? `${n} звезды`
          : `${n} звёзд`,
    )
  })

  it.each([
    [1, '1 вещь'],
    [2, '2 вещи'],
    [5, '5 вещей'],
    [21, '21 вещь'],
    [22, '22 вещи'],
  ])('%i of the shopping list reads as %s', (n, form) => expect(ru.left(n)).toBe(form))

  it.each([
    [1, '1 год'],
    [3, '3 года'],
    [5, '5 лет'],
    [21, '21 год'],
  ])('%i of a birthday reads as %s', (n, form) => expect(ru.years(n)).toBe(form))

  it('names one thing left, and more than one, differently', () => {
    expect(ru.yoursLeft(1, 'Ари')).toBe('Ари, осталась одна вещь')
    expect(ru.yoursLeft(3, 'Ари')).toBe('Ари, осталось 3 вещи')
    expect(ru.yoursLeft(7, 'Ари')).toBe('Ари, осталось 7 вещей')
  })

  it('counts days, weeks and months without falling back to English', () => {
    for (const n of [8, 14, 21, 60]) expect(ru.everyDays(n)).not.toMatch(/\b(day|week|month|every)\b/i)
    expect(ru.everyDays(14)).toBe('Каждые 2 недели')
    expect(ru.everyDays(60)).toBe('Каждые 2 месяца')
    expect(ru.inDays(3)).toBe('Через 3 дня')
    expect(ru.inDays(5)).toBe('Через 5 дней')
  })
})
