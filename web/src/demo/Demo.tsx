import { lazy, startTransition, useEffect, useMemo, useState } from 'react'
import { App } from '../app/App'
import { barOfApp, surfaceOfApp } from '../live/shell'
import type { ToMealie } from '../app/context'
import { dayOf } from '../household/days'
import { browserStore } from '../household/store'
import type { Household } from '../household/types'
import { browserLang, isLang, MessagesContext, useLanguage, type Lang } from '../i18n'
import { ExternalLink } from 'lucide-react'
import { Button, Chips, Sheet } from '../ui/controls'
import { FacePicker } from '../ui/Face'
import { firstPerson, offered, samples, type SampleId } from './samples'
import { labelClass } from '../ui/layout'

const loadSettings = () => import('./DemoSettings')
const DemoSettings = lazy(loadSettings)
const toMealie: ToMealie = async (lines) => (await import('./mealie')).toMealie(lines)

interface Choice {
  sample: SampleId
  as: string
  shared: boolean
  lang: Lang
}

const choiceKey = 'family-demo-choice'
const homeKey = (c: Choice) => `family-demo-10-${c.sample}-${c.lang}`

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
    lang: isLang(langAsked) ? langAsked : browserLang(),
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
  const t = useLanguage(lang)
  useEffect(() => void loadSettings().catch(() => {}), [])

  const choose = (change: Partial<Choice>) => {
    const next = { ...choice, ...change }
    if (change.sample) next.as = firstPerson[change.sample]
    write(choiceKey, next)
    if (location.search) history.replaceState(null, '', location.pathname + location.hash)
    startTransition(() => {
      setRound(0)
      setChoice(next)
    })
  }
  const [today] = useState(() => dayOf(new Date()))

  return (
    <MessagesContext value={t}>
      <App
        key={`${sample} ${lang} ${round}`}
        store={store}
        personId={choice.as}
        shared={choice.shared}
        // In the app, the demo is drawn as a real home is: its bar, Today and Shopping.
        onPlaces={barOfApp()}
        surface={surfaceOfApp()}
        toMealie={toMealie}
        settings={
          <DemoSettings
            lang={lang}
            setLang={(l) => choose({ lang: l })}
            onShared={(shared) => choose({ shared })}
            home={store}
          />
        }
        // Store screenshots (`?shot`) leave out the line that says this is a demo.
        banner={
          !location.search.includes('shot') && (
            <aside
              aria-label={t.demoTitle}
              className="flex items-center justify-center flex-wrap gap-x-1 border-b border-line px-3 text-sm text-soft"
            >
              {/* A phone has no room for the sentence beside the two buttons. */}
              <p className="py-1">
                <span className="md:hidden">{t.demoTitle}</span>
                <span className="hidden md:inline">{t.demoLine}</span>
              </p>
              <Button kind="quiet" onClick={() => setOpen(true)} className="shrink-0 px-3!">
                {t.demoOpen}
              </Button>
              <a
                href="https://family.open-todo.app"
                target="_blank"
                rel="noopener noreferrer"
                className="my-1 flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-line bg-card px-3 font-medium text-ink"
              >
                family.open-todo.app
                <ExternalLink aria-hidden className="size-4 text-soft" strokeWidth={1.75} />
              </a>
            </aside>
          )
        }
      />
      {open && (
        <Sheet title={t.demoTitle} onClose={() => setOpen(false)}>
          <div>
            <h3 className={`mb-2 ${labelClass}`}>{t.demoHome}</h3>
            <Chips
              label={t.demoHome}
              value={sample}
              options={offered.map((id) => ({ value: id, label: samples[id](today, lang).name }))}
              onChange={(id) => choose({ sample: id })}
            />
          </div>
          <div>
            <h3 className={`mb-1 ${labelClass}`}>{t.demoAs}</h3>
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
            <h3 className={`mb-2 ${labelClass}`}>{t.demoLang}</h3>
            <Chips
              label={t.demoLang}
              value={lang}
              options={[
                { value: 'it', label: 'Italiano' },
                { value: 'en', label: 'English' },
                { value: 'de', label: 'Deutsch' },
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
      )}
    </MessagesContext>
  )
}
