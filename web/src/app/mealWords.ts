import type { Lang } from '../i18n'

/** The words of the meals that Today does not need. */
export const mealWords = (lang: Lang) =>
  ({
    en: {
      cooks: (name: string) => `${name} cooks`,
      daysBefore: 'Earlier this week',
      addOne: 'Add a meal',
      idea: (dish: string) => `${dish}?`,
      yes: 'Yes',
      yesTo: (dish: string, day: string) => `Yes: ${dish}, ${day}`,
      another: 'Another idea',
    },
    it: {
      cooks: (name: string) => `${name} cucina`,
      daysBefore: 'I giorni prima',
      addOne: 'Aggiungi un pasto',
      idea: (dish: string) => `${dish}?`,
      yes: 'Sì',
      yesTo: (dish: string, day: string) => `Sì: ${dish}, ${day}`,
      another: 'Un’altra idea',
    },
    de: {
      cooks: (name: string) => `${name} kocht`,
      daysBefore: 'Frühere Tage',
      addOne: 'Mahlzeit hinzufügen',
      idea: (dish: string) => `${dish}?`,
      yes: 'Ja',
      yesTo: (dish: string, day: string) => `Ja: ${dish}, ${day}`,
      another: 'Andere Idee',
    },
    ru: {
      cooks: (name: string) => `${name} готовит`,
      daysBefore: 'Раньше на этой неделе',
      addOne: 'Добавить еду',
      idea: (dish: string) => `${dish}?`,
      yes: 'Да',
      yesTo: (dish: string, day: string) => `Да: ${dish}, ${day}`,
      another: 'Другая идея',
    },
  })[lang]
