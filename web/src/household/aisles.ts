import type { Household } from './types'

export const OTHER = 'other'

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
    home: `detersivo sapone shampoo dentifricio spugne candeggina lampadine pile detergent soap toothpaste sponges bleach batteries`,
  }).flatMap(([aisle, words]) => words.split(/\s+/).map((w) => [w.replace('_', ' '), aisle])),
)

/** Phrases whose words would lead to the wrong aisle. */
const phrases: Record<string, string> = {
  'sale e pepe': 'pantry',
  'carta igienica': 'home',
  'carta da cucina': 'home',
  'sacchi spazzatura': 'home',
  'toilet paper': 'home',
  'kitchen roll': 'home',
  'bin bags': 'home',
  'ice cream': 'frozen',
  'latte di cocco': 'pantry',
  'coconut milk': 'pantry',
  'olive oil': 'pantry',
}

export function aisleOf(h: Household, key: string): string {
  const guess = h.aisleMemory[key] ?? phrases[key] ?? known[key] ?? known[key.split(' ')[0]]
  return guess && h.aisles.some((a) => a.id === guess) ? guess : OTHER
}
