import { describe, expect, it } from 'vitest'
import { samples } from '../demo/samples'
import { starWords } from '../app/starWords'
import { schoolWords } from '../app/schoolWords'
import { en } from '../i18n/en'
import { apply } from './actions'
import { changeChore, tick } from './chores'
import { dayOf } from './days'

const today = dayOf(new Date())
const home = () => samples.generations(today, 'en')
const by = { me: 'toni', now: Date.now() }

describe('each person’s stars', () => {
  it('are off at first, and on with nothing counted yet', () => {
    const h = home()
    expect(h.stars).toBeUndefined()
    const on = apply(h, { id: 'a', type: 'setStars', on: true }, by)
    expect(on.household.stars).toEqual({ week: {}, month: {}, total: {} })
    expect(on.undo(on.household).stars).toBeUndefined()
  })

  it('go to whoever did the chore, at once, and Undo takes them back', () => {
    const h = apply(home(), { id: 'a', type: 'setStars', on: true }, by).household
    const chore = h.chores.find((c) => !c.finished && c.day <= today)!
    const worth = { ...h, chores: h.chores.map((c) => (c === chore ? { ...c, stars: 4 } : c)) }
    const done = tick(worth, { choreId: chore.id, day: chore.day, personId: 'bo', now: by.now })
    expect(done.household.stars).toEqual({ week: { bo: 4 }, month: { bo: 4 }, total: { bo: 4 } })
    // Twice is once.
    expect(
      tick(done.household, { choreId: chore.id, day: chore.day, personId: 'bo', now: by.now }).household.stars,
    ).toBe(done.household.stars)
    expect(done.undo(done.household).stars).toEqual({ week: { bo: 0 }, month: { bo: 0 }, total: { bo: 0 } })
  })

  it('count one for a chore nobody gave stars to, and nothing when nobody says who', () => {
    const h = apply(home(), { id: 'a', type: 'setStars', on: true }, by).household
    const chore = h.chores.find((c) => !c.finished && c.day <= today && !c.stars)!
    expect(tick(h, { choreId: chore.id, day: chore.day, personId: 'ari', now: by.now }).household.stars?.week).toEqual({
      ari: 1,
    })
    expect(tick(h, { choreId: chore.id, day: chore.day, personId: null, now: by.now }).household.stars?.week).toEqual(
      {},
    )
  })

  it('are kept on a chore when a change does not say', () => {
    const h = home()
    const chore = { ...h.chores[0], stars: 6 }
    const withStars = { ...h, chores: [chore, ...h.chores.slice(1)] }
    const input = { title: 'Renamed', day: chore.day, holderId: chore.holderId }
    expect(changeChore(withStars, chore.id, input).household.chores[0].stars).toBe(6)
    expect(changeChore(withStars, chore.id, { ...input, stars: 2 }).household.chores[0].stars).toBe(2)
  })

  it('have no word that compares people, in any language', () => {
    const banned =
      /\b(first|last|most|least|more than|behind|ahead|winner|best|top|rank|primo|ultimo|di più|vince|classifica|migliore|erste|letzte|meisten|mehr als|vorne|hinten|gewinn|beste|rangliste)/i
    for (const lang of ['en', 'it', 'de'] as const) {
      const words = [starWords(lang), schoolWords(lang)].flatMap((w) => Object.values(w)).join(' | ')
      expect(words).not.toMatch(banned)
    }
    expect([1, 2].map(en.stars).join(' ')).not.toMatch(banned)
  })
})
