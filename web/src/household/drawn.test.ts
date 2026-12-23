import { expect, it } from 'vitest'
import { dishOf, foodOf, roomOf } from './drawn'
import { eventOf } from './drawnEvents'

it.each([
  ['mele', 'apple'], ['Pere', 'apple'], ['mela', 'apple'], ['melanzane', 'pepper'], ['pesce', 'fish'], ['pesche', undefined],
  ['latte', 'milk'], ['latte di cocco', undefined], ['carta igienica', 'roll'], ['Pane integrale', 'bread'],
  ['pasta', 'pasta'], ['passata', 'tin'], ['sale', 'flour'], ['salame', 'sausage'], ['tè verde', 'tea'], ['tempeh', undefined],
  ['olio d’oliva', 'oil'], ['aglio', 'garlic'], ['spugne', 'detergent'], ['pile', 'battery'], ['gelato', 'icecream'],
  ['Toilet paper', 'roll'], ['Ice cream', 'icecream'], ['ice', undefined], ['cream', 'milk'], ['Olive oil', 'oil'],
  ['peas', 'peas'], ['pears', 'apple'], ['peanut butter', 'jar'], ['Butter', 'butter'], ['water', 'water'], ['hammer', undefined],
  ['Eier', 'eggs'], ['Eis', 'icecream'], ['Reis', 'rice'], ['Apfelsaft', 'juice'], ['Brötchen', 'bread'], ['Öl', 'oil'],
  ['Müllbeutel', 'bag'], ['Klebeband', undefined],
] as const)('to buy: %s', (name, drawing) => expect(foodOf(name)).toBe(drawing)) // prettier-ignore

it.each([
  ['Lasagne', 'oven'], ['Pasta al forno', 'oven'], ['Torta di mele', 'cake'], ['Torta salata', 'oven'], ['Apfelkuchen', 'cake'], ['Pfannkuchen', 'pan'], ['Pancakes', 'pan'], ['Pasta al pesto', 'pasta'], ['Vegetable soup', 'soup'], ['Tomatensuppe', 'soup'], ['Pizza', 'pizza'],
  ['Frittata di zucchine', 'pan'], ['Curry di ceci', 'bowl'], ['Leftovers', 'leftovers'], ['Risotto', 'bowl'],
  ['Roast chicken', 'roast'], ['Tagliatelle al ragù', 'pasta'], ['Ratatouille', undefined], ['Greek salad', 'salad'],
] as const)('to eat: %s', (name, drawing) => expect(dishOf(name)).toBe(drawing)) // prettier-ignore

it.each([
  ['Dentista', 'tooth'], ['Zahnarzt', 'tooth'], ['Kinderarzt', 'doctor'], ['Compleanno di nonna', 'cake'], ['Yoga', 'day'],
  ['Parents’ evening', 'meeting'], ['Piano lesson', 'music'], ['Trainer meeting', 'meeting'],
] as const)('to go to: %s', (name, drawing) => expect(eventOf(name)).toBe(drawing)) // prettier-ignore

it.each([
  ['Cucina', 'chore-chef-hat'], ['Kitchen', 'chore-chef-hat'], ['Waschküche', 'chore-washing-machine'], ['Bad', 'chore-bath'],
  ['Cameretta', 'chore-toy-brick'], ['Bathroom', 'chore-bath'], ['Soffitta', 'room-house'], ['Wohnzimmer', 'room-sofa'],
] as const)('to look after: %s', (name, drawing) => expect(roomOf(name)).toBe(drawing)) // prettier-ignore
