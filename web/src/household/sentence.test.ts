import { describe, expect, it } from 'vitest'
import { addWords } from '../app/addWords'
import { samples } from '../demo/samples'
import { readSentence, type Context, type Kind, type Read } from './sentence'

const today = '2026-12-23' // a Wednesday
const all: Kind[] = ['chore', 'appointment', 'shopping', 'meal']
const home = (lang: Context['lang']) => {
  const h = samples.generations(today, lang)
  return { ...h, chores: [], appointments: [], areas: [{ id: 'bath', name: 'Bagno', holderIds: [] }] }
}
const names = (lang: Context['lang']) => Object.fromEntries(home(lang).people.map((p) => [p.id, p.name]))
const dinner = (lang: Context['lang']) => home(lang).mealtimes.at(-1)!.id

/** What was read in one line, so that a table of sentences stays readable. */
function said(lang: Context['lang'], text: string, kind?: Kind): string {
  const c: Context = { household: home(lang), lang, today, now: '10:00', me: 'ari' }
  const r = readSentence(text, c, all, kind)
  if (!r) return ''
  const who = (id?: string | null) => (id ? names(lang)[id] : '')
  const repeat = 'repeat' in r && r.repeat ? `every ${r.repeat.days}` : ''
  const day = (r: Exclude<Read, { kind: 'shopping' }>) => r.day.slice(5)
  const parts =
    r.kind === 'shopping'
      ? r.entries.map((e) => [e.quantity, e.name].filter(Boolean).join(' '))
      : r.kind === 'meal'
        ? [r.dish, day(r), r.mealtime === dinner(lang) ? '' : r.mealtime, who(r.cookId)]
        : r.kind === 'chore'
          ? [r.title, day(r), repeat, who(r.holderId), r.areaId]
          : [
              r.title,
              day(r),
              r.time,
              repeat,
              r.people.map(who).join('+'),
              r.rides.there && `there ${who(r.rides.there)}`,
              r.rides.back && `back ${who(r.rides.back)}`,
            ]
  return [r.kind, ...parts.filter(Boolean)].join(' | ')
}

describe('a sentence in Italian', () => {
  it.each([
    ['dentista di Bo giovedì 7 alle 15:30, lo porta Kai', 'appointment | Dentista | 01-07 | 15:30 | Bo | there Kai'],
    ['Kai porta Bo dal dentista domani alle 15.30', 'appointment | Dentista | 12-24 | 15:30 | Bo | there Kai'],
    ['nuoto di Bo domani alle 5, lo porto io e lo riprende Toni', 'appointment | Nuoto | 12-24 | 17:00 | Bo | there Ari | back Toni'], // prettier-ignore
    ['cena con i nonni sabato alle 8 di sera', 'appointment | Cena con i nonni | 12-26 | 20:00'],
    ['riunione condominio il 7 gennaio alle 18 e mezza', 'appointment | Riunione condominio | 01-07 | 18:30'],
    ['calcio di Bo ogni martedì alle 17', 'appointment | Calcio | 12-29 | 17:00 | every 7 | Bo'],
    ['visita alle 9', 'appointment | Visita | 12-24 | 09:00'],
    ['visita 3/2', 'appointment | Visita | 02-03'],
    ['stasera concerto', 'appointment | Concerto | 12-23'],
    ['latte, 6 uova e pane', 'shopping | latte | 6 uova | pane'],
    ['latte e pane', 'shopping | latte | pane'],
    ['sale e pepe', 'shopping | sale e pepe'],
    ['comprare lampadine per la cantina', 'shopping | lampadine per la cantina'],
    ['lasagne venerdì, cucina Toni', 'meal | Lasagne | 12-25 | Toni'],
    ['stasera pizza', 'meal | Pizza | 12-23'],
    ['minestrone domani a cena', 'meal | Minestrone | 12-24'],
    ['spazzatura ogni lunedì', 'chore | Spazzatura | 12-28 | every 7'],
    ['Kai porta fuori la spazzatura', 'chore | Porta fuori la spazzatura | 12-23 | Kai'],
    ['pulire la cucina, Kai', 'chore | Pulire la cucina | 12-23 | Kai'],
    ['lavare la divisa di Bo entro venerdì', 'chore | Lavare la divisa di Bo | 12-25'],
    ['chiamare Kai domani', 'chore | Chiamare Kai | 12-24'],
    ['pulire il bagno ogni due settimane', 'chore | Pulire il bagno | 12-23 | every 14 | bath'],
    ['annaffiare le piante ogni 3 giorni', 'chore | Annaffiare le piante | 12-23 | every 3'],
    ['pagare l’affitto ogni mese', 'chore | Pagare l’affitto | 12-23 | every 30'],
    ['cambiare le lenzuola tra due settimane, lo faccio io', 'chore | Cambiare le lenzuola | 01-06 | Ari'],
    ['aggiustare il cancello', 'chore | Aggiustare il cancello | 12-23'],
  ])('%s', (text, read) => expect(said('it', text)).toBe(read))
})

describe('a sentence in English', () => {
  it.each([
    ['Kai takes Bo to the dentist on Thursday at 3:30pm', 'appointment | Dentist | 12-24 | 15:30 | Bo | there Kai'],
    ['Bo’s swimming tomorrow at 5, Kai picks her up', 'appointment | Swimming | 12-24 | 17:00 | Bo | back Kai'],
    ['dentist for Bo January 7 at 15:30', 'appointment | Dentist | 01-07 | 15:30 | Bo'],
    ['parents’ evening on the 14th at half past 6', 'appointment | Parents’ evening | 01-14 | 18:30'],
    ['dinner with Grandma on Friday', 'appointment | Dinner with Grandma | 12-25'],
    ['yoga every Monday at 7 in the evening', 'appointment | Yoga | 12-28 | 19:00 | every 7'],
    ['milk, 6 eggs and bread', 'shopping | milk | 6 eggs | bread'],
    ['buy light bulbs', 'shopping | light bulbs'],
    ['water the plants', 'chore | Water the plants | 12-23'],
    ['lasagne on Friday, Toni cooks', 'meal | Lasagne | 12-25 | Toni'],
    ['tomato soup for lunch tomorrow', `meal | Tomato soup | 12-24 | ${home('en').mealtimes[0]?.id === dinner('en') ? '' : 'lunch'}`], // prettier-ignore
    ['bins every Monday', 'chore | Bins | 12-28 | every 7'],
    ['Kai empties the dishwasher', 'chore | Empties the dishwasher | 12-23 | Kai'],
    ['call the plumber on Monday', 'chore | Call the plumber | 12-28'],
    ['fix the gate', 'chore | Fix the gate | 12-23'],
    ['Wash the car, my turn', 'chore | Wash the car | 12-23 | Ari'],
    ['take out 3 bags on Sunday', 'chore | Take out 3 bags | 12-27'],
  ])('%s', (text, read) => expect(said('en', text)).toBe(read))
})

describe('a sentence in German', () => {
  it.each([
    ['Bos Zahnarzt am Donnerstag um 15:30 Uhr, Kai bringt sie hin', 'appointment | Zahnarzt | 12-24 | 15:30 | Bo | there Kai'], // prettier-ignore
    ['Kai holt Bo morgen um 17 Uhr vom Schwimmen ab', 'appointment | Schwimmen | 12-24 | 17:00 | Bo | back Kai'],
    ['Elternabend am 14. Januar um halb 8 abends', 'appointment | Elternabend | 01-14 | 19:30'],
    ['Konzert am 7.2.', 'appointment | Konzert | 02-07'],
    ['Milch, 6 Eier und Brot', 'shopping | Milch | 6 Eier | Brot'],
    ['Lasagne am Freitag, Toni kocht', 'meal | Lasagne | 12-25 | Toni'],
    ['Müll jeden Montag', 'chore | Müll | 12-28 | every 7'],
    ['Pflanzen gießen alle zwei Wochen', 'chore | Pflanzen gießen | 12-23 | every 14'],
    ['Fenster putzen, Kai', 'chore | Fenster putzen | 12-23 | Kai'],
  ])('%s', (text, read) => expect(said('de', text)).toBe(read))
})

describe('a sentence in Russian', () => {
  it.each([
    ['Молоко, 6 яиц и хлеб', 'shopping | Молоко | 6 яиц | хлеб'],
    ['молоко и хлеб', 'shopping | молоко | хлеб'],
    ['завтра стоматолог в 15:30', 'appointment | Стоматолог | 12-24 | 15:30'],
    ['в пятницу стоматолог в 15:30, везёт Kai', 'appointment | Стоматолог | 12-25 | 15:30 | there Kai'],
    ['уборка кухни каждую субботу', 'chore | Уборка кухни | 12-26 | every 7'],
    ['лазанья в пятницу, готовит Kai', 'meal | Лазанья | 12-25 | Kai'],
    ['позвонить Kai завтра', 'chore | Позвонить Kai | 12-24'],
  ])('%s', (text, read) => expect(said('ru', text)).toBe(read))
})

describe('what someone says it is', () => {
  it('counts more than the guess, and nothing they wrote gets lost', () => {
    expect(said('en', 'bins at 8', 'chore')).toBe('chore | Bins at 8 | 12-23')
    expect(said('en', 'milk', 'chore')).toBe('chore | Milk | 12-23')
    expect(said('en', 'yoga every Monday', 'meal')).toMatch(/^meal \| Yoga every/)
  })
  it('is only what may be added', () => {
    const c: Context = { household: home('en'), lang: 'en', today, now: '10:00' }
    expect(readSentence('fix the gate', c, ['shopping'])?.kind).toBe('shopping')
    expect(readSentence('fix the gate', c, [])).toBeUndefined()
    expect(readSentence('  ', c, all)).toBeUndefined()
  })
  it('keeps a sentence that is only a day', () => {
    expect(said('en', 'tomorrow')).toBe('chore | Tomorrow | 12-24')
  })
  it('does not trip over names with signs in them', () => {
    const h = home('en')
    const c: Context = { household: { ...h, people: [{ ...h.people[0], name: 'Jo (he/him)' }] }, lang: 'en', today, now: '10:00' } // prettier-ignore
    expect(readSentence('bins, Jo (he/him)', c, all)).toMatchObject({ title: 'Bins' })
  })
})

describe('the examples on the empty field', () => {
  it.each(['en', 'it', 'de', 'ru'] as const)('become what they say, in %s', (lang) => {
    for (const [kind, text] of addWords(lang).forInstance('Kai', 'Bo'))
      expect(readSentence(text, { household: home(lang), lang, today, now: '10:00' }, all)?.kind).toBe(kind)
    expect(said(lang, addWords(lang).forInstance('Kai', 'Bo')[0][1])).toMatch(/12-24 \| 15:30 \| Bo \| there Kai$/)
  })
})
