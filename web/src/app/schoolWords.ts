import type { Lang } from '../i18n'

/** The words of the days of the week of a chore, and of when school is closed (OpenSpec change school-days). */
export const schoolWords = (lang: Lang) =>
  ({
    it: {
      someDays: 'In certi giorni',
      whichDays: 'In quali giorni',
      not: 'Non nelle vacanze scolastiche',
      sayWhen: 'Quando sono si scrive nelle impostazioni.',
      holidays: 'Vacanze scolastiche',
      hint: 'Le faccende legate alla scuola le saltano.',
      from: 'Dal',
      to: 'Al',
    },
    de: {
      someDays: 'An manchen Tagen',
      whichDays: 'An welchen Tagen',
      not: 'Nicht in den Schulferien',
      sayWhen: 'Wann sie sind, steht in den Einstellungen.',
      holidays: 'Schulferien',
      hint: 'Hausarbeiten, die mit der Schule zu tun haben, fallen dann aus.',
      from: 'Von',
      to: 'Bis',
    },
    en: {
      someDays: 'On certain days',
      whichDays: 'On which days',
      not: 'Not in the school holidays',
      sayWhen: 'Say when they are in the settings.',
      holidays: 'School holidays',
      hint: 'Chores that go with school skip them.',
      from: 'From',
      to: 'To',
    },
  })[lang]
