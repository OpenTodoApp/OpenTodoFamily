import { addDays } from '../household/days'
import { hues, type Chore, type Day, type Household, type Person, type Repeat } from '../household/types'
import type { Lang } from '../i18n'

const daily: Repeat = { days: 1, from: 'fixed' }
const weekly: Repeat = { days: 7, from: 'fixed' }
const loosely: Repeat = { days: 14, from: 'elastic' }

const ari: Person = { id: 'ari', name: 'Ari', icon: 'cat', hue: 'orange', account: true }
const sam: Person = { id: 'sam', name: 'Sam', icon: 'leaf', hue: 'green', account: true }
const noor: Person = { id: 'noor', name: 'Noor', icon: 'moon', hue: 'violet', account: true }
const toni: Person = { id: 'toni', name: 'Toni', icon: 'dog', hue: 'red', account: true }
const bo: Person = { id: 'bo', name: 'Bo', icon: 'turtle', hue: 'teal', account: false }
const luce: Person = { id: 'luce', name: 'Luce', icon: 'star', hue: 'yellow', account: false }
const kai: Person = { id: 'kai', name: 'Kai', icon: 'bike', hue: 'blue', account: true }

const mia: Person = { id: 'mia', name: 'Mia', icon: 'sailboat', hue: 'pink', account: true }

const sectionIds = ['produce', 'bakery', 'dairy', 'meat', 'pantry', 'frozen', 'drinks', 'household', 'personal']
const aisleNames: Record<Lang, string[]> = {
  it: [
    'Frutta e verdura',
    'Pane',
    'Latticini e uova',
    'Carne e pesce',
    'Dispensa',
    'Surgelati',
    'Bevande',
    'Per la casa',
    'Igiene',
  ],
  en: [
    'Fruit and veg',
    'Bakery',
    'Dairy and eggs',
    'Meat and fish',
    'Cupboard',
    'Frozen',
    'Drinks',
    'For the home',
    'Personal care',
  ],
}

const things = (id: string, names: string[], ticked: number) =>
  names.map((name, i) => ({ id: `${id}${i}`, name, ...(i < ticked && { tickedAt: 1 }) }))

/** `[name, aisle, quantity]` */
type Item = [string, string, string?]
const items = (list: Item[]) =>
  list.map(([name, sectionId, quantity], i) => ({ id: `s${i}`, name, sectionId, quantity }))
const chores = (list: Omit<Chore, 'id'>[]): Chore[] => list.map((c, i) => ({ ...c, id: `c${i}` }))

type Build = (today: Day, lang: Lang) => Household

const base = (lang: Lang) => ({
  completions: [],
  aisles: sectionIds.map((id, i) => ({ id, name: aisleNames[lang][i], key: id })),
  aisleMemory: {},
  outside: [],
  canInvite: false,
  roles: [],
  lists: [],
  missing: [],
})

const flatmates: Build = (today, lang) => {
  const s = (it: string, en: string) => (lang === 'it' ? it : en)
  return {
    ...base(lang),
    id: 'flatmates',
    name: s('Via Roma 12', '12 Mill Lane'),
    ownerId: 'ari',
    people: [ari, sam],
    areas: [
      {
        id: 'bath',
        name: s('Bagno', 'Bathroom'),
        holderIds: ['sam'],
        includes: s('Pulizia, carta, sapone', 'Cleaning, paper, soap'),
      },
      { id: 'plants', name: s('Piante', 'Plants'), holderIds: ['ari'] },
    ],
    chores: chores([
      {
        title: s('Portare giù il vetro', 'Take the glass down'),
        holderId: null,
        day: addDays(today, -1),
        repeat: weekly,
      },
      {
        title: s('Piatti', 'Dishes'),
        holderId: null,
        day: today,
        repeat: daily,
        doneMeans: s(
          'Lavati e asciugati, lavello vuoto, piano pulito.',
          'Washed and dried, sink empty, worktop clean.',
        ),
      },
      {
        title: s('Annaffiare', 'Water the plants'),
        holderId: 'ari',
        day: today,
        repeat: { days: 3, from: 'elastic' },
        areaId: 'plants',
      },
      {
        title: s('Pulire il bagno', 'Clean the bathroom'),
        holderId: 'sam',
        day: today,
        repeat: loosely,
        areaId: 'bath',
      },
      { title: s('Pagare internet', 'Pay the internet bill'), holderId: 'ari', day: addDays(today, 2) },
    ]),
    shopping: items([
      [s('latte', 'milk'), 'dairy', '2'],
      [s('caffè', 'coffee'), 'pantry'],
      [s('pomodori', 'tomatoes'), 'produce'],
      [s('carta igienica', 'toilet paper'), 'household'],
      [s('pane', 'bread'), 'bakery'],
    ]),
    lists: [
      {
        id: 'gift',
        name: s('Regalo per Sam', 'Present for Sam'),
        by: 'ari',
        with: [],
        everyone: false,
        sections: [],
        items: things('g', [s('Vaso di terracotta', 'Clay pot'), s('Semi di basilico', 'Basil seeds')], 0),
      },
    ],
  }
}

const generations: Build = (today, lang) => {
  const s = (it: string, en: string) => (lang === 'it' ? it : en)
  return {
    ...base(lang),
    id: 'generations',
    name: s('Casa del melo', 'Appletree House'),
    ownerId: 'noor',
    outside: [{ ...mia, ready: true }],
    roles: [{ id: 'small', name: s('Piccole mani', 'Small hands'), people: false, chores: false }],
    people: [noor, toni, ari, { ...luce, roleId: 'small' }, { ...bo, roleId: 'small' }, kai],
    areas: [
      {
        id: 'kitchen',
        name: s('Cucina', 'Kitchen'),
        holderIds: ['toni'],
        passing: { from: 'toni', to: 'ari' },
        includes: s('Piatti, fornelli, frigorifero, cosa manca', 'Dishes, hob, fridge, what is running out'),
      },
      {
        id: 'laundry',
        name: s('Bucato', 'Laundry'),
        holderIds: ['ari', 'kai'],
        includes: s('Lavare, stendere, piegare', 'Wash, hang, fold'),
      },
      { id: 'pets', name: s('Animali', 'Pets'), holderIds: ['luce'] },
      { id: 'garden', name: s('Orto', 'Garden'), holderIds: [] },
    ],
    chores: chores([
      {
        title: s('Dare da mangiare al gatto', 'Feed the cat'),
        holderId: 'luce',
        day: today,
        repeat: daily,
        areaId: 'pets',
      },
      { title: s('Apparecchiare', 'Set the table'), holderId: 'bo', day: today, repeat: daily },
      {
        title: s('Svuotare la lavastoviglie', 'Empty the dishwasher'),
        holderId: null,
        day: today,
        repeat: daily,
        areaId: 'kitchen',
        doneMeans: s(
          'Tutto al suo posto, anche il cestello delle posate.',
          'Everything in its place, the cutlery basket too.',
        ),
      },
      { title: s('Stendere il bucato', 'Hang the washing'), holderId: 'ari', day: today, areaId: 'laundry' },
      {
        title: s('Ritirare il pacco in posta prima che chiuda', 'Pick up the parcel before the post office closes'),
        holderId: 'ari',
        day: addDays(today, -2),
      },
      { title: s('Portare fuori la spazzatura', 'Take the bins out'), holderId: null, day: today, repeat: weekly },
      { title: s('Accompagnare Noor alla visita', 'Go with Noor to the appointment'), holderId: 'kai', day: today },
      {
        title: s('Pulire il frigorifero', 'Clean the fridge'),
        holderId: 'toni',
        day: addDays(today, 1),
        repeat: loosely,
        areaId: 'kitchen',
      },
      {
        title: s('Innaffiare l’orto', 'Water the garden'),
        holderId: null,
        day: addDays(today, 3),
        repeat: { days: 3, from: 'elastic' },
        areaId: 'garden',
      },
    ]),
    shopping: items([
      [s('mele', 'apples'), 'produce', '1 kg'],
      [s('carote', 'carrots'), 'produce'],
      [s('banane', 'bananas'), 'produce', '6'],
      [s('pane', 'bread'), 'bakery', '2'],
      [s('latte', 'milk'), 'dairy', '3'],
      [s('uova', 'eggs'), 'dairy', '12'],
      [s('yogurt senza lattosio', 'lactose-free yogurt'), 'dairy', '4'],
      [s('ceci', 'chickpeas'), 'pantry'],
      [s('pasta', 'pasta'), 'pantry', '2'],
      [s('crocchette per il gatto', 'cat food'), ''],
      [s('detersivo', 'detergent'), 'household'],
    ]),
    lists: [
      {
        id: 'gift',
        name: s('Regalo per Toni', 'Present for Toni'),
        by: 'ari',
        with: [],
        everyone: false,
        sections: [],
        items: things(
          'g',
          [s('Guanti da giardino', 'Gardening gloves'), s('Biglietto', 'Card'), s('Cioccolato', 'Chocolate')],
          1,
        ),
      },
      {
        id: 'bags',
        name: s('Valigia per il mare', 'Bags for the sea'),
        by: 'toni',
        with: ['noor', 'ari', 'kai'],
        everyone: true,
        sections: [],
        items: things(
          'b',
          [
            s('Costumi', 'Swimsuits'),
            s('Crema solare', 'Sun cream'),
            s('Cibo per il gatto', 'Food for the cat'),
            s('Caricatori', 'Chargers'),
            s('Carte da gioco', 'Playing cards'),
          ],
          2,
        ),
      },
    ],
  }
}

const river: Build = (today, lang) => {
  const s = (it: string, en: string) => (lang === 'it' ? it : en)
  return {
    ...base(lang),
    id: 'river',
    name: s('Casa sul fiume', 'River house'),
    ownerId: 'kai',
    people: [kai, toni, noor],
    areas: [],
    chores: chores([
      { title: s('Preparare lo zaino', 'Pack the bag'), holderId: 'kai', day: today },
      { title: s('Piatti', 'Dishes'), holderId: null, day: today, repeat: daily },
      { title: s('Portare fuori il cane', 'Walk the dog'), holderId: 'toni', day: today, repeat: daily },
    ]),
    shopping: items([
      [s('pane', 'bread'), 'bakery'],
      [s('limoni', 'lemons'), 'produce', '3'],
    ]),
  }
}

const centre: Build = (today, lang) => {
  const s = (it: string, en: string) => (lang === 'it' ? it : en)
  return {
    ...base(lang),
    id: 'centre',
    name: s('Casa in centro', 'Flat in town'),
    ownerId: 'kai',
    people: [kai, sam],
    areas: [{ id: 'kitchen', name: s('Cucina', 'Kitchen'), holderIds: ['sam', 'kai'] }],
    chores: chores([
      { title: s('Passare l’aspirapolvere', 'Vacuum'), holderId: null, day: today, repeat: loosely },
      { title: s('Cucinare', 'Cook'), holderId: 'kai', day: today, areaId: 'kitchen' },
    ]),
    shopping: [],
  }
}

/** Twelve people, long names and forty things to buy: not offered, used by the tests. */
const crowd: Build = (today, lang) => {
  const names = [
    'Ari',
    'Sam',
    'Massimiliana Bernadette',
    'Bo',
    'Noor',
    'Toni',
    'Luce',
    'Kai',
    'Wolfeschlegelstein',
    'Jo',
    'Mio',
    'Ze',
  ]
  const icons = ['cat', 'leaf', 'moon', 'dog', 'turtle', 'star', 'bike', 'fish', 'sun', 'rocket', 'bird', 'unknown']
  const people = names.map((name, i): Person => ({ id: `p${i}`, name, icon: icons[i], hue: hues[i], account: true }))
  return {
    ...base(lang),
    ownerId: 'p0',
    id: 'crowd',
    name: 'Crowd',
    people,
    areas: [{ id: 'all', name: 'Donaudampfschifffahrtsgesellschaft', holderIds: people.map((p) => p.id) }],
    chores: chores(
      people.map((p, i) => ({
        title: i % 2 ? `Chore ${i}` : `A chore with a rather long title that needs two lines ${i}`,
        holderId: p.id,
        day: today,
        repeat: daily,
      })),
    ),
    shopping: items(Array.from({ length: 40 }, (_, i): Item => [`thing ${i}`, sectionIds[i % sectionIds.length]])),
  }
}

export const samples = { generations, flatmates, river, centre, crowd } satisfies Record<string, Build>
export type SampleId = keyof typeof samples
/** The ones a visitor can pick. */
export const offered: SampleId[] = ['generations', 'flatmates', 'river', 'centre']
/** Who the visitor is at first: someone who lives in both of the last two homes. */
export const firstPerson: Record<SampleId, string> = {
  generations: 'ari',
  flatmates: 'ari',
  river: 'kai',
  centre: 'kai',
  crowd: 'p0',
}
