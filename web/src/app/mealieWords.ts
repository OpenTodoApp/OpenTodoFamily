import type { Lang } from '../i18n'

/** The words of Mealie, apart from the rest: a home without Mealie never reads them. */
export const mealieWords = (lang: Lang) => {
  const list = (names: string[]) => new Intl.ListFormat(lang).format(names)
  if (lang === 'de')
    return {
      connect: 'Mealie verbinden',
      address: 'Adresse',
      key: 'API-Schlüssel',
      keyHow:
        'In Mealie: Profil → API-Tokens. Am besten für einen eigenen Mealie-Benutzer: Ein Schlüssel kann alles, was sein Benutzer kann.',
      answers: (version: string) => `Antwortet, ${version}`,
      silent: 'Antwortet gerade nicht',
      refused: 'Nimmt den Schlüssel nicht mehr an',
      importRecipes: 'Rezepte importieren',
      imported: (n: number) =>
        n === 0 ? 'Keine neuen Rezepte' : n === 1 ? '1 Rezept importiert' : `${n} Rezepte importiert`,
      already: (names: string[]) => `Schon da: ${list(names)}`,
      stopped: 'Mealie hat aufgehört zu antworten. Noch einmal importieren für den Rest.',
      plan: 'Essensplan aus Mealie',
      leftOut: (n: number) =>
        n === 1
          ? '1 Eintrag aus Mealie passt zu keiner Mahlzeit.'
          : `${n} Einträge aus Mealie passen zu keiner Mahlzeit.`,
      listTo: 'Zutaten kommen auf',
      ownList: 'Einkauf',
      disconnect: 'Trennen',
      disconnectWhat: 'Family fragt Mealie nicht mehr. Rezepte und Mahlzeiten, die es gebracht hat, bleiben.',
      planned: 'Geplant in Mealie, dort wird es geändert.',
      onList: (n: number, name: string) => (n === 0 ? `Schon auf ${name}` : `${n} auf ${name} in Mealie`),
      toList: (name: string) => `Zu ${name} in Mealie hinzufügen`,
      errors: {
        mealie_address: 'Das ist keine Adresse wie https://mealie.example.com.',
        mealie_silent: 'An dieser Adresse ist kein Mealie, oder es antwortet nicht.',
        mealie_key: 'Mealie nimmt diesen Schlüssel nicht an.',
      } as Record<string, string>,
    }
  if (lang === 'ru')
    return {
      connect: 'Подключить Mealie',
      address: 'Адрес',
      key: 'Ключ API',
      keyHow:
        'В Mealie: профиль → API-токены. Лучше отдельного пользователя Mealie: ключ может всё, что может его пользователь.',
      answers: (version: string) => `Отвечает, ${version}`,
      silent: 'Сейчас не отвечает',
      refused: 'Больше не принимает ключ',
      importRecipes: 'Импортировать рецепты',
      imported: (n: number) =>
        n === 0 ? 'Новых рецептов нет' : `Импортировано ${n} ${n === 1 ? 'рецепт' : n < 5 ? 'рецепта' : 'рецептов'}`,
      already: (names: string[]) => `Уже есть: ${list(names)}`,
      stopped: 'Mealie перестал отвечать. Импортируй ещё раз для остального.',
      plan: 'План еды из Mealie',
      leftOut: (n: number) =>
        `${n} ${n === 1 ? 'запись' : n < 5 ? 'записи' : 'записей'} из Mealie не подходит ни к одному приёму пищи.`,
      listTo: 'Продукты идут в',
      ownList: 'Покупки',
      disconnect: 'Отключить',
      disconnectWhat: 'Family больше не спрашивает Mealie. Рецепты и еда, которые он принёс, остаются.',
      planned: 'Запланировано в Mealie, там и меняется.',
      onList: (n: number, name: string) => (n === 0 ? `Уже в ${name}` : `${n} в ${name} в Mealie`),
      toList: (name: string) => `Добавить в ${name} в Mealie`,
      errors: {
        mealie_address: 'Это не адрес вида https://mealie.example.com.',
        mealie_silent: 'По этому адресу нет Mealie, или он не отвечает.',
        mealie_key: 'Mealie не принимает этот ключ.',
      } as Record<string, string>,
    }
  return lang === 'it'
    ? {
        connect: 'Collega Mealie',
        address: 'Indirizzo',
        key: 'Chiave API',
        keyHow:
          'In Mealie: profilo → API Tokens. Meglio di un utente Mealie apposta: una chiave può tutto quello che può il suo utente.',
        answers: (version: string) => `Risponde, ${version}`,
        silent: 'In questo momento non risponde',
        refused: 'Non accetta più la chiave',
        importRecipes: 'Importa le ricette',
        imported: (n: number) =>
          n === 0 ? 'Nessuna ricetta nuova' : n === 1 ? '1 ricetta importata' : `${n} ricette importate`,
        already: (names: string[]) => `Già qui: ${list(names)}`,
        stopped: 'Mealie ha smesso di rispondere. Importa di nuovo per il resto.',
        plan: 'Piano pasti da Mealie',
        leftOut: (n: number) =>
          n === 1 ? '1 voce di Mealie non va in nessun pasto.' : `${n} voci di Mealie non vanno in nessun pasto.`,
        listTo: 'Gli ingredienti vanno in',
        ownList: 'Spesa',
        disconnect: 'Scollega',
        disconnectWhat: 'Family smette di chiedere a Mealie. Ricette e pasti che ha portato restano.',
        planned: 'Pianificato in Mealie, si cambia lì.',
        onList: (n: number, name: string) => (n === 0 ? `Già su ${name}` : `${n} su ${name} in Mealie`),
        toList: (name: string) => `Aggiungi a ${name} in Mealie`,
        errors: {
          mealie_address: 'Non è un indirizzo come https://mealie.example.com.',
          mealie_silent: 'A questo indirizzo non c’è un Mealie, o non risponde.',
          mealie_key: 'Mealie non accetta questa chiave.',
        } as Record<string, string>,
      }
    : {
        connect: 'Connect Mealie',
        address: 'Address',
        key: 'API key',
        keyHow: 'In Mealie: profile → API Tokens. Best for a Mealie user of its own: a key can do all its user can.',
        answers: (version: string) => `Answers, ${version}`,
        silent: 'Does not answer right now',
        refused: 'No longer accepts the key',
        importRecipes: 'Import recipes',
        imported: (n: number) => (n === 0 ? 'No new recipes' : n === 1 ? '1 recipe imported' : `${n} recipes imported`),
        already: (names: string[]) => `Already here: ${list(names)}`,
        stopped: 'Mealie stopped answering. Import again for the rest.',
        plan: 'Meal plan from Mealie',
        leftOut: (n: number) =>
          n === 1 ? '1 entry of Mealie fits no meal here.' : `${n} entries of Mealie fit no meal here.`,
        listTo: 'Ingredients go to',
        ownList: 'Shopping',
        disconnect: 'Disconnect',
        disconnectWhat: 'Family stops asking Mealie. Recipes and meals it brought stay.',
        planned: 'Planned in Mealie, and changed there.',
        onList: (n: number, name: string) => (n === 0 ? `Already on ${name}` : `${n} on ${name} in Mealie`),
        toList: (name: string) => `Add to ${name} in Mealie`,
        errors: {
          mealie_address: 'That is not an address such as https://mealie.example.com.',
          mealie_silent: 'There is no Mealie at this address, or it does not answer.',
          mealie_key: 'Mealie does not accept this key.',
        } as Record<string, string>,
      }
}
