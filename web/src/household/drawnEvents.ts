/**
 * Which drawing of `assets/drawings.svg` a thing to buy, a dish or an appointment gets, from the words people use for it
 * in each language: the beginnings of words, the more particular first. A `$` ends a short word that others begin with.
 */
export const table = <T extends string>(rows: Record<T, string>): [T, RegExp][] =>
  (Object.entries(rows) as [T, string][]).map(([name, words]) => [
    name,
    new RegExp(`(?<!\\p{L})(?:${words.trim().split(/\s+/).join('|').replaceAll('_', ' ').replaceAll('$', '(?!\\p{L})')})`, 'iu'), // prettier-ignore
  ])

export const find = <T extends string>(rows: [T, RegExp][], text: string) =>
  rows.find(([, words]) => words.test(text))?.[0]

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

export const eventOf = (title: string) => find(event, title) ?? 'day'
/** The names of all of them, for the test that they are drawn. */
export const events = [...event.map(([n]) => n), 'day']
