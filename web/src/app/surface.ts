// A screen that the app on a phone draws itself (OpenSpec change native-shopping). The page stays the engine: it sends
// what to show, already in words, and does what the person asks there through the same code as its own screen.

/** Shopping, as the app shows it. Ids are the items'; words are the person's language. */
export interface ShoppingSurface {
  title: string
  left: string
  /** The home's name, and the faces of who lives there (the app shows the first six): a letter on a hue of the page. */
  home: string
  faces: { name: string; letter: string; hue: string }[]
  /** `picture`: a ready-made aisle's key, such as "produce", which the app draws in its hue. */
  sections: {
    name?: string
    picture?: { key: string; hue: string }
    items: { id: string; name: string; detail?: string }[]
  }[]
  ticked: { id: string; name: string }[]
  /** The other lists, which open in the page. */
  lists: { id: string; name: string }[]
  /** The last thing done, which can be taken back; `n` tells one from the next. */
  notice?: { text: string; undo: boolean; n: number }
  words: { add: string; ticked: string; empty: string; undo: string; edit: string; shopping: string }
}

/** A face as the app draws it: a letter on a hue of the page. */
export interface FaceSurface {
  name: string
  letter: string
  hue: string
}

/** Today, as the app shows it on a phone (OpenSpec change native-today): the chores of the day, in words. */
export interface TodaySurface {
  title: string
  lead: string
  home: string
  faces: FaceSurface[]
  /** What else the day has (the next event, tonight's meal), with its small words above; tapped, the page's Today opens. */
  day: { above: (string | undefined)[]; text: string }[]
  /** Groups without rows are not shown. */
  groups: {
    name: string
    /** Its rows can be taken, as those that are anyone's. */
    take: boolean
    rows: {
      id: string
      name: string
      /** Empty for none. */
      below: string
      /** A chore picture's name and the hue of whose it is. */
      picture?: { key: string; hue: string }
      face?: FaceSurface
      tick: boolean
    }[]
  }[]
  done: { name: string; face?: FaceSurface }[]
  notice?: { text: string; undo: boolean; n: number }
  words: { take: string; done: string; empty: string; undo: string; day: string }
}

/** What the person did on the app's screen. */
export type Intent =
  | { kind: 'tick'; id: string; on: boolean }
  | { kind: 'add'; line: string }
  | { kind: 'undo' }
  | { kind: 'open'; list: string }
  /** The page's own screen, for what the app's does not do (sections). */
  | { kind: 'page' }
  /** The + beside the app's bar, on Today. */
  | { kind: 'newChore' }
  /** Today: a chore taken by this person, or opened in the page. */
  | { kind: 'take'; id: string }
  | { kind: 'chore'; id: string }

export interface Surface {
  /** `null`: the page's own screen again. */
  shopping(view: ShoppingSurface | null): void
  /** Only where the app draws Today; `null`: the page's own again. */
  today?: (view: TodaySurface | null) => void
  /** Gives back how to stop listening. */
  listen(on: (intent: Intent) => void): () => void
}
