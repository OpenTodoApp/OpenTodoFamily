/** What a person can be drawn as, told apart without reading: `assets/drawings.svg` has each by its name. */

/** Those with a face, which has moods. */
const creatures = [
  'cat',
  'dog',
  'rabbit',
  'bird',
  'fish',
  'turtle',
  'squirrel',
  'snail',
  'panda',
  'ghost',
  'bug',
  'shrimp',
  'robot',
  'sun',
  'moon',
  'star',
] as const
/** Plain drawings, for who would rather not be a creature. */
const things = [
  'leaf',
  'mountain',
  'coffee',
  'sailboat',
  'flower',
  'sprout',
  'umbrella',
  'bike',
  'rocket',
  'plane',
  'music',
  'palette',
  'paw',
  'feather',
  'pine',
  'palm',
  'clover',
  'snowflake',
  'rainbow',
  'flame',
  'cherry',
  'carrot',
  'pizza',
  'icecream',
  'heart',
  'crown',
  'guitar',
  'headphones',
  'gamepad',
  'book',
  'ball',
  'tent',
] as const

export type FaceIcon = (typeof creatures)[number] | (typeof things)[number]
/** In the order they are offered: things first, so that nobody has to look for one among the animals. */
export const faceIcons: readonly FaceIcon[] = [...things, ...creatures]
export const isFaceIcon = (name: string): name is FaceIcon => (faceIcons as readonly string[]).includes(name)
export const hasMoods = (name: string) => (creatures as readonly string[]).includes(name)
