import { describe, expect, it } from 'vitest'
import { samples } from '../demo/samples'
import { toBuy } from './toBuy'

const home = samples.generations('2026-12-23', 'it')
const names = (line: string, h = home) => toBuy(h, 'it', line).map((s) => s.name)

describe('toBuy', () => {
  it('finishes the word, with what the home knows first', () => {
    const own = { ...home, shopping: [{ id: 'x', name: 'burrata', sectionId: '', tickedAt: 1 }] }
    expect(names('bur', own)).toEqual(['burrata', 'burro'])
  })
  it('is about the last thing, and keeps the rest and how many', () => {
    expect(toBuy(home, 'it', 'sale, 2 bir')).toEqual([{ name: 'birra', line: 'sale, 2 birra' }])
    expect(toBuy(home, 'it', 'sale e bir')[0].line).toBe('sale e birra')
  })
  it('does not offer what is on the list, or what is written already', () => {
    expect(names('lat')).not.toContain('latte')
    expect(names('birra')).toEqual([])
  })
  it('waits for two letters, and does not mind accents', () => {
    expect(names('b')).toEqual([])
    expect(names('caffe')).toEqual([])
    expect(names('caf')).toEqual(['caffè'])
    expect(toBuy(home, 'de', 'kas')[0].name).toBe('Käse')
  })
})
