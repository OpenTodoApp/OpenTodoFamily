import { cooked } from './meals'

/**
 * Which drawing of `assets/drawings.svg` a thing to buy, a dish or an appointment gets, from the words people use for it
 * in each language: the beginnings of words, the more particular first. A `$` ends a short word that others begin with.
 */
const table = <T extends string>(rows: Record<T, string>): [T, RegExp][] =>
  (Object.entries(rows) as [T, string][]).map(([name, words]) => [
    name,
    new RegExp(`(?<!\\p{L})(?:${words.trim().split(/\s+/).join('|').replaceAll('_', ' ').replaceAll('$', '(?!\\p{L})')})`, 'iu'), // prettier-ignore
  ])

const food = table({
  'pet-food': 'crocchett cibo_(?:gatt|can|per) lettier pet_food (?:cat|dog)_(?:food|litter) kibble katzenfutter hundefutter tierfutter katzenstreu', // prettier-ignore
  roll: 'carta_(?:igien|da_cucina) scottex toilet_(?:roll|paper) kitchen_(?:roll|paper) paper_towel tovagliol fazzolett napkin tissues toilettenpapier klopapier küchenrolle serviett taschent', // prettier-ignore
  bag: 'sacch busta buste bin_(?:bag|liner) freezer_bag müllbeutel müllsäcke',
  detergent: 'detersiv ammorbid candeggin lavatric spugn sgrassat detergent bleach fabric_softener washing_up washing_powder dishwasher sponge waschmittel spülmittel weichspüler schwämme schwamm putzmittel', // prettier-ignore
  toothpaste: 'dentifric spazzolin toothpaste toothbrush zahnpasta zahnbürst',
  shampoo: 'shampoo bagnoschiuma docciaschiuma balsamo deodorant crema_(?:solar|man) conditioner shower_gel duschgel sonnencreme sonnenmilch', // prettier-ignore
  soap: 'sapon soap$ hand_soap seife',
  plaster: 'cerott plasters band.?aids pflaster',
  bulb: 'lampadin light_?bulb bulbs? glühbirn glühlamp',
  battery: 'pile$ batteri',
  icecream: 'gelat ghiacciol ice_?cream ice_loll eis$ eiscreme speiseeis',
  juice: 'succ[oh] spremut (?:\\p{L}+_)?juice (?:\\p{L}*)saft',
  beer: 'birr[ae] beers? lager bier$ biere$',
  wine: 'vino vini prosecco spumante (?:red_|white_)?wine wein$ rotwein weißwein sekt',
  water: 'acqua water$ wasser mineralwasser sprudel',
  coffee: 'caff[eè] coffee espresso kaffee',
  tea: 't[eèé]$ tisan camomilla tea$ teabag tee$ kräutertee',
  milk: 'latte(?!_di_cocco) panna milk cream$ (?:oat|soya?|almond)_(?:milk|drink) milch hafermilch sahne kefir',
  yoghurt: 'yogh?urt joghurt quark skyr budino pudding',
  cheese:
    'formagg parmigian mozzarell ricott pecorin grana$ stracchin feta cheese cheddar parmesan halloumi käse frischkäse',
  butter: 'burro margarin (?<!peanut_)butter$ margarine',
  eggs: 'uov[ao] eggs? ei$ eier',
  chicken: 'poll[oi] tacchin chicken turkey hähnchen huhn pute putenbrust',
  fish: 'pesc[ei](?!hi?$|a$) salmon[ei]? merluzz bastoncini gamber fish salmon cod$ prawns fisch lachs garnelen',
  sausage: 'salsicc wurstel würstel salam[ei] sausage hot_dogs? wurst würst bratwurst',
  meat: 'carn[ei] macinat manz bistecc prosciutt pancett bresaol speck$ hamburger mince beef steak ham$ bacon lamb pork fleisch hackfleisch rindfleisch schinken', // prettier-ignore
  tin: 'cec[ei]$ fagiol lenticch tonno pelat passata mais$ polpa_di (?:tinned|canned) chickpeas beans lentils tuna sweetcorn chopped_tomatoes kichererbsen bohnen linsen thunfisch dosentomaten', // prettier-ignore
  peas: 'pisell fagiolini peas green_beans erbsen',
  pasta: 'pasta$ spaghett penne$ fusilli maccheron lasagn noodles nudeln',
  rice: 'riso$ basmati cous_?cous quinoa farro rice$ couscous reis$',
  flour: 'farin zucchero lievit cereal[ie] avena muesli sale$ flour sugar yeast oats cereal salt$ mehl zucker hefe haferflocken müsli salz', // prettier-ignore
  oil: 'olio aceto oil$ olive_oil vinegar öl$ olivenöl essig soy_sauce sojasauce salsa_di_soia',
  jar: 'marmellat miele maion ketchup nutella senape pesto$ sugo jam$ honey mayo mustard peanut_butter tahini hummus honig marmelade konfitüre senf erdnussbutter', // prettier-ignore
  chocolate: 'cioccolat chocolate schokolade kakao cacao cocoa',
  biscuits:
    'biscott merendin cracker grissin fett[ea]_biscott biscuit cookies crackers rice_cakes keks plätzchen zwieback',
  bread:
    'pane$ panin pancarr[eé] focacc piadin cornett bread rolls$ buns toast wraps tortillas brot brötchen toastbrot',
  carrot: 'carot carrot karott möhre',
  tomato: 'pomodor tomato tomate cherry_tomato',
  salad: 'insalat lattug spinac cavol broccol rucola zucchin cetriol verdur basilic prezzemol salad lettuce spinach cabbage broccoli courgett zucchini cucumber vegetables herbs basil parsley salat gurke spinat kohl brokkoli gemüse kräuter basilikum petersilie', // prettier-ignore
  potato: 'patat potato kartoffel süßkartoffel sweet_potato',
  onion: 'cipoll scalogn onion shallot zwiebel schalott',
  garlic: 'agli[oe]? zenzero garlic ginger knoblauch ingwer',
  lemon: 'limon[ei]? lime$ lemon zitrone limette',
  orange: 'aranc[ei] mandarin[io]? clementin orange satsuma mandarine',
  berries: 'fragol lampon mirtill ciliegi strawberr raspberr blueberr berries cherries erdbeer himbeer heidelbeer blaubeer kirschen', // prettier-ignore
  grapes: 'uva$ grape trauben weintrauben',
  pepper: 'peperon[ie] melanzan peppers aubergine paprika',
  mushroom: 'fung[oh] mushroom pilze champignon',
  banana: 'banan',
  apple: 'mel[ae]$ per[ae]$ frutta apple pears? fruit apfel äpfel birne obst',
})

const dish = table({
  leftovers: 'avanzi leftovers reste$',
  pizza: 'pizz focaccia flammkuchen',
  salad: 'insalat (?:\\p{L}+_)*salad$ salat(?!a) \\p{L}+salat(?!a) caprese bowl$',
  soup: 'zupp minestr vellutat brodo crema_di passat ramen (?:\\p{L}+_)*soup suppe \\p{L}*suppe eintopf broth stew',
  cake: 'tort[ae](?!_salat) crostat dolce$ ciambell tiramis (?:\\p{L}+_)*cake$ (?:apple|cherry)_pie dessert kuchen \\p{L}*kuchen(?<!pfannkuchen) torte$',
  oven: 'lasagn (?:\\p{L}+_)+al_forno$ parmigian cannellon gratin timball sformat torta_salata quiche casserole (?:\\p{L}+_)*(?:bake|pie)$ moussaka shepherd \\p{L}*auflauf', // prettier-ignore
  sandwich: 'panin hamburger toast$ piadin tramezzin burger sandwich wraps tacos? hot_dog burrito döner',
  bowl: 'risott riso$ curry cous_?cous poke dal$ (?:fried_)?rice chilli stir couscous reis$ reis chili paella polpett meatballs frikadellen polenta', // prettier-ignore
  fish: 'pesc[ei]$ salmon tonno merluzz orat branzin bastoncini sushi fish cod$ tuna fisch lachs',
  roast: 'poll[oi] arrost cotolett spezzatin salsicc bistecc tacchin scaloppin brasat grigliat chicken roast sausage steak hähnchen \\p{L}*braten schnitzel gulasch wurst bratwurst', // prettier-ignore
  pan: 'frittat uov[ao] omelett pancake crepe crêpe scrambled fried_eggs? eggs? shakshuka pfannkuchen rührei eier$ spiegelei bratkartoffeln', // prettier-ignore
  pasta: 'pasta(?!sciutta_e) spaghett penn[ae] fusill tagliatell gnocch raviol tortellin carbonar bolognese pesto (?:\\p{L}+_)*pasta$ noodles mac_and maultaschen spätzle \\p{L}*nudeln', // prettier-ignore
})

const event = table({
  tooth: 'dentist ortodon orthodon igiene_dental zahn kieferortho',
  swim: 'nuoto piscina swim pool$ schwimm freibad hallenbad',
  cake: 'complean fest[ae] matrimon birthday party wedding anniversar geburtstag feier hochzeit \\p{L}+feier jubiläum',
  ball: 'calcio partita allenament basket pallavol tennis football match training practice rugby fußball fussball \\p{L}*training handball tischtennis', // prettier-ignore
  music: 'music concert pianoforte chitarr coro$ danza ballo balletto piano$ guitar choir danc ballet konzert klavier gitarre chor$ tanz ballett musik', // prettier-ignore
  screen: 'recit cinema school_play teatr film$ spettacol movie theatre kino theater vorstellung',
  scissors: 'parrucchier barbier taglio_capelli haircut hairdresser barber friseur haare',
  trip: 'vol[oi]$ tren[oi]$ viaggi gita gite vacanz partenz flight train$ trip holiday airport flug zug$ ausflug reise urlaub', // prettier-ignore
  doctor: 'dottor medic[oai] pediatr oculist visit[ae]? vaccin controllo veterinari ospedal fisioterap doctor gp$ vet$ vaccin check.?up hospital physio optician jab$ arzt \\p{L}*arzt \\p{L}*ärztin impf krankenhaus', // prettier-ignore
  meeting: 'riunion colloqui incontr assemblea condomini meeting parents interview elternabend besprechung treffen gespräch \\p{L}*gespräch versammlung', // prettier-ignore
})

const find = <T extends string>(rows: [T, RegExp][], text: string) => rows.find(([, words]) => words.test(text))?.[0]

/** None for what nobody drew: it shows its first letter. */
export const foodOf = (name: string) => find(food, name)
export const dishOf = (name: string) => find(dish, name)
/** The dish, or else what is in it; a pot for the others, a set table for eating out. */
export function dishDrawing(name: string): string {
  const known = dishOf(name)
  if (known) return `dish-${known}`
  if (!cooked(name)) return 'chore-utensils'
  const thing = foodOf(name)
  return thing ? `food-${thing}` : 'chore-chef-hat'
}
export const eventOf = (title: string) => find(event, title) ?? 'day'

/** An area is only a name in OpenTodo: its drawing comes from the words people use, some of them those of a chore. */
const room = table({
  'chore-washing-machine': 'lavander bucat stireri laundry utility waschküche wäsche hauswirtschaft',
  'chore-chef-hat': 'cucin kitchen küche',
  'chore-utensils': 'sala_da_pranzo dining esszimmer',
  'chore-bath': 'bagn wc$ doccia (?:\\p{L}+)?bath toilet shower bad$ badezimmer gäste-?wc',
  'chore-toy-brick': 'camerett gioch\\p{L}* child kids nursery play kinderzimmer spielzimmer',
  'chore-bed-double': 'camer bedroom guest_room schlafzimmer gästezimmer',
  'room-sofa': 'soggiorn salott salon living lounge wohnzimmer',
  'room-door': 'ingress corridoi scal[ae] hall entrance stairs flur diele eingang treppe',
  'room-desk': 'studio ufficio office study büro arbeitszimmer',
  'chore-paw-print': 'animal gatt[oi]? can[ei] pets? cats? dogs? tiere? haustier katze hund',
  'chore-sprout': 'piant giardin orto balcon terrazz plant garden yard balcony pflanzen garten balkon terrasse',
  'chore-car': 'garage auto cantina car$ keller',
})
export const roomOf = (name: string): string => find(room, name) ?? 'room-house'

/** The names of all of them, for the test that they are drawn. */
export const drawn = [
  ...food.map(([n]) => `food-${n}`),
  ...dish.map(([n]) => `dish-${n}`),
  ...event.map(([n]) => `event-${n}`),
  'event-day',
  'room-house',
  ...room.map(([n]) => n).filter((n) => n.startsWith('room-')),
]
