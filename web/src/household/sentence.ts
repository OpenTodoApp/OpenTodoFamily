import { aisleOf, knownThing } from './aisles'
import { monthly } from './chores'
import { addDays, mondayOf } from './days'
import { mealOn } from './meals'
import type { Way } from './rides'
import { itemKey, parseThing, splitLine, type Placed } from './shopping'
import { sentenceWords, type Words } from './sentenceWords'
import type { Day, Household, Repeat } from './types'

/** What a sentence can become. */
export type Kind = Read['kind']
export type Read =
  | {
      kind: 'chore'
      title: string
      day: Day
      /** Undefined when the sentence does not say: whoever holds the area, or anyone. */
      holderId?: string
      repeat?: Repeat
      areaId?: string
    }
  | {
      kind: 'appointment'
      title: string
      day: Day
      time: string
      repeat?: Repeat
      people: string[]
      rides: Partial<Record<Way, string>>
    }
  | { kind: 'shopping'; entries: Placed[] }
  | { kind: 'meal'; dish: string; day: Day; mealtime: string; cookId: string | null }

export interface Context {
  household: Household
  lang: keyof typeof sentenceWords
  today: Day
  /** On a clock, `15:30`. */
  now: string
  /** Who writes; missing on a screen that everyone shares. */
  me?: string
}

/** Stands where something was taken out of the sentence. */
const gap = '\u0001'
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const word = (source: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})(?![\\p{L}\\p{N}])`, 'iu')
const two = (n: number | string) => `${n}`.padStart(2, '0')

/** Takes things out of a sentence one after the other; what is left is its title. */
class Rest {
  text: string
  constructor(text: string) {
    this.text = text
  }
  take(source: string, keep: (m: RegExpExecArray) => string | void = () => gap): RegExpExecArray | undefined {
    const m = word(source).exec(this.text)
    if (!m) return undefined
    const left = keep(m)
    if (left === undefined) return undefined
    this.text = this.text.slice(0, m.index) + left + this.text.slice(m.index + m[0].length)
    return m
  }
  /** What is left, without the ends of what was taken out. */
  title(w: Words) {
    const ends = `[\\s,;.:${gap}-]`
    const text = this.text
      .replace(new RegExp(`(?:^|(?<=[\\s${gap}]))(?:${w.and}|${w.on}|${w.at}) *(?=${ends}*$)`, 'iu'), '')
      .replace(new RegExp(`^(?:${ends}|(?:${w.and})\\s)+|${ends}+$`, 'giu'), '')
      .replace(new RegExp(`\\s*${gap}\\s*(?=[,;.:])|(?<=[,;.:])\\s*${gap}\\s*`, 'g'), ' ')
      .replaceAll(gap, ' ')
      .replace(/\s+/g, ' ')
      .replace(/ (?=[,;.:])/g, '')
      .trim()
    return text && text[0].toUpperCase() + text.slice(1)
  }
}

const any = (list: string[]) => list.map((s) => `(${s})`).join('|')
const which = (groups: (string | undefined)[]) => groups.findIndex((g) => g !== undefined)

function readRepeat(rest: Rest, w: Words, today: Day): { repeat: Repeat; day?: Day } | undefined {
  const fixed = (days: number) => ({ repeat: { days, from: 'fixed' } as Repeat })
  if (rest.take(w.fortnightly)) return fixed(14)
  if (rest.take(w.daily)) return fixed(1)
  if (rest.take(w.weekly)) return fixed(7)
  if (rest.take(w.monthly)) return { repeat: monthly }
  const on = rest.take(`(?:${w.every}) (?:${any(w.weekdays)})`) ??
    (w.plural ? rest.take(`(?:(?:${w.on}) )?(?:${any(w.weekdays.map((d) => `(?:${d})(?<=day|tag|woch)`))})${w.plural}`) : undefined) // prettier-ignore
  if (on) {
    // The weekday of today counts: from now on, every one of them.
    const day = addDays(mondayOf(today), which(on.slice(1)))
    return { ...fixed(7), day: day < today ? addDays(day, 7) : day }
  }
  const many = rest.take(`(?:${w.every}) (?:(?:(\\d{1,2})|${any(w.numbers)}) )?(?:(${w.day})|(${w.week})|(${w.month}))`, (m) => {
    // Every two months is nothing the app can say.
    const count = m[1] ? +m[1] : which(m.slice(2, 8)) + 1 || 1
    return count > 0 && (!m[10] || count === 1) ? gap : undefined
  }) // prettier-ignore
  if (!many) return undefined
  const count = many[1] ? +many[1] : which(many.slice(2, 8)) + 1 || 1
  return many[10] ? { repeat: monthly } : fixed(count * (many[9] ? 7 : 1))
}

const valid = (year: number, month: number, day: number): Day | undefined => {
  const text = `${year}-${two(month)}-${two(day)}`
  const date = new Date(`${text}T00:00Z`)
  return !isNaN(+date) && date.toISOString().startsWith(text) ? text : undefined
}
/** The next one from today, also a 29th of February. */
function nextDate(today: Day, month: number, day: number): Day | undefined {
  for (let year = +today.slice(0, 4), n = 0; n < 9; n++) {
    const there = valid(year + n, month, day)
    if (there && there >= today) return there
  }
}
function nextNumber(today: Day, number: number): Day | undefined {
  for (let n = 0, day = today; n < 62; n++, day = addDays(day, 1)) if (+day.slice(8) === number) return day
}

function readDay(rest: Rest, w: Words, lang: Context['lang'], today: Day): Day | undefined {
  const on = `(?:(?:${w.on}) )*`
  const weekday = `(?:(?:${w.weekdays.join('|')}),? )?`
  const month = any(w.months)
  let day: Day | undefined
  const found = (d: Day | undefined) => ((day = d), d ? gap : undefined)
  const year = '(?:,? (\\d{4}))?'
  const on7 = (number: string, months: string[], y?: string) => {
    const m = which(months) + 1
    return found(y ? valid(+y, m, +number) : nextDate(today, m, +number))
  }
  if (rest.take(`${on}${weekday}${on}(\\d{1,2})(?:°|\\.|st|nd|rd|th)? (?:of )?(?:${month})${year}`, (m) => on7(m[1], m.slice(2, 14), m[14])) && day) return day // prettier-ignore
  if (lang === 'en' && rest.take(`${on}${weekday}(?:${month}) (\\d{1,2})(?:st|nd|rd|th)?${year}`, (m) => on7(m[13], m.slice(1, 13), m[14])) && day) return day // prettier-ignore
  // Which comes first, the day or the month, English does not say. German and Russian write the day first, with dots.
  if (lang !== 'en') {
    const dotted = lang === 'de' || lang === 'ru'
    const between = dotted ? '[./]' : '/'
    const end = dotted ? '(?:[./](\\d{4}))?\\.?' : '(?:/(\\d{4}))?'
    if (rest.take(`${on}${weekday}${on}(\\d{1,2})${between}(\\d{1,2})(?!\\d)${dotted ? '(?=[./])' : ''}${end}`, (m) => found(+m[2] > 12 ? undefined : m[3] ? valid(+m[3], +m[2], +m[1]) : nextDate(today, +m[2], +m[1]))) && day) return day // prettier-ignore
  }
  const away = rest.take(`(?:${w.within}) (?:(\\d{1,2})|${any(w.numbers)}) (?:(${w.day})|(${w.week}))`)
  if (away) return addDays(today, (away[1] ? +away[1] : which(away.slice(2, 8)) + 1) * (away[9] ? 7 : 1))
  // "Thursday 7" is that Thursday, when the 7th is one; else the 7 is something else, such as an hour.
  const next = (at: number) => {
    const d = addDays(mondayOf(today), at)
    return d <= today ? addDays(d, 7) : d
  }
  const hour = `(?! ?(?:[:.]\\d|\\d|[ap]\\.?m|${w.hour || 'ore'}))`
  if (
    rest.take(`${on}(?:${any(w.weekdays)}),? (?:the )?(\\d{1,2})(?:st|nd|rd|th|\\.)?${hour}`, (m) => {
      const d = nextNumber(today, +m[8])
      return found(d && addDays(mondayOf(d), which(m.slice(1, 8))) === d ? d : undefined)
    }) &&
    day
  )
    return day
  for (const [phrase, days, hour] of w.near)
    if (rest.take(`${on}(?:${phrase})`, () => (hour ? `${gap} ${hour} ${gap}` : gap))) return addDays(today, days)
  const weekly = rest.take(`${on}(?:${any(w.weekdays)})(?: prossimo| prossima)?`)
  if (weekly) return next(which(weekly.slice(1)))
  const alone = { it: 'il (\\d{1,2})', en: 'on the (\\d{1,2})(?:st|nd|rd|th)', de: 'am (\\d{1,2})\\.', ru: '(\\d{1,2})(?!\\d)' }[lang] // prettier-ignore
  rest.take(`${alone}(?= *(?:$|[,;${gap}]|(?:${w.at}) ))`, (m) => found(nextNumber(today, +m[1])))
  return day
}

/** Takes out what a phrase such as "tonight" left behind for the hour. */
const nearHour = (rest: Rest, w: Words) =>
  w.near.some(([, , hour]) => hour && rest.take(`(?<=${gap} )${hour}(?= ${gap})`))

function readTime(rest: Rest, w: Words, dinner: boolean): string | undefined {
  // A gap may already be where the day was: "tomorrow evening at 8".
  const evening = word(w.evening).test(rest.text)
  const morning = word(w.morning).test(rest.text)
  if (rest.take(w.noon)) return '12:00'
  const clock = '(\\d{1,2})(?:[:.](\\d{2}))?'
  const am = '(?: ?([ap])\\.?m\\.?)'
  const uhr = w.hour ? `(?: ?(?:${w.hour})(?: (\\d{2}))?)` : '()'
  let time: string | undefined
  const say = (h: number, min: number, half?: string) => {
    if (h > 23 || min > 59) return undefined
    // Five o'clock is in the afternoon, unless someone says otherwise.
    const late = half ? half.toLowerCase() === 'p' : !morning && (evening || dinner ? h >= 1 : h >= 1 && h <= 6)
    const hour = h < 12 ? (late ? h + 12 : h) : half?.toLowerCase() === 'a' && h === 12 ? 0 : h
    time = `${two(hour)}:${two(min)}`
    return gap
  }
  const till = `(?: ?(?:-|–|to|until|till|bis|alle|fino alle) ?\\d{1,2}(?:[:.]\\d{2})?${w.hour ? `(?: ?(?:${w.hour}))?` : ''})?`
  const tries: [string, (m: RegExpExecArray) => string | undefined][] = [
    ...(w.halfPast ? ([[`(?:(?:${w.at}) )?${w.halfPast}(\\d{1,2})`, (m) => say(+m[1], 30)]] as typeof tries) : []),
    ...(w.halfTo ? ([[`(?:(?:${w.at}) )?${w.halfTo}(\\d{1,2})`, (m) => say(+m[1] - 1, 30)]] as typeof tries) : []),
    ...(w.halfAfter ? ([[`(?:${w.at}) ?(\\d{1,2})${w.halfAfter}`, (m) => say(+m[1], 30)]] as typeof tries) : []),
    [`(?:(?:${w.at}) )?${clock}${am}${till}`, (m) => say(+m[1], +(m[2] ?? 0), m[3])],
    ...(w.hour
      ? ([[`(?:(?:${w.at}) )?${clock}${uhr}${till}`, (m) => say(+m[1], +(m[2] ?? m[3] ?? 0))]] as typeof tries)
      : []),
    [`(?:${w.at}) ?${clock}${till}`, (m) => say(+m[1], +(m[2] ?? 0), m[1].startsWith('0') ? 'a' : undefined)],
    [`(\\d{1,2}):(\\d{2})${till}`, (m) => say(+m[1], +m[2], m[1].startsWith('0') ? 'a' : undefined)],
  ]
  for (const [source, keep] of tries) if (rest.take(source, keep) && time) break
  return time
}

/** Puts a home's names, and whoever writes, into the patterns of a language. */
function readPeople(c: Context, w: Words) {
  const people = c.household.people.toSorted((a, b) => b.name.length - a.name.length)
  const names = people.map((p) => escape(p.name)).join('|') || '(?!)'
  const id = (name: string | undefined) => people.find((p) => p.name.toLowerCase() === name?.toLowerCase())?.id
  const end = `(?= *(?:$|[,;.${gap}]|(?:${w.and}) ))`
  /** Whoever does what one of the patterns says; whom they take stays in the sentence. */
  const who = (rest: Rest, patterns: string[], mine: string, found?: () => void) => {
    for (const p of patterns) {
      const takes = p.includes('M')
      const source = p.replaceAll(/\bN\b/g, `(?<n>${names})`).replaceAll(/\bM\b/g, `(?<m>${names})`)
      const m = rest.take(source + (takes ? '' : end), (m) => (takes ? `${gap}${m.groups!.m}${gap}` : gap))
      if (!m) continue
      if (takes) found?.()
      return id(m.groups!.n)
    }
    if (!c.me || !mine) return undefined
    if (rest.take(`(?:${mine})${end}`)) return c.me
    const taking = rest.take(`(?:${mine}) (?<m>${names})`, (m) => `${gap}${m.groups!.m}${gap}`)
    if (taking) found?.()
    return taking && c.me
  }
  return { names, id, who }
}

const groups = ['breakfast', 'lunch', 'snack', 'dinner'] as const
/** The home's mealtime of a kind, in whatever language it wrote it. */
function mealtimeOf(h: Household, group: (typeof groups)[number]) {
  const all = Object.values(sentenceWords).map((w) => w.meals[group])
  return h.mealtimes.find((m) => word(all.join('|')).test(m.name))?.id
}

/** Reads a sentence as one kind of thing: what that kind cannot keep stays in its title. */
function as(kind: Kind, text: string, c: Context, w: Words): Read {
  const { household: h, today } = c
  const rest = new Rest(text)
  const { names, id, who } = readPeople(c, w)
  const whole = () => new Rest(text).title(w)
  if (kind === 'shopping') {
    rest.take(`^ *(?:${w.buy})(?: some)?`)
    return { kind, entries: things(h, rest.text.replaceAll(gap, ' '), w) }
  }
  if (kind === 'meal') {
    const cookId = who(rest, w.cooks, w.I.cooks) ?? null
    const day = readDay(rest, w, c.lang, today) ?? today
    if (!nearHour(rest, w)) rest.take(w.evening)
    let mealtime: string | undefined
    for (const g of groups)
      if (mealtime === undefined && rest.take(`(?:(?:${w.for}) )?(?:${w.meals[g]})(?: *:)?`))
        mealtime = mealtimeOf(h, g)
    for (const m of h.mealtimes)
      if (mealtime === undefined && rest.take(`(?:(?:${w.for}) )?${escape(m.name)}(?: *:)?`)) mealtime = m.id
    const dish = rest.title(w) || whole()
    const known = [...h.recipes.map((r) => r.name), ...h.meals.map((m) => m.dish)]
    return {
      kind,
      dish: known.find((d) => itemKey(d) === itemKey(dish)) ?? dish,
      day,
      mealtime: mealtime ?? mealtimeOf(h, 'dinner') ?? h.mealtimes.at(-1)?.id ?? '',
      cookId,
    }
  }
  const again = readRepeat(rest, w, today)
  const said = readDay(rest, w, c.lang, today)
  if (kind === 'chore') {
    nearHour(rest, w)
    const holderId = who(rest, w.does, w.I.does) ??
      id(rest.take(`(?<=^ *)(?<n>${names})(?= *[:,${gap}]| +\\p{L})`)?.groups!.n) ??
      id(rest.take(`(?<=[,;${gap}] *)(?<n>${names})(?= *(?:$|[,;.${gap}]))`)?.groups!.n) // prettier-ignore
    const title = rest.title(w) || whole()
    const key = ` ${itemKey(title)} `
    const areaId = h.areas.find((a) => key.includes(` ${itemKey(a.name)} `))?.id
    return { kind, title, day: said ?? again?.day ?? today, holderId, repeat: again?.repeat, areaId }
  }
  const time = readTime(rest, w, false) ?? ''
  if (time) {
    rest.take(w.evening)
    rest.take(w.morning)
  } else nearHour(rest, w)
  let somewhere = false
  const rides: Partial<Record<Way, string>> = {}
  const there = who(rest, w.takes, w.I.takes, () => (somewhere = true))
  const back = who(rest, w.fetches, w.I.fetches, () => (somewhere = true))
  if (there) rides.there = there
  if (back) rides.back = back
  if (somewhere && w.tail) rest.take(`(?:${w.tail})(?= *(?:$|[,;.${gap}]))`)
  const people: string[] = []
  const list = `(?:${names})(?:(?:, | (?:${w.and}) )(?:${names}))*`
  const add = (m: RegExpExecArray) => {
    for (const p of h.people)
      if (!people.includes(p.id) && word(`${escape(p.name)}(?:[’']?s|[’'])?`).test(m[0])) people.push(p.id)
    return gap
  }
  if (c.lang === 'en') rest.take(`${list}[’']s?`, add)
  if (c.lang === 'de') rest.take(`${list}s(?= )`, add)
  rest.take(`(?:${w.of}) ${list}`, add)
  // On its own a name goes with the faces; in the middle of the words it stays there too.
  rest.take(`(?<=(?:^|[,;${gap}]) *)${list}`, add)
  rest.take(list, (m) => {
    add(m)
    return m[0]
  })
  if (somewhere) rest.text = rest.text.replace(new RegExp(`^[\\s,${gap}]*(?:${w.to})(?=[ ${gap}]|(?<=[’']))`, 'iu'), '')
  const title = rest.title(w) || whole()
  return {
    kind,
    title,
    day: said ?? again?.day ?? (time && time < c.now ? addDays(today, 1) : today),
    time,
    repeat: again?.repeat,
    people: people.filter((p) => p !== there && p !== back),
    rides,
  }
}

/** Whether the home, or everyone, buys this. */
const bought = (h: Household, name: string) =>
  knownThing(itemKey(name)) ||
  Object.hasOwn(h.aisleMemory, itemKey(name)) ||
  h.shopping.some((i) => itemKey(i.name) === itemKey(name))

/** The things of a line; "milk and bread" is two when both are things one buys. */
function things(h: Household, line: string, w: Words): Placed[] {
  const parts = splitLine(line).flatMap((part) => {
    const pair = part.split(new RegExp(` (?:${w.and}) `, 'i'))
    return !knownThing(itemKey(part)) && pair.every((p) => bought(h, parseThing(p).name)) ? pair : [part]
  })
  return parts.map(parseThing).map((e) => ({ ...e, sectionId: aisleOf(h, itemKey(e.name)) }))
}

/** What a sentence most likely is, among what may be added. */
function guess(text: string, c: Context, w: Words, kinds: Kind[]): Kind {
  const { household: h } = c
  const rest = new Rest(text)
  const again = readRepeat(rest, w, c.today)
  const day = readDay(rest, w, c.lang, c.today)
  const { who } = readPeople(c, w)
  const has = (source: string) => word(source).test(text)
  const may = (kind: Kind) => kinds.includes(kind)
  if (may('shopping') && !again && !day) {
    if (has(`(?<=^ *)(?:${w.buy})`)) return 'shopping'
    const list = things(h, text, w)
    const known = list.filter((e) => bought(h, e.name)).length
    if (list.length && known * 2 >= list.length && (list.length > 1 || known)) return 'shopping'
  }
  if (may('meal') && !again && who(new Rest(rest.text), w.cooks, w.I.cooks)) return 'meal'
  if (may('appointment')) {
    const left = new Rest(rest.text)
    if (readTime(left, w, false)) return 'appointment'
    if (who(left, w.takes, w.I.takes) || who(left, w.fetches, w.I.fetches)) return 'appointment'
  }
  const own = (read: Read) => itemKey('title' in read ? read.title : '')
  if (may('chore') && h.chores.some((x) => itemKey(x.title) === own(as('chore', text, c, w)))) return 'chore'
  if (may('appointment')) {
    const title = own(as('appointment', text, c, w))
    if (has(w.visits) || h.appointments.some((x) => itemKey(x.title) === title)) return 'appointment'
  }
  const eats = Object.values(w.meals).join('|')
  if (may('appointment') && has(`(?:${eats}) (?:${w.with})`)) return 'appointment'
  if (may('meal') && !again) {
    const read = as('meal', text, c, w)
    const dish = read.kind === 'meal' ? itemKey(read.dish) : ''
    const own = [...h.recipes.map((r) => r.name), ...h.meals.map((m) => m.dish)].some((d) => itemKey(d) === dish)
    if (own || has(w.dishes) || has(eats) || (day && knownThing(dish))) return 'meal'
  }
  return may('chore') ? 'chore' : kinds[0]
}

/**
 * Reads what someone wrote as they would say it, on this device alone: "dentist for Bo Thursday at 15:30, Kai takes
 * her". `kind` is what they said it is; without it the sentence decides.
 */
export function readSentence(text: string, c: Context, kinds: Kind[], kind?: Kind): Read | undefined {
  // Lines that were pasted are things one after the other.
  const line = text
    .trim()
    .replace(/\s*\n\s*/g, ', ')
    .replace(/\s+/g, ' ')
  if (!line || !kinds.length) return undefined
  const w = sentenceWords[c.lang]
  return as(kind ?? guess(line, c, w, kinds), line, c, w)
}

/** What is planned already where a meal would go. */
export const insteadOf = (h: Household, read: Read) =>
  read.kind === 'meal' ? mealOn(h, read.day, read.mealtime) : undefined
