import { X } from 'lucide-react'
import { useId, useState } from 'react'
import type { Household, Person, Week } from '../household/types'
import { type Lang, useMessages } from '../i18n'
import { Button, IconButton, Sheet } from '../ui/controls'
import { Face, FacePicker } from '../ui/Face'
import { Card } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useSession } from './context'

/** Its words, apart: Today loads the card only on Sunday evening and Monday. */
export const weekWords = (lang: Lang) => {
  const list = (names: string[]) => new Intl.ListFormat(lang).format(names)
  if (lang === 'de')
    return {
      title: 'Die Woche',
      doing: 'Machen',
      thinking: 'Denken',
      much: { most: 'das meiste', some: 'einiges', little: 'wenig' },
      oneSide: 'Diese Woche lag das Denken fast ganz an einer Stelle. Etwas abzugeben?',
      shared: 'Die Woche war gut geteilt.',
      counts: 'Jeder Teil zählt, auch das Denken.',
      take: 'Ich übernehme etwas',
      offered: (a: string) => `Du hast angeboten, dich um ${a} zu kümmern`,
      thanks: 'Danke',
      thankWho: 'Wem sagst du danke?',
      thanked: (p: string) => `Zu ${p} gesagt`,
      close: 'Woche schließen',
      list,
    }
  if (lang === 'ru')
    return {
      title: 'Неделя',
      doing: 'Делать',
      thinking: 'Думать',
      much: { most: 'почти всё', some: 'часть', little: 'немного' },
      oneSide: 'На этой неделе думать пришлось почти одному человеку. Что-то передать?',
      shared: 'Неделя была поделена хорошо.',
      counts: 'Каждая часть важна, и думать тоже.',
      take: 'Я что-то возьму',
      offered: (a: string) => `Ты предложил заняться: ${a}`,
      thanks: 'Спасибо',
      thankWho: 'Кому ты говоришь спасибо?',
      thanked: (p: string) => `Сказано ${p}`,
      close: 'Закрыть неделю',
      list,
    }
  return lang === 'it'
    ? {
        title: 'La settimana',
        doing: 'Fare',
        thinking: 'Pensare',
        much: { most: 'soprattutto', some: 'un po’', little: 'poco' },
        oneSide: 'Questa settimana il pensare è stato quasi tutto in un posto. Qualcosa da passare di mano?',
        shared: 'La settimana è stata ben divisa.',
        counts: 'Ogni parte conta, anche pensare.',
        take: 'Prendo io qualcosa',
        offered: (a: string) => `Proposta inviata: ${a}`,
        thanks: 'Grazie',
        thankWho: 'A chi dici grazie?',
        thanked: (p: string) => `Detto a ${p}`,
        close: 'Chiudi la settimana',
        list,
      }
    : {
        title: 'The week',
        doing: 'Doing',
        thinking: 'Thinking',
        much: { most: 'mostly', some: 'some', little: 'a little' },
        oneSide: 'This week the thinking was mostly in one place. Something to hand over?',
        shared: 'The week was shared well.',
        counts: 'Every part counts, the thinking too.',
        take: 'I’ll take something',
        offered: (a: string) => `You offered to look after ${a}`,
        thanks: 'Thank you',
        thankWho: 'Whom do you thank?',
        thanked: (p: string) => `Said to ${p}`,
        close: 'Close the week',
        list,
      }
}

type Words = ReturnType<typeof weekWords>
type Share = { person: Person; part: number }

/** The parts of each person, the largest first; nobody's part is left out. */
export function shares(h: Household, counts: Record<string, number>): Share[] {
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  if (!total) return []
  return h.people
    .filter((p) => counts[p.id])
    .map((p) => ({ person: p, part: counts[p.id] / total }))
    .sort((a, b) => b.part - a.part)
}

/** The parts in words, never in numbers: "mostly Ari, some Sam". */
export const inWords = (w: Words, parts: Share[]) =>
  w.list(
    parts.map(({ person, part }) => {
      const much = part >= 0.5 ? w.much.most : part >= 0.2 ? w.much.some : w.much.little
      return `${much} ${person.name}`
    }),
  )

/** One sentence about the home, never about a person. */
export function sentence(w: Words, doing: Share[], thinking: Share[], accounts: number) {
  const most = (parts: Share[]) => parts[0]?.part ?? 0
  if (accounts > 1 && most(thinking) >= 0.7) return w.oneSide
  if (most(doing) < 0.6 && most(thinking) < 0.6) return w.shared
  return w.counts
}

/** The room that weighed most this week and that someone else holds alone: the one this person can offer to take. */
export function heaviest(h: Household, week: Week, personId: string) {
  return h.areas
    .filter((a) => !a.passing && a.holderIds.length === 1 && a.holderIds[0] !== personId && week.rooms[a.id])
    .sort((a, b) => week.rooms[b.id] - week.rooms[a.id])[0]
}

function Shape({ label, parts, w }: { label: string; parts: Share[]; w: Words }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-soft">{label}</span>
      <div
        role="img"
        aria-label={`${label}: ${inWords(w, parts)}`}
        className="flex h-5 gap-0.5 overflow-hidden rounded-full"
      >
        {parts.map(({ person, part }) => (
          // The strong colour of each person, as their drawing has it: a pale one would not stand out from the card.
          <span key={person.id} style={{ flexGrow: part, background: `var(--on-${person.hue})` }} className="h-full" />
        ))}
      </div>
    </div>
  )
}

const key = 'family-week-closed'

/**
 * The week of the home at a glance, on each person's own phone: what was done and what was thought of, as shapes in the
 * colours of its people, without numbers or names written; one sentence about the home; a way to take something on, and
 * one to say thank you. Nothing has to be done, and it goes by itself.
 */
export default function WeekCard({ week }: { week: Week }) {
  const t = useMessages()
  const w = weekWords(t.lang)
  const say = useSay()
  const { act, household, personId } = useSession()
  const [closed, setClosed] = useState(() => {
    try {
      return localStorage.getItem(key) === week.from
    } catch {
      return false
    }
  })
  const [thanking, setThanking] = useState(false)
  const titleId = useId()
  const doing = shares(household, week.doing)
  const thinking = shares(household, week.thinking)
  if (closed || (!doing.length && !thinking.length)) return null
  const accounts = household.people.filter((p) => p.account)
  const room = heaviest(household, week, personId)
  const close = () => {
    setClosed(true)
    try {
      localStorage.setItem(key, week.from)
    } catch {
      /* closed until the page is */
    }
  }
  const everyone = [...new Map([...doing, ...thinking].map((s) => [s.person.id, s.person])).values()]
  return (
    <Card role="region" aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="-my-2 -mr-2 flex items-center justify-between gap-2">
        <h2 id={titleId} className="text-lg font-semibold">
          {w.title}
        </h2>
        <IconButton icon={X} label={w.close} onClick={close} />
      </div>
      <Shape label={w.doing} parts={doing} w={w} />
      <Shape label={w.thinking} parts={thinking} w={w} />
      <div aria-hidden className="flex flex-wrap gap-1">
        {everyone.map((p) => (
          <Face key={p.id} person={p} hidden />
        ))}
      </div>
      <p className="text-balance">{sentence(w, doing, thinking, accounts.length)}</p>
      <div className="flex flex-wrap gap-2">
        {room && (
          <Button
            onClick={() => {
              say(w.offered(room.name), act({ type: 'offer', area: room.id }))
              close()
            }}
          >
            {w.take}
          </Button>
        )}
        {accounts.length > 1 && (
          <Button kind="quiet" onClick={() => setThanking(true)}>
            {w.thanks}
          </Button>
        )}
      </div>
      {thanking && (
        <Sheet title={w.thankWho} onClose={() => setThanking(false)}>
          <FacePicker
            label={w.thankWho}
            people={accounts.filter((p) => p.id !== personId)}
            onPick={(id) => {
              const p = household.people.find((x) => x.id === id)
              if (p) say(w.thanked(p.name), act({ type: 'thank', person: p.id }))
              setThanking(false)
            }}
          />
        </Sheet>
      )}
    </Card>
  )
}
