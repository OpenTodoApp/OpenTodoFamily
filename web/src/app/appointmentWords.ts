import type { Lang } from '../i18n'
import type { Day } from '../household/types'

/** The words of the calendar, apart from the rest: Today does not need them. */
export const appointmentWords = (lang: Lang) => ({
  month: (day: Day) =>
    new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(day)),
  ...{
    en: {
      month1: 'Month',
      people1: 'People',
      takes: { there: (who: string) => `Drops off ${who}`, back: (who: string) => `Picks up ${who}` },
      mealsAndChores: 'Meals and chores',
      before: 'Earlier',
      after: 'Later',
      whose: 'Whose?',
      time: 'Time',
      where: 'Where',
      going: 'Someone drops off or picks up',
      onlyOf: (name: string) => `Only ${name}`,
      noNews: 'The other calendars cannot be read right now.',
      allOfThem: 'This changes every time it comes.',
    },
    it: {
      month1: 'Mese',
      people1: 'Persone',
      takes: { there: (who: string) => `Accompagna ${who}`, back: (who: string) => `Riprende ${who}` },
      mealsAndChores: 'Pasti e faccende',
      before: 'Prima',
      after: 'Dopo',
      whose: 'Di chi?',
      time: 'Ora',
      where: 'Dove',
      going: 'Qualcuno accompagna o riprende',
      onlyOf: (name: string) => `Solo ${name}`,
      noNews: 'Gli altri calendari ora non si leggono.',
      allOfThem: 'Cambia tutte le volte che torna.',
    },
    de: {
      month1: 'Monat',
      people1: 'Personen',
      takes: { there: (who: string) => `Bringt ${who} hin`, back: (who: string) => `Holt ${who} ab` },
      mealsAndChores: 'Essen und Hausarbeiten',
      before: 'Früher',
      after: 'Später',
      whose: 'Für wen?',
      time: 'Uhrzeit',
      where: 'Wo',
      going: 'Jemand bringt hin oder holt ab',
      onlyOf: (name: string) => `Nur ${name}`,
      noNews: 'Die anderen Kalender sind gerade nicht lesbar.',
      allOfThem: 'Das ändert jedes Mal, wenn es wiederkommt.',
    },
  }[lang],
})
