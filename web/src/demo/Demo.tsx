import { useMemo, useState } from 'react'
import { App } from '../app/App'
import { DeviceFor, Settings } from '../app/Settings'
import { dayOf } from '../household/days'
import { browserStore } from '../household/store'
import type { Household } from '../household/types'
import { browserLang, catalogues, MessagesContext, type Lang } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { FacePicker } from '../ui/Face'
import { firstPerson, offered, samples, type SampleId } from './samples'

interface Choice {
  sample: SampleId
  as: string
  shared: boolean
  lang: Lang
}

const choiceKey = 'family-demo-choice'
const homeKey = (c: Choice) => `family-demo-2-${c.sample}-${c.lang}`

/** Storage may be full, switched off or hold something old; the demo works without it. */
const read = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* kept in memory only */
  }
}

function firstChoice(): Choice {
  const saved = (read(choiceKey) ?? {}) as Partial<Choice>
  const asked = new URLSearchParams(location.search)
  const pick = asked.get('sample') ?? saved.sample ?? ''
  const sample = (Object.hasOwn(samples, pick) ? pick : offered[0]) as SampleId
  const langAsked = asked.get('lang') ?? saved.lang ?? ''
  const people = samples[sample](dayOf(new Date()), 'en').people
  const as = [asked.get('as'), saved.as, firstPerson[sample]].find((id) => people.some((p) => p.id === id))!
  return {
    sample,
    as,
    shared: asked.has('shared') ? asked.get('shared') === '1' : saved.shared === true,
    lang: Object.hasOwn(catalogues, langAsked) ? (langAsked as Lang) : browserLang(),
  }
}

/** The household as this visitor left it today, or a new one. */
function openStore(choice: Choice, anew: boolean) {
  const key = homeKey(choice)
  const today = dayOf(new Date())
  const saved = anew ? null : (read(key) as { day: string; household: Household } | null)
  const household = saved?.day === today ? saved.household : samples[choice.sample](today, choice.lang)
  const save = (h: Household) => write(key, { day: today, household: h })
  save(household)
  return browserStore(household, save)
}

export function Demo() {
  const [choice, setChoice] = useState(firstChoice)
  const [round, setRound] = useState(0)
  const [open, setOpen] = useState(false)
  const { sample, lang } = choice
  const store = useMemo(() => openStore({ sample, lang } as Choice, round > 0), [sample, lang, round])
  const t = catalogues[lang]

  const choose = (change: Partial<Choice>) => {
    const next = { ...choice, ...change }
    if (change.sample) next.as = firstPerson[change.sample]
    write(choiceKey, next)
    if (location.search) history.replaceState(null, '', location.pathname + location.hash)
    setRound(0)
    setChoice(next)
  }
  const [today] = useState(() => dayOf(new Date()))

  return (
    <>
      <App
        key={`${sample} ${lang} ${round}`}
        store={store}
        personId={choice.as}
        shared={choice.shared}
        lang={lang}
        settings={
          <Settings
            lang={lang}
            setLang={(l) => choose({ lang: l })}
            deviceFor={<DeviceFor onChange={(shared) => choose({ shared })} />}
            openTodo={<p className="rounded-card bg-card p-4">{t.door.inDemo}</p>}
          />
        }
        banner={
          <aside
            aria-label={t.demoTitle}
            className="flex items-center justify-center gap-1 border-b border-line px-4 text-sm text-soft"
          >
            <p className="py-1">{t.demoLine}</p>
            <Button kind="quiet" onClick={() => setOpen(true)} className="shrink-0">
              {t.demoOpen}
            </Button>
          </aside>
        }
      />
      {open && (
        <MessagesContext value={t}>
          <Sheet title={t.demoTitle} onClose={() => setOpen(false)}>
            <div>
              <h3 className="mb-2 text-sm font-medium text-soft">{t.demoHome}</h3>
              <Chips
                label={t.demoHome}
                value={sample}
                options={offered.map((id) => ({ value: id, label: samples[id](today, lang).name }))}
                onChange={(id) => choose({ sample: id })}
              />
            </div>
            <div>
              <h3 className="mb-1 text-sm font-medium text-soft">{t.demoAs}</h3>
              <FacePicker
                label={t.demoAs}
                people={store.get().people}
                chosen={choice.as}
                onPick={(id) => id && choose({ as: id })}
              />
            </div>
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                checked={choice.shared}
                onChange={(e) => choose({ shared: e.target.checked })}
                className="size-6 accent-(--act)"
              />
              {t.demoShared}
            </label>
            <div>
              <h3 className="mb-2 text-sm font-medium text-soft">{t.demoLang}</h3>
              <Chips
                label={t.demoLang}
                value={lang}
                options={[
                  { value: 'it', label: 'Italiano' },
                  { value: 'en', label: 'English' },
                ]}
                onChange={(l) => choose({ lang: l })}
              />
            </div>
            <Button
              onClick={() => {
                setRound((r) => r + 1)
                setOpen(false)
              }}
            >
              {t.demoAgain}
            </Button>
          </Sheet>
        </MessagesContext>
      )}
    </>
  )
}
