import type { Lang } from '../i18n'

/** The words of a chore's moment in the form (OpenSpec change chores-of-the-moment). */
export const momentWords = (lang: Lang) =>
  ({
    it: {
      missedOver: 'Se si salta un giorno, non resta da fare',
      daypart: 'Momento della giornata',
      anyTime: 'Sempre',
      season: 'Solo in una parte dell’anno',
      from: 'Da',
      to: 'A',
      waits: 'Le stelle aspettano un sì',
    },
    de: {
      missedOver: 'Ein verpasster Tag ist vorbei',
      daypart: 'Tageszeit',
      anyTime: 'Jederzeit',
      season: 'Nur in einem Teil des Jahres',
      from: 'Von',
      to: 'Bis',
      waits: 'Sterne warten auf ein Ja',
    },
    en: {
      missedOver: 'A missed day is over at midnight',
      daypart: 'Time of day',
      anyTime: 'Any time',
      season: 'Only part of the year',
      from: 'From',
      to: 'To',
      waits: 'Stars wait for a yes',
    },
  })[lang]
