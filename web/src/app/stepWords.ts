import type { Lang } from '../i18n'

/** The words of steps, and some to begin with, apart from the rest: only a chore's sheets need them. */
const words = {
  en: {
    steps: 'Steps',
    onePerLine: 'One per line',
    stepByStep: 'Step by step',
    allDone: (title: string) => `${title}: done`,
    ready: [
      ['Start the day', 'Open the curtains', 'Make the bed', 'Wash', 'Breakfast', 'Bag and keys'],
      ['Close the home', 'Windows', 'Heating down', 'Phones on charge', 'Lights', 'Lock the door'],
      ['Room for guests', 'Clean sheets', 'Towels', 'Space in the wardrobe', 'Wi-Fi password'],
      ['Before a trip', 'Empty the fridge', 'Rubbish out', 'Water the plants', 'Close the windows', 'Lock the door'],
    ],
  },
  it: {
    steps: 'Passi',
    onePerLine: 'Uno per riga',
    stepByStep: 'Passo per passo',
    allDone: (title: string) => `${title}: fatto`,
    ready: [
      ['Iniziare la giornata', 'Aprire le tende', 'Rifare il letto', 'Lavarsi', 'Colazione', 'Borsa e chiavi'],
      ['Chiudere casa', 'Finestre', 'Abbassare il riscaldamento', 'Telefoni in carica', 'Luci', 'Porta a chiave'],
      ['Stanza per gli ospiti', 'Lenzuola pulite', 'Asciugamani', 'Spazio nell’armadio', 'Password del Wi-Fi'],
      [
        'Prima di partire',
        'Svuotare il frigo',
        'Portare fuori la spazzatura',
        'Annaffiare le piante',
        'Chiudere le finestre',
        'Porta a chiave',
      ],
    ],
  },
  de: {
    steps: 'Schritte',
    onePerLine: 'Einer pro Zeile',
    stepByStep: 'Schritt für Schritt',
    allDone: (title: string) => `${title}: erledigt`,
    ready: [
      ['In den Tag starten', 'Vorhänge auf', 'Bett machen', 'Waschen', 'Frühstück', 'Tasche und Schlüssel'],
      ['Wohnung abschließen', 'Fenster zu', 'Heizung herunter', 'Handys laden', 'Licht aus', 'Tür abschließen'],
      ['Zimmer für Gäste', 'Frische Bettwäsche', 'Handtücher', 'Platz im Schrank', 'WLAN-Passwort'],
      ['Vor der Reise', 'Kühlschrank leeren', 'Müll raus', 'Pflanzen gießen', 'Fenster zu', 'Tür abschließen'],
    ],
  },
  ru: {
    steps: 'Шаги',
    onePerLine: 'По одному в строке',
    stepByStep: 'Шаг за шагом',
    allDone: (title: string) => `${title}: сделано`,
    ready: [
      ['Начать день', 'Открыть шторы', 'Заправить постель', 'Умыться', 'Завтрак', 'Сумка и ключи'],
      ['Закрыть дом', 'Окна', 'Убавить отопление', 'Телефоны на зарядку', 'Свет', 'Запереть дверь'],
      ['Комната для гостей', 'Чистое бельё', 'Полотенца', 'Место в шкафу', 'Пароль от Wi-Fi'],
      ['Перед поездкой', 'Опустошить холодильник', 'Вынести мусор', 'Полить цветы', 'Закрыть окна', 'Запереть дверь'],
    ],
  },
} satisfies Record<Lang, unknown>

export const stepWords = (lang: Lang) => words[lang]
