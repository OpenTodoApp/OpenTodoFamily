import type { Lang } from '../i18n'

/** The words of the one field to add anything, apart from the rest: Today does not need them. */
export const addWords = (lang: Lang) =>
  ({
    en: {
      asYouSay: 'Write it as you would say it',
      kind: 'What is it?',
      kinds: { chore: 'Chore', appointment: 'Appointment', shopping: 'Shopping', meal: 'Meal' },
      details: 'Details',
      insteadOf: (dish: string) => `Instead of ${dish}`,
      /** What it is, a sentence, and whether someone who lives alone would write it. */
      forInstance: (a: string, b: string) => [
        ['appointment', `Dentist for ${b} Thursday at 15:30, ${a} takes them`],
        ['shopping', 'Milk, 6 eggs and bread', 'alone'],
        ['meal', `Lasagne on Friday, ${a} cooks`],
        ['chore', 'Bins every Monday', 'alone'],
      ],
    },
    it: {
      asYouSay: 'Scrivi come lo diresti',
      kind: 'Che cos’è?',
      kinds: { chore: 'Faccenda', appointment: 'Impegno', shopping: 'Spesa', meal: 'Pasto' },
      details: 'Dettagli',
      insteadOf: (dish: string) => `Al posto di: ${dish}`,
      forInstance: (a: string, b: string) => [
        ['appointment', `Dentista di ${b} giovedì alle 15:30, lo porta ${a}`],
        ['shopping', 'Latte, 6 uova e pane', 'alone'],
        ['meal', `Lasagne venerdì, cucina ${a}`],
        ['chore', 'Spazzatura ogni lunedì', 'alone'],
      ],
    },
    de: {
      asYouSay: 'Schreib, wie du es sagen würdest',
      kind: 'Was ist es?',
      kinds: { chore: 'Hausarbeit', appointment: 'Termin', shopping: 'Einkauf', meal: 'Essen' },
      details: 'Einzelheiten',
      insteadOf: (dish: string) => `Statt: ${dish}`,
      forInstance: (a: string, b: string) => [
        ['appointment', `Zahnarzt für ${b} Donnerstag um 15:30, ${a} bringt hin`],
        ['shopping', 'Milch, 6 Eier und Brot', 'alone'],
        ['meal', `Lasagne am Freitag, ${a} kocht`],
        ['chore', 'Müll jeden Montag', 'alone'],
      ],
    },
    ru: {
      asYouSay: 'Напиши, как сказал бы',
      kind: 'Что это?',
      kinds: { chore: 'Дело', appointment: 'Событие', shopping: 'Покупки', meal: 'Еда' },
      details: 'Подробнее',
      insteadOf: (dish: string) => `Вместо: ${dish}`,
      forInstance: (a: string, b: string) => [
        ['appointment', `${b} к стоматологу в четверг в 15:30, везёт ${a}`],
        ['shopping', 'Молоко, 6 яиц и хлеб', 'alone'],
        ['meal', `Лазанья в пятницу, готовит ${a}`],
        ['chore', 'Мусор каждую субботу', 'alone'],
      ],
    },
  })[lang]
