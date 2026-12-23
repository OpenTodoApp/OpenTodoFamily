import type { Chore } from './types'

/** The drawings a chore can have, by name; the name is what OpenTodo keeps. */
export const pictures = [
  'utensils',
  'utensils-crossed',
  'washing-machine',
  'shirt',
  'trash-2',
  'sprout',
  'flower-2',
  'paw-print',
  'bed-double',
  'toy-brick',
  'backpack',
  'book-open',
  'bath',
  'brush-cleaning',
  'chef-hat',
  'refrigerator',
  'shopping-cart',
  'car',
  'package',
] as const

export type Picture = (typeof pictures)[number]

/**
 * Words people use, in each language, the more particular first: "lavastoviglie" before
 * "lava", "water the plants" before water.
 */
const known: [RegExp, Picture][] = [
  [/lavastovigli|stovigli|piatt|dishwasher|dishes|washing.up|abwasch|geschirr|spülmaschine|spülen/, 'utensils-crossed'],
  [/apparecchi|sparecchi|tavol|table|lunch ?box|tisch|brotdose|pausenbrot/, 'utensils'],
  [/piant|fiori|annaffi|giardin|orto|plant|flower|garden|lawn|prato|pflanz|blume|gieß|garten|rasen|beet/, 'sprout'],
  [/bucat|lavatric|stend|panni|laundry|washing|hang|(?<!bett)wäsche|waschmaschine|aufhäng/, 'washing-machine'],
  [/vestit|pieg|stir|cassett|clothes|fold|iron|wardrobe|armadio|kleid|falten|bügel/, 'shirt'],
  [
    /spazzatur|rifiut|immondizi|pattumier|differenziat|vetro|carta|plastic|bin|rubbish|trash|recycl|glass|müll|abfall|tonne|altpapier|altglas|gelbe/,
    'trash-2',
  ],
  [
    /gatt|cane|cani|pesc|criceto|lettier|ciotol|animal|cat\b|dog|fish|pet|litter|feed|walk|katze|hund|fisch|hamster|katzenklo|fütter|gassi|haustier/,
    'paw-print',
  ],
  [/lett[oi]|bed|bett/, 'bed-double'],
  [/giocattol|giochi|lego|camerett|toys?\b|tidy|riordin|spielzeug|spielsachen|kinderzimmer/, 'toy-brick'],
  [/zain|cartell|school ?bag|backpack|ranzen|schultasche|rucksack/, 'backpack'],
  [/compit|legg|studi|homework|read|study|practi|hausaufgabe|lesen|lernen|üben/, 'book-open'],
  [
    /bagn|docci|lavandin|wc|water|toilet|bath|shower|sink|\bbad\b|badezimmer|dusche|waschbecken|klo\b|toilette|wanne/,
    'bath',
  ],
  [
    /pulis|spazz|scop|aspir|polver|pavimen|mocio|clean|sweep|mop|vacuum|hoover|dust|floor|putz|fegen|kehren|saug|staub|wisch|boden/,
    'brush-cleaning',
  ],
  [/frigo|fridge|kühlschrank/, 'refrigerator'],
  [
    /cucin|fornell|forno|cena|pranzo|colazion|kitchen|hob|oven|stove|cook|dinner|lunch|breakfast|bake|koch|essen|frühstück|backen/,
    'chef-hat',
  ],
  [/spesa|compr|supermerc|shop|buy|groceries|einkauf|kaufen|supermarkt/, 'shopping-cart'],
  [/pacc|posta|parcel|post office|package|paket|\bpost\b/, 'package'],
  [/accompagn|riprend|porta |macchin|auto\b|drive|pick up|drop off|car\b|bringen|abholen|fahren/, 'car'],
]

/** The chosen picture, or the one the title or else the room suggests; none when nothing does. */
export function pictureOf(
  chore: { title: string; picture?: string; ride?: Chore['ride'] },
  room?: string,
): Picture | undefined {
  if (chore.picture && (pictures as readonly string[]).includes(chore.picture)) return chore.picture as Picture
  if (chore.ride?.way === 'bag') return 'backpack'
  if (chore.ride) return 'car' // taking someone to an appointment, or picking them up
  const guess = (words: string) => known.find(([w]) => w.test(words.toLowerCase()))?.[1]
  return guess(chore.title) ?? (room ? guess(room) : undefined)
}
