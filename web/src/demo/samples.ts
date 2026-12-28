import { addDays, mondayOf } from '../household/days'
import { settle } from '../household/turns'
import {
  type Appointment,
  hues,
  type Chore,
  type Day,
  type HomeDate,
  type Household,
  type Person,
  type Repeat,
} from '../household/types'
import type { Lang } from '../i18n'
import { demoIn } from './samples.ru'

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
  de: [
    'Obst und Gemüse',
    'Brot',
    'Milchprodukte und Eier',
    'Fleisch und Fisch',
    'Vorrat',
    'Tiefkühl',
    'Getränke',
    'Für den Haushalt',
    'Pflege',
  ],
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
  ru: [
    'Фрукты и овощи',
    'Хлеб',
    'Молочное и яйца',
    'Мясо и рыба',
    'Кладовая',
    'Заморозка',
    'Напитки',
    'Для дома',
    'Гигиена',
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
  names.map((name, i) => ({ id: `${id}${i}`, name, ...(i < ticked && { tickedAt: Date.now() - 3_600_000 }) }))

/** `[name, aisle, quantity]` */
type Item = [string, string, string?]
const items = (list: Item[]) =>
  list.map(([name, sectionId, quantity], i) => ({ id: `s${i}`, name, sectionId, quantity }))
const chores = (list: Omit<Chore, 'id'>[]): Chore[] => list.map((c, i) => ({ ...c, id: `c${i}` }))

const steps = (titles: string, done = 0) =>
  titles.split(', ').map((title, i) => ({ title, ...(i < done && { done: true }) }))

/** A birthday so many days from today, of someone who turns so many years. */
const birthday = (today: Day, { id, name }: Person, days: number, years: number): HomeDate => {
  const next = addDays(today, days)
  return {
    id: `b-${id}`,
    name,
    day: `${Number(next.slice(0, 4)) - years}${next.slice(4)}`,
    yearly: true,
    birthday: true,
    personId: id,
  }
}
const once = (id: string, name: string, day: Day): HomeDate => ({
  id,
  name,
  day,
  yearly: false,
  birthday: false,
  personId: null,
})

type Build = (today: Day, lang: Lang) => Household

/** `[days from today, mealtime, dish, cook]` */
const meals = (today: Day, list: [number, string, string, string?][]) =>
  list.map(([days, mealtimeId, dish, cookId]) => ({
    day: addDays(today, days),
    mealtimeId,
    dish,
    cookId: cookId ?? null,
  }))
const mealtimes = (names: Record<string, string>) => Object.entries(names).map(([id, name]) => ({ id, name, key: '' }))
const recipes = (list: [string, string, string?][]) =>
  list.map(([name, ingredients, text], i) => ({
    id: `r${i}`,
    name,
    ingredients: ingredients.split(', '),
    text: text ?? '',
  }))

/** `[calendar, title, start, end, place, days]`, the hours being today's or those of `days` later; without them it is the whole day. */
const events = (today: Day, list: [string, string, string?, string?, string?, number?][]) =>
  list.map(([calendarId, title, from, to, place, days = 0], i) => ({
    id: `e${i}`,
    calendarId,
    title,
    place,
    from: from ? `${addDays(today, days)}T${from}` : addDays(today, days),
    to: to ? `${addDays(today, days)}T${to}` : addDays(today, days + 1),
  }))

/** `[title, days from today, time, whose, every so many days, place]`; without a time it is the whole day. */
const appointments = (today: Day, list: [string, number, string, string[], number?, string?][]): Appointment[] =>
  list.map(([title, days, time, people, every, place], i) => ({
    id: `a${i}`,
    title,
    // What repeats began a while ago.
    day: addDays(today, days - (every ?? 0) * 6),
    people,
    ...(time && { time }),
    ...(place && { place }),
    ...(every && { repeat: { days: every, from: 'fixed' as const } }),
  }))

const base = (lang: Lang) => ({
  completions: [],
  aisles: sectionIds.map((id, i) => ({ id, name: aisleNames[lang][i], key: id })),
  aisleMemory: {},
  outside: [],
  canInvite: false,
  roles: [],
  lists: [],
  meals: [],
  mealtimes: mealtimes(
    lang === 'it'
      ? { breakfast: 'Colazione', lunch: 'Pranzo', dinner: 'Cena' }
      : {
          breakfast: demoIn(lang, 'Breakfast'),
          lunch: demoIn(lang, 'Lunch'),
          dinner: demoIn(lang, 'Dinner'),
        },
  ),
  recipes: [],
  calendars: [],
  events: [],
  appointments: [],
  dates: [],
  missing: [],
})

const flatmates: Build = (today, lang) => {
  const s = (it: string, en: string) => (lang === 'it' ? it : demoIn(lang, en))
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
        steps: steps(s('Specchio, Lavandino, Doccia, WC, Pavimento', 'Mirror, Sink, Shower, Toilet, Floor'), 2),
      },
      { title: s('Pagare internet', 'Pay the internet bill'), holderId: 'ari', day: addDays(today, 2) },
      {
        title: s('Borsa per Arrampicata', 'Bag for Climbing'),
        holderId: 'sam',
        day: addDays(today, 1),
        repeat: weekly,
        ride: { eventId: 'a1', way: 'bag' },
        steps: steps(s('Scarpette, Magnesite, Asciugamano', 'Shoes, Chalk, Towel')),
      },
    ]),
    shopping: items([
      [s('latte', 'milk'), 'dairy', '2'],
      [s('caffè', 'coffee'), 'pantry'],
      [s('pomodori', 'tomatoes'), 'produce'],
      [s('carta igienica', 'toilet paper'), 'household'],
      [s('pane', 'bread'), 'bakery'],
    ]),
    meals: meals(today, [
      [-3, 'dinner', s('Curry di lenticchie', 'Lentil curry'), 'sam'],
      [-5, 'dinner', s('Insalata di riso', 'Rice salad'), 'ari'],
    ]),
    recipes: recipes([
      [
        s('Curry di lenticchie', 'Lentil curry'),
        s('250 g lenticchie, 1 cipolla, pomodori, latte di cocco', '250 g lentils, 1 onion, tomatoes, coconut milk'),
      ],
    ]),
    appointments: appointments(today, [
      [s('Tecnico di internet', 'Internet technician'), 1, '10:00', []],
      [s('Arrampicata', 'Climbing'), 2, '19:00', ['sam'], 7, s('Palestra', 'Climbing hall')],
      [s('Cena di casa', 'House dinner'), 4, '20:00', ['ari', 'sam']],
    ]),
    calendars: [{ id: 'sam', name: s('Uscite', 'Going out'), personId: 'sam', mine: false }],
    events: events(today, [['sam', s('Cena con Noor', 'Dinner with Noor'), '20:00', '22:30']]),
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
  const s = (it: string, en: string) => (lang === 'it' ? it : demoIn(lang, en))
  const ago = (days: number) => Date.now() - days * 86_400_000
  const bath = { areaId: 'bath', holderId: 'ari', turns: ['ari', 'toni'] }
  return {
    ...base(lang),
    id: 'generations',
    name: s('Casa del melo', 'Appletree House'),
    ownerId: 'noor',
    outside: [{ ...mia, ready: true }],
    roles: [{ id: 'small', name: s('Piccole mani', 'Small hands'), people: false, chores: false }],
    people: [noor, toni, ari, { ...luce, roleId: 'small' }, { ...bo, roleId: 'small' }, kai],
    // The week the app looks back on: on a Monday the one before. Its thinking was mostly Toni's.
    load: {
      week: {
        from: mondayOf(today) === today ? addDays(today, -7) : mondayOf(today),
        doing: { toni: 9, ari: 7, noor: 4, luce: 3, kai: 2 },
        thinking: { toni: 16, ari: 2, noor: 1 },
        rooms: { kitchen: 14, pets: 6, laundry: 4 },
      },
    },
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
      { id: 'bath', name: s('Bagno', 'Bathroom'), holderIds: ['ari', 'toni'] },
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
      {
        title: s('Stendere il bucato', 'Hang the washing'),
        holderId: 'ari',
        day: today,
        areaId: 'laundry',
      },
      {
        title: s('Ritirare il pacco in posta prima che chiuda', 'Pick up the parcel before the post office closes'),
        holderId: 'ari',
        day: addDays(today, -2),
      },
      { title: s('Portare fuori la spazzatura', 'Take the bins out'), holderId: null, day: today, repeat: weekly },
      {
        title: s('Aspirapolvere in corridoio', 'Vacuum the hall'),
        holderId: 'kai',
        day: addDays(today, 1),
        repeat: weekly,
        turns: ['ari', 'kai', 'bo'],
      },
      {
        title: s('Accompagnare Noor alla visita', 'Go with Noor to the appointment'),
        holderId: 'kai',
        day: today,
        ride: { eventId: 'e2', way: 'there' },
      },
      {
        title: s('Pulire il frigorifero', 'Clean the fridge'),
        holderId: 'toni',
        day: addDays(today, 1),
        repeat: loosely,
        doneAt: ago(13),
        areaId: 'kitchen',
        steps: steps(
          s(
            'Buttare quello che è scaduto, Lavare i ripiani, Asciugare',
            'Throw out what is old, Wash the shelves, Dry',
          ),
        ),
      },
      {
        title: s('Innaffiare l’orto', 'Water the garden'),
        holderId: null,
        day: addDays(today, 3),
        repeat: { days: 3, from: 'elastic' },
        areaId: 'garden',
      },
      {
        title: s('Doccia', 'Shower'),
        ...bath,
        day: addDays(today, 2),
        repeat: { days: 7, from: 'elastic' },
        doneAt: ago(5),
      },
      {
        title: s('Lavandino e WC', 'Sink and toilet'),
        ...bath,
        day: addDays(today, 4),
        repeat: { days: 7, from: 'elastic' },
        doneAt: ago(3),
      },
      { title: s('Specchio', 'Mirror'), ...bath, day: addDays(today, 9), repeat: loosely, doneAt: ago(5) },
      {
        title: s('Borsa per Judo', 'Bag for Judo'),
        holderId: 'bo',
        day: addDays(today, 1),
        repeat: weekly,
        ride: { eventId: 'a0', way: 'bag' },
        steps: steps(s('Judogi, Cintura, Acqua', 'Judo suit, Belt, Water')),
      },
    ]),
    dates: [
      birthday(today, luce, 12, 8),
      once('play', s('Recita di Bo', 'Bo’s school play'), addDays(today, 4)),
      once('sea', s('Vacanza al mare', 'Trip to the sea'), addDays(today, 26)),
      birthday(today, toni, 141, 41),
      birthday(today, ari, 203, 39),
    ],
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
    mealtimes: mealtimes({
      breakfast: s('Colazione', 'Breakfast'),
      lunch: s('Pranzo', 'Lunch'),
      snack: s('Merenda', 'Snack'),
      dinner: s('Cena', 'Dinner'),
    }),
    meals: meals(today, [
      [0, 'dinner', s('Pasta al forno', 'Baked pasta'), 'toni'],
      [1, 'dinner', s('Zuppa di ceci', 'Chickpea soup'), 'ari'],
      [3, 'dinner', s('Fuori casa', 'Eating out')],
      [0, 'lunch', s('Panini', 'Sandwiches')],
      [1, 'lunch', s('Avanzi', 'Leftovers')],
      [0, 'snack', s('Mela e biscotti', 'Apple and biscuits')],
      [-1, 'lunch', s('Insalata di farro', 'Spelt salad'), 'noor'],
      [-6, 'breakfast', s('Porridge', 'Porridge'), 'toni'],
      [-8, 'breakfast', s('Pancake', 'Pancakes'), 'ari'],
      [5, 'breakfast', s('Pancake', 'Pancakes'), 'ari'],
      [-1, 'dinner', s('Riso con le zucchine', 'Rice with courgettes'), 'kai'],
      [-2, 'dinner', s('Avanzi', 'Leftovers')],
      [-4, 'dinner', s('Frittata', 'Frittata'), 'noor'],
      [-9, 'dinner', s('Pizza', 'Pizza'), 'ari'],
      [-16, 'dinner', s('Curry di verdure', 'Vegetable curry'), 'kai'],
      [-25, 'dinner', s('Polpette', 'Meatballs'), 'toni'],
      [-5, 'dinner', s('Zuppa di ceci', 'Chickpea soup'), 'ari'],
      [-7, 'dinner', s('Riso con le zucchine', 'Rice with courgettes'), 'kai'],
      [-8, 'dinner', s('Pasta al forno', 'Baked pasta'), 'toni'],
      [-10, 'dinner', s('Zuppa di ceci', 'Chickpea soup'), 'ari'],
      [-11, 'dinner', s('Frittata', 'Frittata'), 'noor'],
      [-12, 'dinner', s('Avanzi', 'Leftovers')],
      [-13, 'dinner', s('Riso con le zucchine', 'Rice with courgettes'), 'kai'],
      [-14, 'dinner', s('Pasta al forno', 'Baked pasta'), 'toni'],
      [-15, 'dinner', s('Frittata', 'Frittata'), 'noor'],
      [-17, 'dinner', s('Zuppa di ceci', 'Chickpea soup'), 'ari'],
      [-18, 'dinner', s('Avanzi', 'Leftovers')],
      [-19, 'dinner', s('Riso con le zucchine', 'Rice with courgettes'), 'kai'],
      [-20, 'dinner', s('Pasta al forno', 'Baked pasta'), 'toni'],
      [-8, 'lunch', s('Insalata di farro', 'Spelt salad'), 'noor'],
      [-14, 'lunch', s('Avanzi', 'Leftovers')],
      [-15, 'lunch', s('Insalata di farro', 'Spelt salad'), 'noor'],
    ]),
    recipes: recipes([
      [
        s('Pasta al forno', 'Baked pasta'),
        s(
          '400 g pasta, 700 g passata, 2 mozzarelle, 100 g parmigiano, basilico',
          '400 g pasta, 700 g passata, 2 mozzarella, 100 g parmesan, basil',
        ),
        s(
          'Cuoci la pasta metà del tempo. Mescola con la passata e metà della mozzarella.\n\nMetti il resto sopra e inforna a 200° per 25 minuti. Aspetta dieci minuti prima di tagliarla.',
          'Cook the pasta for half the time. Mix it with the passata and half the mozzarella.\n\nPut the rest on top and bake at 200° for 25 minutes. Wait ten minutes before cutting it.',
        ),
      ],
      [
        s('Zuppa di ceci', 'Chickpea soup'),
        s('2 scatole di ceci, 1 cipolla, 2 carote, rosmarino', '2 tins of chickpeas, 1 onion, 2 carrots, rosemary'),
        s('Frulla metà dei ceci, così diventa cremosa.', 'Blend half the chickpeas, it gets creamy.'),
      ],
      [s('Frittata', 'Frittata'), s('6 uova, 2 patate, 1 cipolla', '6 eggs, 2 potatoes, 1 onion')],
      [
        s('Curry di verdure', 'Vegetable curry'),
        s(
          'riso, latte di cocco, 1 cavolfiore, 2 carote, zenzero',
          'rice, coconut milk, 1 cauliflower, 2 carrots, ginger',
        ),
        s('Per Bo senza peperoncino.', 'No chilli for Bo.'),
      ],
      [
        s('Polpette', 'Meatballs'),
        s('500 g macinato, 1 uovo, pangrattato, 700 g passata', '500 g mince, 1 egg, breadcrumbs, 700 g passata'),
      ],
      [
        s('Riso con le zucchine', 'Rice with courgettes'),
        s('riso, 3 zucchine, 1 limone', 'rice, 3 courgettes, 1 lemon'),
      ],
      [
        s('Torta di mele di Toni', 'Toni’s apple cake'),
        s(
          '4 mele, 250 g farina, 3 uova, 150 g zucchero, 1 bicchiere di latte',
          '4 apples, 250 g flour, 3 eggs, 150 g sugar, 1 glass of milk',
        ),
        s(
          'Mescola tutto, le mele alla fine. 180° per 45 minuti.',
          'Mix everything, the apples last. 180° for 45 minutes.',
        ),
      ],
    ]),
    appointments: appointments(today, [
      [s('Judo', 'Judo'), 2, '16:30', ['bo'], 7, s('Palestra', 'Gym')],
      [s('Coro', 'Choir'), 1, '20:30', ['kai'], 7],
      [s('Controllo della caldaia', 'Boiler check'), 3, '09:00', []],
      [s('Cena da Pia', 'Dinner at Pia’s'), 5, '19:30', ['toni', 'ari']],
    ]),
    calendars: [
      { id: 'school', name: s('Scuola di Bo', 'Bo’s school'), personId: 'bo', mine: true },
      { id: 'noor', name: s('Appuntamenti', 'Appointments'), personId: 'noor', mine: false },
      { id: 'town', name: s('Raccolta rifiuti', 'Bin days'), personId: null, mine: true },
    ],
    events: events(today, [
      ['town', s('Vetro', 'Glass bins')],
      ['school', s('Dentista', 'Dentist'), '15:30', '16:00', s('Via Verdi 3', '3 Green Street')],
      ['noor', s('Visita', 'Appointment'), '11:00', '11:30'],
      ['school', s('Nuoto', 'Swimming'), '17:00', '18:00', s('Piscina comunale', 'Town pool'), 1],
      ['noor', s('Caffè con Pia', 'Coffee with Pia'), '10:00', '11:00', undefined, 3],
      ['town', s('Carta', 'Paper bins'), undefined, undefined, undefined, 5],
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
  const s = (it: string, en: string) => (lang === 'it' ? it : demoIn(lang, en))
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
  const s = (it: string, en: string) => (lang === 'it' ? it : demoIn(lang, en))
  const home: Household = {
    ...base(lang),
    id: 'centre',
    name: s('Casa in centro', 'Flat in town'),
    ownerId: 'kai',
    homes: { a: s('Centro', 'In town'), b: s('Fiume', 'By the river') },
    people: [
      { ...kai, stay: { from: addDays(mondayOf(today), -3), first: 'b', runs: [2, 12] } },
      { ...sam, stay: { home: 'a' } },
      { ...toni, stay: { home: 'b' } },
      { ...bo, stay: { from: mondayOf(today), first: 'a', runs: [7, 7] } },
    ],
    areas: [
      { id: 'kitchen', name: s('Cucina', 'Kitchen'), holderIds: ['sam', 'kai'], home: 'a' },
      { id: 'garden', name: s('Giardino', 'Garden'), holderIds: ['toni'], home: 'b' },
    ],
    chores: chores([
      { title: s('Passare l’aspirapolvere', 'Vacuum'), holderId: null, day: today, repeat: loosely },
      { title: s('Cucinare', 'Cook'), holderId: 'kai', day: today, areaId: 'kitchen' },
      {
        title: s('Raccogliere le foglie', 'Rake the leaves'),
        holderId: null,
        day: today,
        repeat: weekly,
        areaId: 'garden',
      },
      {
        title: s('Bo: borsa per l’altra casa', 'Bo: bag for the other home'),
        holderId: 'bo',
        day: addDays(mondayOf(today), 6),
        repeat: weekly,
        ride: { eventId: 'stay:bo', way: 'bag' },
        steps: steps(s('Peluche, Caricatore, Quaderni', 'Teddy, Charger, Exercise books')),
      },
    ]),
    shopping: [],
  }
  return settle(home, today)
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
