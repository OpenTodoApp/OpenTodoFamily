import type { ToMealie } from '../app/context'
import { addDays, dayOf } from '../household/days'
import type { Household, Meal, Recipe } from '../household/types'
import type { Lang } from '../i18n'
import { Refused, type Call } from '../live/api'

/** A Mealie for the demo: it stands in for the server, which would ask a real one, and changes the home in this browser. */

const addressKey = 'family-demo-mealie'
export const filled = { address: 'https://mealie.example.com', key: 'demo' }

const read = () => {
  try {
    return localStorage.getItem(addressKey) ?? filled.address
  } catch {
    return filled.address
  }
}
const keep = (address: string) => {
  try {
    localStorage.setItem(addressKey, address)
  } catch {
    /* kept in memory only */
  }
}

/** What there is in the demo's Mealie, in the visitor's language. */
const content = (lang: Lang) => {
  const s = (it: string, en: string, de: string) => (lang === 'it' ? it : lang === 'de' ? de : en)
  return {
    lists: [
      { id: 'week', name: s('Spesa della settimana', 'Weekly shop', 'Wocheneinkauf') },
      { id: 'market', name: s('Mercato', 'Market', 'Markt') },
    ],
    recipes: [
      {
        name: s('Risotto ai funghi', 'Mushroom risotto', 'Pilzrisotto'),
        ingredients: s(
          'riso carnaroli, funghi, cipolla, brodo vegetale, parmigiano, burro',
          'arborio rice, mushrooms, onion, vegetable stock, parmesan, butter',
          'Risottoreis, Pilze, Zwiebel, Gemüsebrühe, Parmesan, Butter',
        ),
        text: s(
          '1. Rosolare la cipolla nel burro.\n2. Tostare il riso, poi aggiungere il brodo poco alla volta.\n3. Unire i funghi e mantecare con il parmigiano.',
          '1. Soften the onion in butter.\n2. Toast the rice, then add the stock a little at a time.\n3. Stir in the mushrooms and finish with parmesan.',
          '1. Die Zwiebel in Butter andünsten.\n2. Den Reis anrösten, dann nach und nach Brühe zugeben.\n3. Pilze unterheben und mit Parmesan vollenden.',
        ),
      },
      {
        name: s('Curry di lenticchie', 'Lentil curry', 'Linsencurry'),
        ingredients: s(
          'lenticchie rosse, latte di cocco, pomodori pelati, cipolla, zenzero, curry',
          'red lentils, coconut milk, tinned tomatoes, onion, ginger, curry powder',
          'rote Linsen, Kokosmilch, Dosentomaten, Zwiebel, Ingwer, Currypulver',
        ),
        text: s(
          '1. Soffriggere cipolla e zenzero con il curry.\n2. Aggiungere lenticchie, pomodori e latte di cocco.\n3. Cuocere 20 minuti.',
          '1. Fry the onion and ginger with the curry powder.\n2. Add the lentils, tomatoes and coconut milk.\n3. Simmer for 20 minutes.',
          '1. Zwiebel und Ingwer mit dem Curry anbraten.\n2. Linsen, Tomaten und Kokosmilch zugeben.\n3. 20 Minuten köcheln.',
        ),
      },
      {
        name: s('Tacos di pesce', 'Fish tacos', 'Fisch-Tacos'),
        ingredients: s(
          'tortillas, merluzzo, cavolo cappuccio, lime, yogurt, coriandolo',
          'tortillas, cod, cabbage, lime, yoghurt, coriander',
          'Tortillas, Kabeljau, Weißkohl, Limette, Joghurt, Koriander',
        ),
        text: s(
          '1. Cuocere il pesce in padella.\n2. Tagliare il cavolo sottile e condire con lime.\n3. Servire nelle tortillas con yogurt e coriandolo.',
          '1. Pan-fry the fish.\n2. Shred the cabbage and dress it with lime.\n3. Serve in the tortillas with yoghurt and coriander.',
          '1. Den Fisch in der Pfanne braten.\n2. Den Kohl fein schneiden und mit Limette anmachen.\n3. In den Tortillas mit Joghurt und Koriander servieren.',
        ),
      },
    ],
    /** Days from today that the plan has a dinner on, and which dish. */
    plan: [
      [1, 1],
      [2, 0],
      [4, 2],
    ] as const,
  }
}

/** The dinners of the plan take their slot; turned off, or without Mealie, they stay as ordinary meals. */
function follow(h: Household, lang: Lang, on: boolean): Meal[] {
  const plain = h.meals.map(({ mealie: _, ...m }) => m)
  if (!on) return plain
  const { plan, recipes } = content(lang)
  const today = dayOf(new Date())
  const dinner = h.mealtimes.find((m) => m.id === 'dinner')?.id ?? h.mealtimes.at(-1)?.id ?? ''
  const planned = plan.map(([days, dish]) => ({
    day: addDays(today, days),
    mealtimeId: dinner,
    dish: recipes[dish].name,
    cookId: null,
    mealie: true,
  }))
  return [...plain.filter((m) => !planned.some((p) => p.day === m.day && p.mealtimeId === m.mealtimeId)), ...planned]
}

interface Body {
  address?: string
  key?: string
  on?: boolean
  id?: string
}

/** The calls of the home's Mealie settings, answered here. */
export function demoCall(get: () => Household, put: (h: Household) => void, lang: Lang): Call {
  const { lists, recipes } = content(lang)
  const undo = new Map<string, () => void>()
  const state = () => {
    const m = get().mealie
    if (!m) return { connected: false }
    return {
      connected: true,
      address: read(),
      version: 'v3.9.2',
      plan: m.plan,
      listId: lists.find((l) => l.name === m.list)?.id,
      lists,
    }
  }
  const answer = async (method: string, path: string, body: Body = {}): Promise<unknown> => {
    const h = get()
    if (method === 'GET') return state()
    if (path === '/mealie' && method === 'PUT') {
      if (!/^https?:\/\/[^/\s]+/.test(body.address ?? '')) throw new Refused('mealie_address')
      keep(body.address!)
      put({ ...h, mealie: { plan: false } })
    } else if (path === '/mealie' && method === 'DELETE') {
      put({ ...h, mealie: undefined, meals: follow(h, lang, false) })
    } else if (path === '/mealie/plan') {
      put({ ...h, mealie: { ...h.mealie!, plan: !!body.on }, meals: follow(h, lang, !!body.on) })
    } else if (path === '/mealie/list') {
      put({ ...h, mealie: { ...h.mealie!, list: lists.find((l) => l.id === body.id)?.name } })
    } else if (path === '/mealie/import') {
      const known = (name: string) => h.recipes.some((r) => r.name.toLowerCase() === name.toLowerCase())
      const added: Recipe[] = recipes
        .filter((r) => !known(r.name))
        .map((r) => ({ id: `mealie-${r.name}`, name: r.name, ingredients: r.ingredients.split(', '), text: r.text }))
      put({ ...h, recipes: [...h.recipes, ...added] })
      undo.set(body.id!, () => {
        const now = get()
        put({ ...now, recipes: now.recipes.filter((r) => !added.some((a) => a.id === r.id)) })
      })
      return {
        added: added.length,
        skipped: recipes.filter((r) => known(r.name)).map((r) => ({ name: r.name, why: 'known' })),
        stopped: false,
      }
    } else if (path === '/undo') {
      undo.get(body.id!)?.()
      return {}
    }
    return state()
  }
  return <T>(method: string, path: string, body?: unknown) => answer(method, path, body as Body) as Promise<T>
}

const onList = new Set<string>()

/** Puts lines on the demo's Mealie list, leaving out those on it. */
export const toMealie: ToMealie = async (lines) => {
  const added = lines.filter((l) => !onList.has(l.toLowerCase()))
  for (const l of added) onList.add(l.toLowerCase())
  return {
    added: added.length,
    there: lines.length - added.length,
    undo: () => added.forEach((l) => onList.delete(l.toLowerCase())),
  }
}
