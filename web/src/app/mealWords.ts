import type { Lang } from '../i18n'

/** The words of the meals that Today does not need. */
export const mealWords = (lang: Lang) =>
  ({
    en: {
      cooks: (name: string) => `${name} cooks`,
      idea: (dish: string) => `${dish}?`,
      yes: 'Yes',
      yesTo: (dish: string, day: string) => `Yes: ${dish}, ${day}`,
      another: 'Another idea',
    },
    it: {
      cooks: (name: string) => `${name} cucina`,
      idea: (dish: string) => `${dish}?`,
      yes: 'Sì',
      yesTo: (dish: string, day: string) => `Sì: ${dish}, ${day}`,
      another: 'Un’altra idea',
    },
    de: {
      cooks: (name: string) => `${name} kocht`,
      idea: (dish: string) => `${dish}?`,
      yes: 'Ja',
      yesTo: (dish: string, day: string) => `Ja: ${dish}, ${day}`,
      another: 'Andere Idee',
    },
  })[lang]
