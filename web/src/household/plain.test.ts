import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MarkdownLine } from '../ui/MarkdownView'
import { plainText } from './plain'

describe('plainText', () => {
  it('keeps the words and drops the marks', () => {
    expect(plainText('**Dishes**, *hob* and ~~oven~~, _fridge_, `bin`')).toBe('Dishes, hob and oven, fridge, bin')
    expect(plainText('[guide](https://example.org/a) and ![photo](attachment:abc)')).toBe('guide and photo')
    expect(plainText('# Bathroom\n- [ ] shower\n2. mirror\n> towels')).toBe('Bathroom\nshower\nmirror\ntowels')
    expect(plainText('```\ncode\n```')).toBe('code')
  })

  it('leaves alone what is no mark', () => {
    for (const text of [
      '2 * 3',
      'snake_case_name',
      'C# and #1',
      '+49 170 1234567',
      'a * b * c',
      'https://example.org/a_b_c',
    ])
      expect(plainText(text)).toBe(text)
    expect(plainText('\\*not\\* emphasis')).toBe('*not* emphasis')
  })

  it('reads an ingredient as it is shown', () => {
    const box = document.createElement('div')
    for (const line of [
      '200 g [flour](https://example.org/f)',
      '**250 g** butter',
      '_fresh_ basil',
      '2 eggs, size M',
    ]) {
      box.innerHTML = renderToStaticMarkup(createElement(MarkdownLine, { source: line }))
      expect(plainText(line)).toBe(box.textContent)
    }
  })
})
