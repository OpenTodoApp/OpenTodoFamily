import type { Lang } from '../i18n'
import { itemKey, parseThing } from './shopping'
import type { Household } from './types'

/** What people buy most, as they write it: offered while someone types. */
const common: Record<Lang, string> = {
  it: `latte, uova, pane, burro, yogurt, mozzarella, parmigiano, formaggio, ricotta, panna, mele, banane, arance, limoni,
    pere, uva, fragole, pomodori, insalata, carote, cipolle, aglio, patate, zucchine, melanzane, peperoni, funghi,
    spinaci, basilico, prezzemolo, zenzero, pasta, riso, farina, zucchero, sale, pepe, olio, aceto, passata, ceci,
    fagioli, lenticchie, tonno, cereali, biscotti, marmellata, miele, caffè, tè, cioccolato, pollo, macinato, prosciutto,
    salmone, pesce, salsicce, tofu, gelato, piselli, acqua, vino, birra, succo, detersivo, spugne, candeggina,
    lampadine, pile, tovaglioli, carta igienica, carta da cucina, sacchi spazzatura, sapone, shampoo, dentifricio,
    spazzolino, deodorante, cerotti, assorbenti, pannolini, crocchette`,
  en: `milk, eggs, bread, butter, yogurt, cheese, cream, apples, bananas, oranges, lemons, pears, grapes, strawberries,
    tomatoes, salad, carrots, onions, garlic, potatoes, courgettes, peppers, mushrooms, spinach, basil, ginger, pasta,
    rice, flour, sugar, salt, pepper, olive oil, vinegar, chickpeas, beans, lentils, tuna, cereal, biscuits, jam, honey,
    coffee, tea, chocolate, chicken, mince, ham, salmon, fish, sausages, tofu, ice cream, peas, water, wine, beer, juice,
    detergent, sponges, bleach, light bulbs, batteries, napkins, toilet paper, kitchen roll, bin bags, soap, shampoo,
    toothpaste, toothbrush, deodorant, plasters, pads, nappies, cat food, dog food`,
  de: `Milch, Eier, Brot, Brötchen, Butter, Joghurt, Käse, Quark, Sahne, Äpfel, Bananen, Orangen, Zitronen, Birnen,
    Trauben, Erdbeeren, Tomaten, Salat, Gurke, Karotten, Zwiebeln, Knoblauch, Kartoffeln, Zucchini, Paprika, Pilze,
    Spinat, Basilikum, Ingwer, Nudeln, Reis, Mehl, Zucker, Salz, Pfeffer, Öl, Essig, Kichererbsen, Bohnen, Linsen,
    Thunfisch, Müsli, Kekse, Marmelade, Honig, Kaffee, Tee, Schokolade, Hähnchen, Hackfleisch, Schinken, Lachs, Fisch,
    Wurst, Tofu, Eis, Erbsen, Wasser, Wein, Bier, Saft, Waschmittel, Spülmittel, Schwämme, Glühbirnen, Batterien,
    Servietten, Toilettenpapier, Küchenrolle, Müllbeutel, Seife, Shampoo, Zahnpasta, Zahnbürste, Deo, Pflaster, Windeln,
    Katzenfutter, Hundefutter`,
}

/** What comes before the thing that is being written: "milk, 2 bre" is about bread. */
const before = /^(?:.*(?:[,;]|\s(?:e|ed|and|und)\s)\s*)?/is
const many = 4

/**
 * What the last thing of a line may become, with the whole line it makes: what this home bought or cooks with first,
 * then what everyone buys. What is on the list already is not offered.
 */
export function toBuy(h: Household, lang: Lang, line: string): { name: string; line: string }[] {
  const start = before.exec(line)![0]
  const { quantity, name } = parseThing(line.slice(start.length).trimStart())
  const typed = itemKey(name)
  if (typed.length < 2) return []
  const there = new Set(h.shopping.filter((i) => i.tickedAt === undefined).map((i) => itemKey(i.name)))
  const own = [...h.shopping, ...h.recipes.flatMap((r) => r.ingredients.map(parseThing))].map((i) => i.name)
  const found = new Map<string, string>()
  for (const thing of [...own, ...common[lang].split(',').map((w) => w.trim().replace(/\s+/g, ' '))]) {
    const key = itemKey(thing)
    if (key.startsWith(typed) && key !== typed && !there.has(key) && !found.has(key)) found.set(key, thing)
  }
  return [...found.values()]
    .slice(0, many)
    .map((thing) => ({ name: thing, line: `${start}${quantity ? `${quantity} ` : ''}${thing}` }))
}
