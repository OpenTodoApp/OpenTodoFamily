// A screen that the app on a phone draws itself (OpenSpec change native-shopping). The page stays the engine: it sends
// what to show, already in words, and does what the person asks there through the same code as its own screen.

/** Shopping, as the app shows it. Ids are the items'; words are the person's language. */
export interface ShoppingSurface {
  title: string
  left: string
  /** The home's name, and the faces of who lives there (the app shows the first six): a letter on a hue of the page. */
  home: string
  faces: FaceSurface[]
  /** Who is using the app, at the top beside the title. */
  me?: FaceSurface
  /** The sky behind the title; none when the home has a picture, or wants nothing there. */
  scene?: { evening: boolean }
  /** `aisle`: a ready-made aisle's key, such as "produce"; `hue`: the colour of its tiles. */
  sections: {
    name?: string
    aisle?: string
    hue: string
    items: ItemSurface[]
  }[]
  ticked: ItemSurface[]
  /** The other lists, which open in the page. */
  lists: { id: string; name: string }[]
  /** The last thing done, which can be taken back; `n` tells one from the next. */
  notice?: { text: string; undo: boolean; n: number }
  words: { add: string; ticked: string; empty: string; undo: string; edit: string; shopping: string }
}

/** Something to buy. `drawing`: one of the drawings the apps carry; its first letter when nobody drew it. */
export interface ItemSurface {
  id: string
  name: string
  detail?: string
  drawing?: string
  /** Who gets it, and the same in words, to be read out (OpenSpec change i-get-it). */
  face?: FaceSurface
  whose?: string
  /** What holding it does, in words; none when it does nothing. */
  claim?: string
}

/** A face as the app draws it: a letter on a hue of the page, or the person's drawing in their full colour. */
export interface FaceSurface {
  name: string
  letter: string
  hue: string
  /** One of the drawings the apps carry (OpenSpec change native-lived-in); the letter when it is none. */
  drawing?: string
  /** For a drawing of a creature: how it looks now. */
  mood?: 'awake' | 'happy' | 'asleep'
}

/** Today, as the app shows it on a phone (OpenSpec change native-today): the chores of the day, in words. */
export interface TodaySurface {
  title: string
  lead: string
  home: string
  faces: FaceSurface[]
  /** Who is using the app, at the top beside the title. */
  me?: FaceSurface
  /** The house behind the title, with as many windows lit as chores done today; none when the home has a picture, or wants nothing there. */
  scene?: { lit: number; evening: boolean }
  /** Instead of my tiles, once all mine are done and I did some of them. */
  calm?: string
  /** What else the day has (the next event, tonight's meal), with its small words above; tapped, the page's Today opens. */
  day: { above: (string | undefined)[]; text: string; face?: FaceSurface }[]
  /** Groups without rows are not shown. */
  groups: {
    name: string
    /** Its rows can be taken, as those that are anyone's. */
    take: boolean
    /** Mine: large tiles in my full colour. */
    mine?: boolean
    /** A card for each person, which opens their rows; the rows of a person follow each other. */
    people?: boolean
    rows: {
      id: string
      name: string
      /** Empty for none. */
      below: string
      /** A chore picture's name (`note` when none fits) and the hue of whose it is. */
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
  /** Held: it is this person's, or no longer. */
  | { kind: 'claim'; id: string }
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
