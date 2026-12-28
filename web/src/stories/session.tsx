import type { Decorator } from '@storybook/react-vite'
import { useMemo, type ReactNode } from 'react'
import { App } from '../app/App'
import { SessionContext, type Session } from '../app/context'
import { firstPerson, samples, type SampleId } from '../demo/samples'
import { dayOf } from '../household/days'
import type { Colour } from '../household/home'
import { browserStore } from '../household/store'
import type { Household } from '../household/types'
import type { Lang } from '../i18n'
import type { FamilyApp } from '../live/api'
import { ToastArea } from '../ui/Toast'
import { FROZEN_ISO } from './clock'

/** The day of every story. */
const today = dayOf(new Date(FROZEN_ISO))
import DemoSettings from '../demo/DemoSettings'

/** What a story can ask of the home it shows: `parameters.home`. */
export interface HomeParameters {
  sample?: SampleId
  /** Who uses the device; the sample's first person when missing. */
  as?: string
  /** Changes the sample before it is shown. */
  change?: (h: Household) => Household
  colour?: Colour
  /** The person's other apps of the family. */
  apps?: FamilyApp[]
}

/** A home of the demo, kept in memory: what a story changes is gone when it is shown again. */
export function storyStore(lang: Lang, { sample = 'generations', change = (h) => h, colour }: HomeParameters = {}) {
  const household = change(samples[sample](today, lang))
  return browserStore(colour ? { ...household, colour } : household, () => {})
}

function WithSession({
  lang,
  home,
  shared,
  children,
}: {
  lang: Lang
  home: HomeParameters
  shared: boolean
  children: ReactNode
}) {
  const store = useMemo(() => storyStore(lang, home), [lang, home])
  const session = useMemo<Session>(
    () => ({ store, personId: home.as ?? firstPerson[home.sample ?? 'generations'], shared, today }),
    [store, home, shared],
  )
  return (
    <SessionContext value={session}>
      <ToastArea onRefusal={store.onRefusal}>{children}</ToastArea>
    </SessionContext>
  )
}

/** For a part of a screen that reads the home: a session with a home of the demo around it. */
export const withSession: Decorator = (Story, { globals, parameters }) => (
  <WithSession
    lang={(globals.locale as Lang) ?? 'en'}
    home={(parameters.home as HomeParameters) ?? {}}
    shared={globals.shared === 'shared'}
  >
    <Story />
  </WithSession>
)

/** A whole screen of the app, as `#/<at>` opens it. */
export function Screen({
  at,
  lang,
  home = {},
  shared = false,
}: {
  at: string
  lang: Lang
  home?: HomeParameters
  shared?: boolean
}) {
  const store = useMemo(() => {
    history.replaceState(null, '', `#/${at}`)
    return storyStore(lang, home)
  }, [at, lang, home])
  return (
    <App
      key={`${at} ${lang} ${shared}`}
      store={store}
      personId={home.as ?? firstPerson[home.sample ?? 'generations']}
      shared={shared}
      apps={home.apps}
      settings={<DemoSettings lang={lang} setLang={() => {}} onShared={() => {}} home={store} />}
    />
  )
}
