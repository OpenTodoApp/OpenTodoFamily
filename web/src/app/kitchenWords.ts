import type { Lang } from '../i18n'

/** The words of the shared screen and of its order, apart from the rest: a phone does not need them. */
const words = (lang: Lang) => {
  const list = (names: string[]) => new Intl.ListFormat(lang).format(names)
  if (lang === 'de')
    return {
      choresLeft: (n: number) => `noch ${n}`,
      allDoneToday: 'Heute alles erledigt',
      oneAtATimeOf: (name: string) => `${name}: eins nach dem anderen`,
      allDoneName: (name: string) => `Alles erledigt, ${name}`,
      backSoon: 'In ein paar Sekunden zurück zu allen',
      backNow: 'Jetzt zurück',
      requests: 'Anfragen',
      requestsFor: (n: number, names: string[]) => `${n === 1 ? '1 Anfrage' : `${n} Anfragen`} für ${list(names)}`,
      onTheTabletHow: 'Die Reihenfolge der Personen auf dem gemeinsamen Bildschirm.',
      moveEarlier: (name: string) => `${name} nach vorne`,
      moveLater: (name: string) => `${name} nach hinten`,
      ordered: 'Das Küchentablet folgt der neuen Reihenfolge',
    }
  return lang === 'it'
    ? {
        choresLeft: (n: number) => `${n} da fare`,
        allDoneToday: 'Hanno finito per oggi',
        oneAtATimeOf: (name: string) => `${name}: una alla volta`,
        allDoneName: (name: string) => `Fatto tutto, ${name}`,
        backSoon: 'Tra pochi secondi si torna a tutti',
        backNow: 'Torna ora',
        requests: 'Richieste',
        requestsFor: (n: number, names: string[]) => `${n === 1 ? '1 richiesta' : `${n} richieste`} per ${list(names)}`,
        onTheTabletHow: 'L’ordine delle persone sullo schermo condiviso.',
        moveEarlier: (name: string) => `Sposta ${name} prima`,
        moveLater: (name: string) => `Sposta ${name} dopo`,
        ordered: 'Il tablet in cucina segue il nuovo ordine',
      }
    : {
        choresLeft: (n: number) => `${n} left`,
        allDoneToday: 'All done today',
        oneAtATimeOf: (name: string) => `${name}: one at a time`,
        allDoneName: (name: string) => `All done, ${name}`,
        backSoon: 'Back to everyone in a few seconds',
        backNow: 'Back now',
        requests: 'Requests',
        requestsFor: (n: number, names: string[]) => `${n === 1 ? '1 request' : `${n} requests`} for ${list(names)}`,
        onTheTabletHow: 'The order of people on the shared screen.',
        moveEarlier: (name: string) => `Move ${name} earlier`,
        moveLater: (name: string) => `Move ${name} later`,
        ordered: 'The kitchen tablet follows the new order',
      }
}

export const kitchenWords = (lang: Lang) => words(lang)
