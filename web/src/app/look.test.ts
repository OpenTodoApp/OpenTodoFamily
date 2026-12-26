import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { drawn } from '../household/drawn'
import { pictures } from '../household/pictures'
import type { Chore, Household } from '../household/types'
import { faceIcons, hasMoods } from '../ui/icons'
import { samples } from '../demo/samples'
import { litWindows } from './LitHouse'

const today = '2026-12-23'

describe('the drawings', () => {
  const names = [...readFileSync('src/assets/drawings.svg', 'utf8').matchAll(/<symbol id="([\w-]+)"/g)].map((m) => m[1])
  it('are there for every face, mood, chore, thing to buy, dish and appointment, and for nothing else', () => {
    const wanted = [
      ...faceIcons.flatMap((f) => [f, ...(hasMoods(f) ? ['awake', 'happy', 'asleep'].map((m) => `${f}-${m}`) : [])]),
      ...[...pictures, 'note'].map((p) => `chore-${p}`),
      ...drawn,
      'house',
      'ground',
      'hills',
    ]
    expect(names.toSorted()).toEqual(wanted.toSorted())
  })
})

describe('the windows', () => {
  const home = samples.generations(today, 'en')
  const chore = (id: number): Chore => ({ id: `c${id}`, title: `Chore ${id}`, day: today, holderId: null })
  const with_ = (left: number, done: number): Household => ({
    ...home,
    chores: Array.from({ length: left }, (_, i) => chore(i)),
    completions: Array.from({ length: done }, (_, i) => ({
      choreId: `d${i}`,
      title: 'Done',
      day: today,
      personId: null,
      at: Date.parse(`${today}T12:00`),
    })),
  })
  it.each([
    ['nothing done yet', 3, 0, 0],
    ['one for each', 3, 2, 2],
    ['all but one while something is left', 1, 20, 7],
    ['all when nothing is left', 0, 1, 8],
    ['all on a day with nothing to do', 0, 0, 8],
  ])('%s', (_, left, done, lit) => {
    expect(litWindows(with_(left, done), 'ari', today)).toBe(lit)
  })
  it('do not say who', () => {
    expect(litWindows(with_(3, 2), 'ari', today)).toBe(litWindows(with_(3, 2), 'toni', today))
  })
})
