// The Markdown that a home's texts are written in (OpenSpec `text-as-it-was-written`). A shorter copy of OpenTodo's
// parser (web/src/lib/markdown.ts at 713deb680, AGPL-3.0, https://github.com/OpenTodoApp/OpenTodo): paragraphs with
// line breaks, headings, emphasis, strong, strike, code, links and bare https addresses, bulleted, numbered and check
// lists, and quotes. Tables, mentions, links to a task or a note and pictures of attachments are OpenTodo's own: what
// Family does not know stays readable as text.
//
// The parser produces plain data and MarkdownView turns it into elements, so HTML in a text stays text. Only http(s)
// and mailto addresses become links. No picture is ever loaded: `![x](https://…)` is a link named x. No dependency.

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'code'; v: string }
  | { t: 'em' | 'strong' | 'strike'; c: Inline[] }
  | { t: 'link'; href: string; c: Inline[] }
  | { t: 'br' }

export type Block =
  | { t: 'p'; c: Inline[] }
  | { t: 'pre'; v: string }
  | { t: 'quote'; c: Block[] }
  | { t: 'list'; ordered: boolean; start: number; items: Block[][]; checks: (boolean | null)[] }
  | { t: 'h'; c: Inline[] }

const LIST = /^ {0,3}([-*+]|(\d{1,9})[.)])\s+(.*)$/
const FENCE = /^ {0,3}(```+|~~~+)/
const QUOTE = /^ {0,3}>/
const PUNCT = /[!-/:-@[-`{-~]/

/** The rel of every link someone wrote: no referrer, no opener, no value for spam. */
export const LINK_REL = 'nofollow ugc noopener noreferrer'

/** Only absolute http(s) and mailto addresses are links. */
export function safeHref(url: string): string | null {
  const u = url.trim()
  return /^(https?:\/\/|mailto:)[^\s]+$/i.test(u) ? u : null
}

/** The bare http(s) address that starts at s[i], at the start or after a space or `(`, without trailing punctuation. */
function bareUrlAt(s: string, i: number): string | null {
  if (!/^https?:\/\//i.test(s.slice(i, i + 8)) || (i > 0 && !/[\s(]/.test(s[i - 1]))) return null
  const url = /^[^\s<]+/.exec(s.slice(i))![0].replace(/[.,:;!?)]+$/, '')
  return safeHref(url)
}

function startsBlock(line: string): boolean {
  return FENCE.test(line) || QUOTE.test(line) || LIST.test(line) || /^ {0,3}#{1,6}(?:[ \t]|$)/.test(line)
}

export function parseMarkdown(src: string, depth = 0): Block[] {
  const lines = src.replace(/\r\n?/g, '\n').split('\n')
  const out: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
      continue
    }
    const fence = FENCE.exec(line)
    if (fence) {
      const body: string[] = []
      i++
      while (i < lines.length && !lines[i].trimStart().startsWith(fence[1])) body.push(lines[i++])
      i++ // the closing fence, or the end of the text
      out.push({ t: 'pre', v: body.join('\n') })
      continue
    }
    if (QUOTE.test(line) && depth < 8) {
      const body: string[] = []
      while (i < lines.length && QUOTE.test(lines[i])) body.push(lines[i++].replace(/^ {0,3}> ?/, ''))
      out.push({ t: 'quote', c: parseMarkdown(body.join('\n'), depth + 1) })
      continue
    }
    const heading = /^ {0,3}#{1,6}(?:[ \t]+(.*?))?[ \t]*$/.exec(line)
    if (heading) {
      // The closing #s are a sequence only after a space: `# C#` keeps its #.
      out.push({ t: 'h', c: parseInline((heading[1] ?? '').replace(/[ \t]+#+[ \t]*$/, '')) })
      i++
      continue
    }
    const first = LIST.exec(line)
    if (first && depth < 8) {
      const ordered = !!first[2]
      const items: Block[][] = []
      const checks: (boolean | null)[] = []
      while (i < lines.length) {
        const m = LIST.exec(lines[i])
        if (!m || !!m[2] !== ordered) break
        const box = /^\[([ xX])\]\s+(.*)$/.exec(m[3])
        checks.push(box ? box[1] !== ' ' : null)
        const item = [box ? box[2] : m[3]]
        i++
        // Indented lines continue the item, and may hold a list of their own.
        while (
          i < lines.length &&
          (/^\s{2,}\S/.test(lines[i]) || (!lines[i].trim() && /^\s{2,}\S/.test(lines[i + 1] ?? '')))
        ) {
          item.push(lines[i++].replace(/^\s{2,4}/, ''))
        }
        items.push(parseMarkdown(item.join('\n'), depth + 1))
      }
      out.push({ t: 'list', ordered, start: ordered ? Number(first[2]) : 1, items, checks })
      continue
    }
    const para: string[] = []
    while (i < lines.length && lines[i].trim() && (para.length === 0 || !startsBlock(lines[i])))
      para.push(lines[i++].trim())
    out.push({ t: 'p', c: parseInline(para.join('\n')) })
  }
  return out
}

export function parseInline(s: string, depth = 0): Inline[] {
  const out: Inline[] = []
  let text = ''
  const flush = () => {
    if (text) out.push({ t: 'text', v: text })
    text = ''
  }
  let i = 0
  while (i < s.length) {
    const ch = s[i]
    if (ch === '\\' && i + 1 < s.length && PUNCT.test(s[i + 1])) {
      text += s[i + 1]
      i += 2
      continue
    }
    if (ch === '\n') {
      flush()
      out.push({ t: 'br' })
      i++
      continue
    }
    if (ch === '`') {
      const run = /^`+/.exec(s.slice(i))![0]
      const end = s.indexOf(run, i + run.length)
      if (end > 0) {
        flush()
        out.push({ t: 'code', v: s.slice(i + run.length, end).replace(/\n/g, ' ') })
        i = end + run.length
        continue
      }
      text += run
      i += run.length
      continue
    }
    // `[name](address)`, and `![name](address)`, which is a link too: nothing is loaded. An address that is not
    // allowed leaves the name.
    const at = ch === '!' && s[i + 1] === '[' ? i + 1 : ch === '[' ? i : -1
    if (at >= 0 && depth < 4) {
      const close = s.indexOf('](', at + 1)
      const end = close > 0 ? s.indexOf(')', close + 2) : -1
      if (close > 0 && end > 0 && !s.slice(at + 1, close).includes('[')) {
        const href = safeHref(s.slice(close + 2, end))
        const name = parseInline(s.slice(at + 1, close), depth + 1)
        flush()
        if (href) out.push({ t: 'link', href, c: name.length ? name : [{ t: 'text', v: href }] })
        else out.push(...name)
        i = end + 1
        continue
      }
    }
    if (ch === 'h' || ch === 'H') {
      const url = bareUrlAt(s, i)
      if (url) {
        flush()
        out.push({ t: 'link', href: url, c: [{ t: 'text', v: url }] })
        i += url.length
        continue
      }
    }
    if (ch === '~' && s[i + 1] === '~' && depth < 4) {
      const end = s.indexOf('~~', i + 2)
      if (end > i + 2 && !/\s/.test(s[i + 2]) && !/\s/.test(s[end - 1])) {
        flush()
        out.push({ t: 'strike', c: parseInline(s.slice(i + 2, end), depth + 1) })
        i = end + 2
        continue
      }
    }
    if ((ch === '*' || ch === '_') && depth < 4) {
      const prev = i > 0 ? s[i - 1] : ' '
      // Underscores inside a word (snake_case) are letters.
      if (ch === '_' && /[\p{L}\p{N}]/u.test(prev)) {
        text += ch
        i++
        continue
      }
      const dbl = s[i + 1] === ch
      const delim = dbl ? ch + ch : ch
      const start = i + delim.length
      let end = s.indexOf(delim, start)
      // A single mark must not match half of a double one.
      while (!dbl && end > 0 && s[end + 1] === ch) end = s.indexOf(delim, end + 2)
      if (end > start && !/\s/.test(s[start]) && !/\s/.test(s[end - 1])) {
        flush()
        out.push({ t: dbl ? 'strong' : 'em', c: parseInline(s.slice(start, end), depth + 1) })
        i = end + delim.length
        continue
      }
    }
    text += ch
    i++
  }
  flush()
  return out
}
