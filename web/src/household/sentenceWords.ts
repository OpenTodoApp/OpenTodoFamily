/** The words that `sentence.ts` looks for, as parts of regular expressions without groups of their own. */
export interface Words {
  /** From Monday. */
  weekdays: string[]
  /** From January. */
  months: string[]
  numbers: string[]
  /** Days counted from today, the longer phrases first, and what they also say about the hour. */
  near: [phrase: string, days: number, hour?: string][]
  /** What may stand before a day, and goes with it. */
  on: string
  /** Before a number of days or weeks from now. */
  within: string
  day: string
  week: string
  month: string
  every: string
  /** Every day, week and month in one word. */
  daily: string
  weekly: string
  fortnightly: string
  monthly: string
  /** Weekdays in the plural stand for every week: "Mondays". */
  plural?: string
  evening: string
  morning: string
  /** Before an hour, and after one. */
  at: string
  hour: string
  noon: string
  /** "alle 8 e mezza", "half past 8", "halb 9". */
  halfAfter?: string
  halfPast?: string
  halfTo?: string
  /** Between two names. */
  and: string
  /** Before the name of whose something is. */
  of: string
  /** Before the place someone is taken to. */
  to: string
  /** Someone says that they do it themselves. */
  I: { takes: string; fetches: string; cooks: string; does: string }
  /** `N` stands for a name, and `M` for whoever is taken. */
  takes: string[]
  fetches: string[]
  /** What is left at the end of the sentence of a verb in two parts. */
  tail?: string
  cooks: string[]
  does: string[]
  buy: string
  meals: { breakfast: string; lunch: string; snack: string; dinner: string }
  /** Before or after the name of a meal; after it, `with` makes it a visit and not a dish. */
  for: string
  with: string
  dishes: string
  /** What one has an appointment for. */
  visits: string
}

const it: Words = {
  weekdays: ['luned[iì]', 'marted[iì]', 'mercoled[iì]', 'gioved[iì]', 'venerd[iì]', 'sabato', 'domenica'],
  months: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'], // prettier-ignore
  numbers: ['un[ao]?', 'due', 'tre', 'quattro', 'cinque', 'sei'],
  near: [
    ['dopodomani', 2],
    ['domani', 1],
    ['oggi', 0],
    ['stasera|questa sera|stanotte|questo pomeriggio', 0, 'sera'],
    ['stamattina|questa mattina', 0, 'mattina'],
  ],
  on: 'per|entro|di|il|la|questo|questa',
  within: 'tra|fra',
  day: 'giorn[oi]',
  week: 'settiman[ae]',
  month: 'mes[ei]',
  every: 'ogni|tutti i|tutte le',
  daily: 'ogni (?:sera|mattina)|tutte le (?:sere|mattine)',
  weekly: 'una volta (?:a|alla) settimana',
  fortnightly: 'una settimana s[iì] e una no',
  monthly: 'una volta al mese',
  evening: '(?:di |del |nel |la )?(?:sera|pomeriggio|notte)',
  morning: '(?:di |del |la )?mattin[ao]',
  at: "alle ore|dalle ore|alle|dalle|ore|all[’']|dall[’']",
  hour: '',
  noon: 'a mezzogiorno',
  halfAfter: ' e mezz[ao]',
  and: 'e|ed',
  of: 'di|per',
  to: "al|allo|alla|all[’']|ai|agli|alle|dal|dallo|dalla|dall[’']|dai|dagli|a|da|in",
  I: {
    takes: '(?:l[oaie] )?(?:porto|accompagno)(?: io)?',
    fetches: '(?:l[oaie] )?(?:riprendo|riporto|vado a (?:ri)?prender(?:e|l[oaie]))(?: io)?',
    cooks: 'cucino(?: io)?',
    does: '(?:l[oaie] )?faccio io|ci penso io|tocca a me',
  },
  takes: ['(?:l[oaie] )?(?:porta|accompagna) N', 'N l[oaie] (?:porta|accompagna)', 'N (?:porta|accompagna) M'],
  fetches: [
    '(?:l[oaie] )?(?:riprende|riporta|(?:va|passa) a (?:ri)?prender(?:e|l[oaie])) N',
    'N (?:l[oaie] )?(?:riprende|riporta|(?:va|passa) a (?:ri)?prender(?:e|l[oaie]))',
    'N (?:riprende|riporta|(?:va|passa) a (?:ri)?prendere) M',
  ],
  cooks: ['(?<!(?:la|in|della|alla|nella|una) )cucina N', 'N cucina'],
  does: ['(?:l[oaie] )?fa N', '(?:ci )?pensa N', 'tocca a N'],
  buy: 'comprare|comprate|compra|serve|servono|mancano?|spesa ?:|nella spesa ?:?|(?:da )?prendere(?= \\d)',
  meals: { breakfast: 'colazione', lunch: 'pranzo', snack: 'merenda|spuntino', dinner: 'cena' },
  for: 'per|a|di|da',
  with: 'con|da|dai|dal|dalla|insieme|al|alla',
  dishes:
    'lasagn[ae]|pizz[ae]|risott[oi]|zupp[ae]|minestr\\p{L}*|polpett\\p{L}*|frittat[ae]|gnocchi|spaghetti|penne|tagliatelle|ravioli|tortellini|carbonara|parmigiana|curry|cotolett[ae]|hamburger|tacos|sushi|vellutata|polenta|cous ?cous|arrosto|spezzatino|(?:pasta|insalata|pollo|pesce|torta) (?:al|alla|alle|allo|agli|ai|con|di|salata)',
  visits:
    'dentist[ai]|dottor\\p{L}*|pediatra|medic[oa]|oculista|veterinario|visita|vaccino|appuntamento|riunione|colloquio|compleanno|festa|concerto|spettacolo|lezione|allenamento|partita|nuoto|piscina|calcio|danza|parrucchier[ea]|cinema|teatro|volo|treno|esame|gita|corso|recita|matrimonio',
}

const en: Words = {
  weekdays: ['mon(?:day)?', 'tue(?:s(?:day)?)?', 'wed(?:nesday)?', 'thu(?:rs(?:day)?)?', 'fri(?:day)?', 'saturday', 'sunday'], // prettier-ignore
  months: ['jan(?:uary)?', 'feb(?:ruary)?', 'mar(?:ch)?', 'apr(?:il)?', 'may', 'june?', 'july?', 'aug(?:ust)?', 'sep(?:t(?:ember)?)?', 'oct(?:ober)?', 'nov(?:ember)?', 'dec(?:ember)?'], // prettier-ignore
  numbers: ['an?|one', 'two', 'three', 'four', 'five', 'six'],
  near: [
    ['(?:the )?day after tomorrow', 2],
    ['tomorrow', 1],
    ['today', 0],
    ['tonight|this evening|this afternoon', 0, 'evening'],
    ['this morning', 0, 'morning'],
  ],
  on: 'on|by|for|next|this|the',
  within: 'in',
  day: 'days?',
  week: 'weeks?',
  month: 'months?',
  every: 'every|each',
  daily: 'daily|every (?:night|morning|evening)',
  weekly: 'weekly|once a week',
  fortnightly: 'every other week|fortnightly',
  monthly: 'monthly|once a month',
  plural: 's',
  evening: "(?<![’'] )(?:in the |at )?(?:evening|night|afternoon)",
  morning: '(?:in the )?morning',
  at: 'at|from',
  hour: "o[’']clock",
  noon: 'at noon',
  halfPast: 'half past ',
  and: 'and|&',
  of: 'of|for',
  to: '(?:to|at|from|for)(?: the| his| her| their| a)?|the',
  I: {
    takes: "I(?:[’']ll| will)? (?:take|drive|bring)(?: (?:him|her|them|it))?(?: there)?",
    fetches: "I(?:[’']ll| will)? (?:pick up|pick (?:him|her|them|it) up|collect(?: him| her| them)?)",
    cooks: "I(?:[’']ll| will)? cook|I[’']m cooking",
    does: "I(?:[’']ll| will)? do it|my turn",
  },
  takes: [
    'N (?:takes|drives|brings|is taking|will take) (?:him|her|them)(?: there)?',
    'N (?:takes|drives|drops|is taking|will take) M(?: off)?',
    '(?:taken|driven|dropped off) by N',
    'N (?:drops|will drop) (?:him|her|them) off',
  ],
  fetches: [
    'N (?:picks|will pick|is picking) (?:him|her|them) up',
    'N (?:collects|will collect) (?:him|her|them)',
    'N (?:picks|will pick|is picking) M up',
    'N (?:picks up|will pick up|collects) M',
    '(?:picked up|collected) by N',
  ],
  cooks: ['N (?:cooks|is cooking|will cook)', '(?:cooked )?by N'],
  does: ['N does it', 'N will do it', "N[’']s turn"],
  buy: "buy|get(?= (?:some|\\d))|we need|we[’']re out of|shopping ?:",
  meals: { breakfast: 'breakfast', lunch: 'lunch', snack: 'snack', dinner: 'dinner|supper' },
  for: 'for|as',
  with: 'with|at|in|date|party|out with',
  dishes:
    'lasagn[ae]|pizzas?|risotto|(?:\\p{L}+ )?soup|curry|burgers?|tacos|stew|omelettes?|meatballs|spaghetti|pancakes|sushi|roast|casserole|chilli|fish and chips|ramen|quiche|stir[ -]fry|(?:pasta|chicken|salad|salmon) (?:with|al|alla)|\\p{L}+ (?:pasta|salad|pie)',
  visits:
    "dentist|doctor|gp|vet|optician|appointment|meeting|check-?up|vaccination|jab|birthday|party|concert|lesson|training|practice|match|swimming|football|ballet|haircut|hairdresser|cinema|theatre|flight|train|exam|trip|course|interview|parents[’'] evening|wedding|playdate",
}

const de: Words = {
  weekdays: ['montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag|sonnabend', 'sonntag'],
  months: ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'], // prettier-ignore
  numbers: ['ein(?:e[mr]?)?', 'zwei', 'drei', 'vier', 'fünf', 'sechs'],
  near: [
    ['übermorgen', 2],
    ['morgen', 1],
    ['heute', 0],
  ],
  on: 'am|bis|für|nächsten|diesen|den|an',
  within: 'in',
  day: 'tag(?:e|en)?',
  week: 'wochen?',
  month: 'monate?',
  every: 'jeden|jede|jedes|alle',
  daily: 'täglich|jeden (?:abend|morgen)',
  weekly: 'wöchentlich|einmal (?:die|pro|in der) woche',
  fortnightly: 'vierzehntäglich|jede zweite woche',
  monthly: 'monatlich|einmal im monat',
  plural: 's',
  evening: '(?:am )?(?:abends?|nachmittags?|nachts?)',
  morning: '(?:am )?(?:früh|vormittags?|morgens)',
  at: 'um|ab|gegen',
  hour: 'uhr',
  noon: '(?:um )?zwölf uhr mittags|mittags',
  halfTo: 'halb ',
  and: 'und|&',
  of: 'von|für',
  to: 'zum|zur|vom|von der|ins|in die|nach|zu',
  I: {
    takes: 'ich (?:bringe|fahre)(?: (?:ihn|sie|es))?(?: hin)?',
    fetches: 'ich hole(?: (?:ihn|sie|es))?(?: ab)?',
    cooks: 'ich koche',
    does: "ich mache? es|ich mach(?:e|[’'])?s|ich bin dran",
  },
  takes: [
    'N (?:bringt|fährt) (?:ihn|sie|es)(?: hin)?',
    'N (?:bringt|fährt) M(?: hin)?',
    '(?:bringt|fährt) N',
    'N bringt hin',
  ],
  fetches: ['N holt (?:ihn|sie|es)(?: ab)?', 'N holt M(?: ab)?', 'N holt ab', '(?:ab)?holt N(?: ab)?'],
  tail: 'ab|hin',
  cooks: ['N kocht', 'kocht N'],
  does: ['N macht es', "N macht[’']?s", 'N ist dran'],
  buy: 'kaufen|einkaufen ?:?|wir brauchen|es fehl(?:t|en)|einkauf ?:',
  meals: {
    breakfast: 'frühstück',
    lunch: 'mittagessen',
    snack: 'snack|vesper|brotzeit',
    dinner: 'abendessen|abendbrot',
  },
  for: 'zum|zur|als',
  with: 'mit|bei|im|in',
  dishes:
    'lasagne|pizza|risotto|\\p{L}*suppe|curry|\\p{L}*auflauf|eintopf|schnitzel|spätzle|pfannkuchen|frikadellen|spaghetti|\\p{L}*nudeln|bratkartoffeln|burger|tacos|sushi|gulasch|kartoffelsalat|gnocchi|quiche|\\p{L}*braten',
  visits:
    '(?:zahn|kinder|tier|augen|haus)?arzt\\p{L}*|termin|besprechung|treffen|elternabend|impfung|geburtstag|party|feier|konzert|training|spiel|schwimmen|fußball|ballett|friseur|kino|theater|flug|zug|prüfung|ausflug|kurs|hochzeit|unterricht',
}

/**
 * Russian, in the forms the field's own examples write: a day, a clock, a repeat, a list. Names are matched as the home
 * writes them; a name in another case stays in the title, which the sheet shows before it is saved.
 */
const ru: Words = {
  weekdays: ['понедельник', 'вторник', 'сред[ауы]', 'четверг', 'пятниц[ауы]', 'суббот[ауы]', 'воскресень[ея]'], // prettier-ignore
  months: ['январ[ья]', 'феврал[ья]', 'марта?', 'апрел[ья]', 'ма[йя]', 'июн[ья]', 'июл[ья]', 'августа?', 'сентябр[ья]', 'октябр[ья]', 'ноябр[ья]', 'декабр[ья]'], // prettier-ignore
  numbers: ['один|одну|одно', 'две|два', 'три', 'четыре', 'пять', 'шесть'],
  near: [
    ['послезавтра', 2],
    ['завтра', 1],
    ['сегодня', 0],
    ['сегодня вечером|вечером|вечер', 0, 'вечер'],
    ['сегодня утром|утром|утро', 0, 'утро'],
  ],
  on: 'в|во|на|к|ко|до|с|со|по',
  within: 'через',
  day: 'д(?:ень|ня|ней)',
  week: 'недел(?:я|ю|и|ь)',
  month: 'месяц(?:а|ев)?',
  every: 'каждый|каждую|каждое|каждые|по',
  daily: 'каждый день|ежедневно',
  weekly: 'раз в неделю|каждую неделю|еженедельно',
  fortnightly: 'раз в две недели|каждые две недели',
  monthly: 'раз в месяц|каждый месяц|ежемесячно',
  evening: 'вечером|вечер',
  morning: 'утром|утро',
  at: 'в|во|к|ко|с|со',
  hour: '',
  noon: 'в полдень',
  and: 'и',
  of: 'у',
  to: 'в|во|на|к|ко|до|с|со',
  I: {
    takes: 'я отвезу|я везу|отвезу',
    fetches: 'я заберу|я забираю|заберу',
    cooks: 'я готовлю|готовлю',
    does: 'я сделаю|я делаю это|моя очередь',
  },
  /** `N` does it, `M` is taken: "Кай отвезёт Бо" and "отвезёт Кай". */
  takes: ['N отвезёт M', 'N везёт M', '(?:отвезёт|везёт) N', 'N отвозит M'],
  fetches: ['N заберёт M', 'N забирает M', '(?:заберёт|забирает) N'],
  cooks: ['N готовит', 'готовит N'],
  does: ['N сделает|N делает это|очередь N'],
  buy: 'купить|куплю|нужно|надо|закончил(?:ся|ась|ись)|в магазин',
  meals: { breakfast: 'завтрак', lunch: 'обед', snack: 'перекус', dinner: 'ужин' },
  for: 'на|к|в',
  with: 'с|со|у',
  dishes:
    'лазань[яи]|пицц[аы]|ризотто|суп\\p{L}*|борщ\\p{L}*|каш[аи]|куриц\\p{L}*|котлет\\p{L}*|голубц\\p{L}*|пельмен\\p{L}*|вареник\\p{L}*|блин\\p{L}*|оладь\\p{L}*|спагетти|макарон\\p{L}*|плов|шашлык|салат\\p{L}*|омлет|запеканк\\p{L}*|тушёнк\\p{L}*|картошк\\p{L}*|(?:курица|рыба|мясо|овощи) (?:с|в|на)',
  visits:
    'стоматолог\\p{L}*|зубн\\p{L}*|врач\\p{L}*|доктор\\p{L}*|педиатр\\p{L}*|окулист\\p{L}*|ветеринар\\p{L}*|прививк\\p{L}*|приём|встреч\\p{L}*|собрани\\p{L}*|тренировк\\p{L}*|матч|футбол\\p{L}*|бассейн|плаван\\p{L}*|кружок|урок\\p{L}*|экзамен\\p{L}*|концерт\\p{L}*|спектакл\\p{L}*|кино|театр\\p{L}*|поездк\\p{L}*|рейс|самолёт\\p{L}*|поезд\\p{L}*|день рождения|праздник\\p{L}*|свадьб\\p{L}*|парикмахер\\p{L}*',
}

export const sentenceWords = { it, en, de, ru }
