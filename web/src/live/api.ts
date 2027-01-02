import type { Day, Household } from '../household/types'
import { aisleOf } from '../household/aisles'
import { reloadOnce } from './reload'

/** A call the server refused, or that never reached it. `code` is the server's own; see `errors` in the messages. */
export class Refused extends Error {
  readonly code: string
  readonly status: number
  constructor(code: string, status = 0) {
    super(code)
    this.code = code
    this.status = status
  }
  /** Nobody answered: the same call may work in a moment. */
  get unreachable() {
    return this.code === 'offline' || this.code === 'unreachable'
  }
}

export type Call = <T>(method: string, path: string, body?: unknown) => Promise<T>

export const call: Call = async (method, path, body) => {
  let answer: Response
  const text = body === undefined ? undefined : JSON.stringify(body)
  try {
    answer = await fetch(`/api${path}`, {
      method,
      // Asked for JSON, a sign-in in front of the server can answer 401 in place of its page.
      headers: { Accept: 'application/json', ...(text && { 'Content-Type': 'application/json' }) },
      body: text,
      // It still arrives when the app is closed right after a tap. A browser takes 64 KB this way: no photos.
      keepalive: !!text && text.length < 16_000,
      signal: AbortSignal.timeout(30_000),
      redirect: 'manual', // the server sends no call elsewhere
    })
  } catch {
    throw new Refused('offline')
  }
  const read = await answer.json().catch(() => null)
  if (answer.ok && read) return read
  // Not the server's words: a sign-in in front of it has ended, and the page opened again shows it. The app on a phone
  // opens no other address.
  if (answer.type === 'opaqueredirect' || (answer.status === 401 && !read?.error?.code)) {
    if (!window.familyShell) reloadOnce()
    throw new Refused('offline')
  }
  // A proxy in between answers in its own words when the server is away.
  const code = read?.error?.code ?? ([502, 503, 504].includes(answer.status) ? 'offline' : 'internal')
  throw new Refused(code, answer.status)
}

/** What the server sends: an undated chore has no day, and the aisles of bought things are a list. */
export interface Sent extends Omit<Household, 'aisleMemory'> {
  bought: { name: string; sectionId: string; loose?: boolean }[]
}

export function received(sent: Sent, today: Day, key: (name: string) => string): Household {
  const { bought, ...h } = sent
  const placed = [...bought, ...h.shopping].filter((i) => i.sectionId || i.loose)
  const home: Household = {
    ...h,
    chores: h.chores.map((c) => (c.day ? c : { ...c, day: today })),
    aisleMemory: Object.fromEntries(placed.map((i) => [key(i.name), i.sectionId])),
  }
  // What was added elsewhere, such as by Home Assistant, has no aisle: it goes where it would if it was written here.
  const shopping = h.shopping.map((i) => (i.sectionId || i.loose ? i : { ...i, sectionId: aisleOf(home, key(i.name)) }))
  return { ...home, shopping }
}

export interface Me {
  id: string
  name: string
  shared: boolean
  /** The language the person chose last, on any device of their own; empty when they never did. */
  lang?: string
  /** Signed in with a helper's link, until then (ms): someone of the home without an account. */
  helper?: boolean
  until?: number
}
/** One of the person's other apps of the family, OpenTodo first. */
export interface FamilyApp {
  app: string
  url: string
}
export interface Helper {
  person: string
  /** Milliseconds. */
  until: number
}
export interface Status {
  setUp: boolean
  me?: Me
  /** For whoever has to sign in: the name of the OpenTodo, when it has one outside the server. */
  openTodo?: string
}
export interface Connection {
  /** Where this server finds OpenTodo. */
  address: string
  /** Where a phone finds it, or empty. */
  link: string
  /** The address is set on the server, not here. */
  fixed: boolean
  /** Missing when OpenTodo does not answer, and empty when it does not say. */
  version?: string
  email?: string
}
export interface Device {
  id: number
  device: string
  shared: boolean
  usedAt: number
  /** The one that asks. */
  this: boolean
}
