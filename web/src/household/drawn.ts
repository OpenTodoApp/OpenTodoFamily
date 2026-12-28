import { events, find, table } from './drawnEvents'
import { cooked } from './meals'

const food = table({
  'pet-food': 'crocchett cibo_(?:gatt|can|per) lettier pet_food (?:cat|dog)_(?:food|litter) kibble katzenfutter hundefutter tierfutter katzenstreu корм\\p{L}* наполнител', // prettier-ignore
  roll: 'carta_(?:igien|da_cucina) scottex toilet_(?:roll|paper) kitchen_(?:roll|paper) paper_towel tovagliol fazzolett napkin tissues toilettenpapier klopapier küchenrolle serviett taschent туалетн\\p{L}*_бумаг бумажн\\p{L}*_полотенц салфетк', // prettier-ignore
  bag: 'sacch busta buste bin_(?:bag|liner) freezer_bag müllbeutel müllsäcke пакет мешк',
  detergent: 'detersiv ammorbid candeggin lavatric spugn sgrassat detergent bleach fabric_softener washing_up washing_powder dishwasher sponge waschmittel spülmittel weichspüler schwämme schwamm putzmittel порошок стиральн\\p{L}* отбеливател губк моющ', // prettier-ignore
  toothpaste: 'dentifric spazzolin toothpaste toothbrush zahnpasta zahnbürst зубн\\p{L}*_паст зубн\\p{L}*_щётк',
  shampoo: 'shampoo bagnoschiuma docciaschiuma balsamo deodorant crema_(?:solar|man) conditioner shower_gel duschgel sonnencreme sonnenmilch шампун дезодорант крем_от_солнца', // prettier-ignore
  soap: 'sapon soap$ hand_soap seife мыло$',
  plaster: 'cerott plasters band.?aids pflaster пластыр',
  bulb: 'lampadin light_?bulb bulbs? glühbirn glühlamp лампочк',
  battery: 'pile$ batteri батарейк',
  icecream: 'gelat ghiacciol ice_?cream ice_loll eis$ eiscreme speiseeis мороженое$',
  juice: 'succ[oh] spremut (?:\\p{L}+_)?juice (?:\\p{L}*)saft сок$',
  beer: 'birr[ae] beers? lager bier$ biere$ пиво$',
  wine: 'vino vini prosecco spumante (?:red_|white_)?wine wein$ rotwein weißwein sekt вино$',
  water: 'acqua water$ wasser mineralwasser sprudel вода$',
  coffee: 'caff[eè] coffee espresso kaffee кофе$',
  tea: 't[eèé]$ tisan camomilla tea$ teabag tee$ kräutertee чай$',
  milk: 'latte(?!_di_cocco) panna milk cream$ (?:oat|soya?|almond)_(?:milk|drink) milch hafermilch sahne kefir молок кефир',
  yoghurt: 'yogh?urt joghurt quark skyr budino pudding йогурт',
  cheese:
    'formagg parmigian mozzarell ricott pecorin grana$ stracchin feta cheese cheddar parmesan halloumi käse frischkäse сыр$ творог',
  butter: 'burro margarin (?<!peanut_)butter$ margarine масло_сливочн сливочн\\p{L}*_масл',
  eggs: 'uov[ao] eggs? ei$ eier яйц яйцо',
  chicken: 'poll[oi] tacchin chicken turkey hähnchen huhn pute putenbrust куриц курица',
  fish: 'pesc[ei](?!hi?$|a$) salmon[ei]? merluzz bastoncini gamber fish salmon cod$ prawns fisch lachs garnelen рыб лосось тунец',
  sausage: 'salsicc wurstel würstel salam[ei] sausage hot_dogs? wurst würst bratwurst колбас сосиск',
  meat: 'carn[ei] macinat manz bistecc prosciutt pancett bresaol speck$ hamburger mince beef steak ham$ bacon lamb pork fleisch hackfleisch rindfleisch schinken мясо фарш ветчин', // prettier-ignore
  tin: 'cec[ei]$ fagiol lenticch tonno pelat passata mais$ polpa_di (?:tinned|canned) chickpeas beans lentils tuna sweetcorn chopped_tomatoes kichererbsen bohnen linsen thunfisch dosentomaten нут фасол чечевиц тун[её]ц', // prettier-ignore
  peas: 'pisell fagiolini peas green_beans erbsen',
  pasta: 'pasta$ spaghett penne$ fusilli maccheron lasagn noodles nudeln макарон спагетт лазань',
  rice: 'riso$ basmati cous_?cous quinoa farro rice$ couscous reis$ рис$',
  flour: 'farin zucchero lievit cereal[ie] avena muesli sale$ flour sugar yeast oats cereal salt$ mehl zucker hefe haferflocken müsli salz мука сахар соль', // prettier-ignore
  oil: 'olio aceto oil$ olive_oil vinegar öl$ olivenöl essig soy_sauce sojasauce salsa_di_soia масло_растительн уксус',
  jar: 'marmellat miele maion ketchup nutella senape pesto$ sugo jam$ honey mayo mustard peanut_butter tahini hummus honig marmelade konfitüre senf erdnussbutter', // prettier-ignore
  chocolate: 'cioccolat chocolate schokolade kakao cacao cocoa',
  biscuits:
    'biscott merendin cracker grissin fett[ea]_biscott biscuit cookies crackers rice_cakes keks plätzchen zwieback',
  bread:
    'pane$ panin pancarr[eé] focacc piadin cornett bread rolls$ buns toast wraps tortillas brot brötchen toastbrot хлеб$ батон булочк лаваш',
  carrot: 'carot carrot karott möhre морков',
  tomato: 'pomodor tomato tomate cherry_tomato помидор',
  salad: 'insalat lattug spinac cavol broccol rucola zucchin cetriol verdur basilic prezzemol salad lettuce spinach cabbage broccoli courgett zucchini cucumber vegetables herbs basil parsley salat gurke spinat kohl brokkoli gemüse kräuter basilikum petersilie салат огурц кабачк баклажан капуст брокколи зелень', // prettier-ignore
  potato: 'patat potato kartoffel süßkartoffel sweet_potato картоф',
  onion: 'cipoll scalogn onion shallot zwiebel schalott лук$',
  garlic: 'agli[oe]? zenzero garlic ginger knoblauch ingwer чеснок имбирь',
  lemon: 'limon[ei]? lime$ lemon zitrone limette лимон',
  orange: 'aranc[ei] mandarin[io]? clementin orange satsuma mandarine апельсин мандарин',
  berries: 'fragol lampon mirtill ciliegi strawberr raspberr blueberr berries cherries erdbeer himbeer heidelbeer blaubeer kirschen клубник малин черник вишн', // prettier-ignore
  grapes: 'uva$ grape trauben weintrauben виноград',
  pepper: 'peperon[ie] melanzan peppers aubergine paprika перец',
  mushroom: 'fung[oh] mushroom pilze champignon гриб',
  banana: 'banan банан',
  apple: 'mel[ae]$ per[ae]$ frutta apple pears? fruit apfel äpfel birne obst яблок груш',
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
  ...events.map((n) => `event-${n}`),
  'room-house',
  ...room.map(([n]) => n).filter((n) => n.startsWith('room-')),
]
