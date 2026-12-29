import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LINK_REL, parseMarkdown, safeHref } from './markdown'
import { Markdown, MarkdownLine } from './MarkdownView'

// The cases of OpenTodo's markdown tests that hold for the shorter copy, and what Family leaves out on purpose.
const html = (source: string) => renderToStaticMarkup(createElement(Markdown, { source }))
const words = (source: string) => {
  const box = document.createElement('div')
  box.innerHTML = html(source)
  return box.textContent
}

describe('markdown', () => {
  it('keeps HTML as text', () => {
    const out = html('<script>alert(1)</script> and <img src=x onerror=alert(2)>')
    expect(out).not.toContain('<script')
    expect(out).not.toContain('<img')
    expect(out).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html('`<b>x</b>`\n\n> <iframe src="https://evil.example">')).not.toMatch(/<(b|iframe)[ >]/)
  })

  it('opens links in a new tab, without referrer or opener', () => {
    const out = html('See [the docs](https://example.com/docs?a=1&b=2) or https://example.org/x.')
    expect(out).toContain(`<a href="https://example.com/docs?a=1&amp;b=2" target="_blank" rel="${LINK_REL}"`)
    expect(out).toContain('>the docs</a>')
    // A bare address is a link without the full stop after it.
    expect(out).toContain('<a href="https://example.org/x" target="_blank"')
    expect(out.match(/<a /g)).toHaveLength(2)
  })

  it('makes no link of other addresses', () => {
    for (const bad of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'data:text/html,<b>',
      '/relative',
      '//evil.example',
      '?task=1',
    ]) {
      expect(safeHref(bad)).toBeNull()
      const out = html(`[click](${bad})`)
      expect(out).not.toContain('<a')
      expect(out).toContain('click')
    }
    expect(safeHref('mailto:a@example.com')).toBe('mailto:a@example.com')
  })

  it('loads no picture: one from the web is a link, an attachment is its name', () => {
    const out = html('![a photo](https://example.org/p.jpg) ![the dish](attachment:abc123) [](https://example.org/y)')
    expect(out).not.toContain('<img')
    expect(out).toContain('>a photo</a>')
    expect(out).toContain('the dish')
    expect(out).not.toContain('attachment:')
    // A link without a name shows where it leads.
    expect(out).toContain('>https://example.org/y</a>')
  })

  it('shows what a home writes', () => {
    const out = html(
      '## Before\nfirst\nsecond\n\n**bold** *italic* ~~gone~~ `code`\n\n3. three\n4. four\n\n- one\n  - inside\n\n> a note',
    )
    expect(out).toContain('<h4 class="font-semibold">Before</h4>')
    expect(out).toContain('<p>first<br/>second</p>')
    expect(out).toContain('<strong>bold</strong> <em>italic</em> <s>gone</s> <code')
    expect(out).toMatch(/<ol start="3"/)
    expect(out.match(/<ul/g)).toHaveLength(2)
    expect(out).toContain('<blockquote')
  })

  it('shows check lists as boxes that cannot be ticked, named by their words', () => {
    const box = document.createElement('div')
    box.innerHTML = html('- [x] **heat** the oven\n- [ ] butter the dish')
    const boxes = [...box.querySelectorAll('input')]
    expect(boxes.map((b) => [b.disabled, b.hasAttribute('checked')])).toEqual([
      [true, true],
      [true, false],
    ])
    const names = boxes.map((b) => box.querySelector(`[id="${b.getAttribute('aria-labelledby')}"]`)!.textContent)
    expect(names).toEqual(['heat the oven', 'butter the dish'])
  })

  it('leaves what it does not know readable', () => {
    expect(words('| a | b |\n|---|---|\n| 1 | 2 |')).toContain('| a | b |')
    expect(words('snake_case_name, 2 * 3 and C#')).toBe('snake_case_name, 2 * 3 and C#')
    expect(words('@ari sees \\*this\\*')).toBe('@ari sees *this*')
    expect(words('an open **mark')).toBe('an open **mark')
  })

  it('stays bounded on hostile nesting', () => {
    expect(() => parseMarkdown('> '.repeat(5000) + 'deep')).not.toThrow()
    expect(() => html('**_'.repeat(2000) + 'x')).not.toThrow()
  })

  it('shows one line without blocks', () => {
    const out = renderToStaticMarkup(createElement(MarkdownLine, { source: '- 200 g **flour**' }))
    expect(out).toBe('- 200 g <strong>flour</strong>')
  })
})
