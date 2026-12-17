// A screen that the app on a phone draws itself (OpenSpec change native-shopping). The page stays the engine: it sends
// what to show, already in words, and does what the person asks there through the same code as its own screen.

/** Shopping, as the app shows it. Ids are the items'; words are the person's language. */
export interface ShoppingSurface {
  title: string
  left: string
  /** The home's name, and the faces of who lives there: a letter in their colour, a name of the page's hues. */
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

export interface Surface {
  /** `null`: the page's own screen again. */
  shopping(view: ShoppingSurface | null): void
  /** Gives back how to stop listening. */
  listen(on: (intent: Intent) => void): () => void
}
