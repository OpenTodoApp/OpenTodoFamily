import type { Household } from './types'

/** Common things to buy, in Italian and English, as `itemKey` writes them. */
const known: Record<string, string> = Object.fromEntries(
  Object.entries({
    produce: `frutta verdura mele mela banane arance limoni limone pomodori insalata carote cipolle cipolla aglio patate
      zucchine melanzane peperoni funghi spinaci basilico prezzemolo avocado fragole uva pere zenzero
      fruit vegetables apples bananas oranges lemons tomatoes salad carrots onions garlic potatoes courgettes
      peppers mushrooms spinach basil strawberries grapes pears ginger`,
    bakery: `pane panini focaccia cornetti pancarre grissini bread rolls croissants bagels`,
    dairy: `latte burro yogurt panna mozzarella parmigiano formaggio ricotta uova milk butter cream cheese eggs`,
    meat: `pollo carne macinato prosciutto salmone pesce tonno_fresco salsicce tofu chicken meat mince ham salmon fish sausages`,
    pantry: `pasta riso farina zucchero sale pepe olio aceto passata pelati ceci fagioli lenticchie tonno cereali biscotti
      marmellata miele caffe te cioccolato rice flour sugar salt pepper oil vinegar chickpeas beans lentils tuna
      cereal biscuits jam honey coffee tea chocolate`,
    frozen: `gelato piselli surgelati ghiaccio peas ice`,
    drinks: `acqua vino birra succo water wine beer juice`,
    household: `detersivo spugne candeggina lampadine pile tovaglioli detergent sponges bleach batteries napkins`,
    personal: `sapone shampoo dentifricio spazzolino deodorante cerotti assorbenti pannolini soap toothpaste toothbrush
      deodorant plasters pads tampons nappies`,
  }).flatMap(([aisle, words]) => words.split(/\s+/).map((w) => [w.replace('_', ' '), aisle])),
)

/** Phrases whose words would lead to the wrong aisle. */
const phrases: Record<string, string> = {
  'sale e pepe': 'pantry',
  'carta igienica': 'household',
  'carta da cucina': 'household',
  'sacchi spazzatura': 'household',
  'toilet paper': 'household',
  'kitchen roll': 'household',
  'bin bags': 'household',
  'ice cream': 'frozen',
  'latte di cocco': 'pantry',
  'coconut milk': 'pantry',
  'olive oil': 'pantry',
}

/** Where an item is in the store: where a person put it last time, or else a guess. Empty is in no aisle. */
export function aisleOf(h: Household, key: string): string {
  const there = (id: string) => (h.aisles.some((a) => a.id === id) ? id : '')
  if (Object.hasOwn(h.aisleMemory, key)) return there(h.aisleMemory[key])
  const guess = phrases[key] ?? known[key] ?? known[key.split(' ')[0]]
  return h.aisles.find((a) => a.key && a.key === guess)?.id ?? ''
}
