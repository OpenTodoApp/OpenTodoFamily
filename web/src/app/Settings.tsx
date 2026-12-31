import { ChevronRight, Coffee, Heart } from 'lucide-react'
import { lazy, Suspense, useState, useSyncExternalStore, type ReactNode } from 'react'
import { mealtimes } from '../household/sections'
import { useMessages, type Lang } from '../i18n'
import { Button, Chips } from '../ui/controls'
import { CheckField } from '../ui/fields'
import { Away } from '../ui/Away'
import { Face } from '../ui/Face'
import { Segmented } from '../ui/Segmented'
import { useSay } from '../ui/Toast'
import { Card, CardList, Row, Section } from '../ui/layout'
import { showAtRest } from './AtRest'
import { Calendars } from './Calendars'
import { useSession } from './context'
import { HomeLook } from './HomeLook'
import { chooseLook, readLook, type Look } from './look'
import { PersonSheet } from './PersonSheet'
import { SectionsSheet } from './sections'
import { AppsInSettings } from './YourApps'
import { chooseStaysOn, readStaysOn } from './staysOn'
import { chooseTimeFormat, useTimeFormat } from './timeFormat'

const StarsSetting = lazy(() => import('./StarsSetting'))
const SchoolSetting = lazy(() => import('./SchoolSetting'))
const ScreenHome = lazy(() => import('./homes').then((m) => ({ default: m.ScreenHome })))
const HomesSetting = lazy(() => import('./homes').then((m) => ({ default: m.HomesSetting })))

const repo = 'https://github.com/OpenTodoApp/OpenTodoFamily'

export const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <Section title={title}>{children}</Section>
)

function Me({ email }: { email?: string }) {
  const t = useMessages()
  const { person, personId } = useSession()
  const [changing, setChanging] = useState(false)
  const me = person(personId)
  if (!me) return null
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setChanging(true)}
        className="flex items-center gap-4 rounded-card bg-card p-4 text-left"
      >
        <Face person={me} size="l" hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold break-words">{me.name}</span>
          {email && <span className="block break-all text-soft">{email}</span>}
          <span className="sr-only">{t.yourFace}</span>
        </span>
      </button>
      {changing && <PersonSheet person={me} onClose={() => setChanging(false)} />}
    </>
  )
}

/** Whether a device is one person's or everyone's. */
export function DeviceFor({ onChange }: { onChange: (shared: boolean) => void }) {
  const t = useMessages()
  const { shared } = useSession()
  return (
    <Group title={t.deviceFor}>
      <Chips
        label={t.deviceFor}
        value={shared ? 'home' : 'me'}
        options={[
          { value: 'me', label: t.forMe },
          { value: 'home', label: t.forHome },
        ]}
        onChange={(v) => (v === 'home') !== shared && onChange(v === 'home')}
      />
    </Group>
  )
}

/** What a shared tablet does when nobody touches it. A phone that is shared does nothing. */
function Resting() {
  const t = useMessages()
  const [on, setOn] = useState(readStaysOn)
  return (
    <div className="hidden wide:block">
      <Group title={t.atRest}>
        <Card className="flex flex-col gap-4">
          <CheckField
            label={t.staysOn}
            on={on}
            set={(next) => {
              chooseStaysOn(next)
              setOn(next)
            }}
          />
          <Button onClick={showAtRest} className="self-start">
            {t.showNow}
          </Button>
        </Card>
      </Group>
    </div>
  )
}

/** Which meals the home plans. */
function Meals() {
  const t = useMessages()
  const { household } = useSession()
  const [open, setOpen] = useState(false)
  if (household.missing.includes('meals')) return null
  return (
    <Group title={t.meals}>
      <CardList>
        <li>
          <Row
            compact
            opens
            onClick={() => setOpen(true)}
            title={household.mealtimes.map((m) => m.name).join(', ') || t.add}
            end={<ChevronRight aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />}
          />
        </li>
      </CardList>
      {open && <SectionsSheet list={mealtimes} onClose={() => setOpen(false)} />}
    </Group>
  )
}

/** The week at a glance, on or off for the whole home. */
function WeekCardSetting() {
  const t = useMessages()
  const say = useSay()
  const { act, household, shared, allowed } = useSession()
  if (shared || !allowed('people')) return null
  const w = {
    it: {
      title: 'La settimana, in un’occhiata',
      show: 'Mostra la settimana',
      hint: 'Domenica sera e lunedì, in Oggi: com’è stata divisa, senza numeri.',
      week: 'La settimana',
    },
    de: {
      title: 'Die Woche auf einen Blick',
      show: 'Die Woche zeigen',
      hint: 'Am Sonntagabend und Montag, in Heute: wie sie geteilt war, ohne Zahlen.',
      week: 'Die Woche',
    },
    en: {
      title: 'The week at a glance',
      show: 'Show the week',
      hint: 'On Sunday evening and Monday, in Today: how it was shared, without numbers.',
      week: 'The week',
    },
  }[t.lang]
  return (
    <Group title={w.title}>
      <CheckField
        label={w.show}
        hint={w.hint}
        on={!household.weekCardOff}
        set={(on) => say(t.changed(w.week), act({ type: 'setWeekCard', on }))}
      />
    </Group>
  )
}

const onHash = (changed: () => void) => {
  addEventListener('hashchange', changed)
  return () => removeEventListener('hashchange', changed)
}

/** Three pages, each one column: you and this device, the home, and about. The same in the demo and in a home, which
 * fills in what only it has. */
export function Settings({
  lang,
  setLang,
  email,
  deviceFor,
  openTodo,
  mealie,
  notifications,
  devices,
  signOut,
  join,
  until,
}: {
  /** When a helper's link ends. */
  until?: number
  lang: Lang
  setLang: (lang: Lang) => void
  email?: string
  deviceFor: ReactNode
  openTodo?: ReactNode
  /** The home's Mealie, where there is a server to reach it. */
  mealie?: ReactNode
  notifications?: ReactNode
  devices?: ReactNode
  signOut?: ReactNode
  /** The home's address as a QR code, for another phone. */
  join?: ReactNode
}) {
  const t = useMessages()
  const { shared, helper, person, personId, allowed, household } = useSession()
  const [look, setLook] = useState(readLook)
  const timeFormat = useTimeFormat()
  const page = useSyncExternalStore(onHash, () => location.hash.split('/')[2])
  const pages = {
    it: { me: 'Io', screen: 'Schermo', home: 'La casa' },
    de: { me: 'Ich', screen: 'Bildschirm', home: 'Zuhause' },
    en: { me: 'Me', screen: 'This screen', home: 'The home' },
  }[t.lang]
  const language = (
    <Group title={t.language}>
      <Chips
        label={t.language}
        value={lang}
        options={[
          { value: 'it', label: 'Italiano' },
          { value: 'en', label: 'English' },
          { value: 'de', label: 'Deutsch' },
        ]}
        onChange={setLang}
      />
    </Group>
  )
  const time = (
    <Group title={t.timeFormat}>
      <Chips
        label={t.timeFormat}
        value={timeFormat}
        options={[
          { value: '24h', label: t.timeFormats['24h'] },
          { value: '12h', label: t.timeFormats['12h'] },
        ]}
        onChange={chooseTimeFormat}
      />
    </Group>
  )
  if (helper)
    return (
      <div className="flex max-w-2xl flex-col gap-8">
        <p className="text-lg">{t.helperHello(person(personId)?.name ?? '', until)}</p>
        {language}
        {time}
        {signOut}
      </div>
    )
  const now = page === 'home' || page === 'about' ? page : 'me'
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <Segmented
        label={t.settings}
        current={now}
        views={[
          { value: 'me', href: '#/settings', text: shared ? pages.screen : pages.me },
          { value: 'home', href: '#/settings/home', text: pages.home },
          { value: 'about', href: '#/settings/about', text: t.about },
        ]}
      />
      {now === 'me' && (
        <>
          {!shared && <Me email={email} />}
          <AppsInSettings />
          {language}
          {time}
          <Group title={t.look}>
            <Chips
              label={t.look}
              value={look}
              options={(Object.keys(t.looks) as Look[]).map((l) => ({ value: l, label: t.looks[l] }))}
              onChange={(l) => {
                chooseLook(l)
                setLook(l)
              }}
            />
          </Group>
          {deviceFor}
          {shared && household.homes && (
            <Suspense>
              <ScreenHome />
            </Suspense>
          )}
          {shared && <Resting />}
          {notifications}
          {devices}
          {signOut}
        </>
      )}
      {now === 'home' && (
        <>
          <HomeLook />
          {join}
          <Meals />
          {mealie}
          <Calendars />
          <WeekCardSetting />
          <Suspense>
            <StarsSetting />
            <SchoolSetting />
          </Suspense>
          {!shared && allowed('people') && !household.missing.includes('people') && (
            <Suspense>
              <HomesSetting />
            </Suspense>
          )}
          {!shared && openTodo && <Group title="OpenTodo">{openTodo}</Group>}
        </>
      )}
      {now === 'about' && <About />}
    </div>
  )
}

function About() {
  const t = useMessages()
  const button = 'flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-2 font-medium active:opacity-80'
  return (
    <>
      <Group title={t.about}>
        <CardList>
          <li>
            <Row compact title={t.version} end={<span className="text-soft">{__APP_VERSION__}</span>} />
          </li>
          {[
            [t.guide, 'https://family.open-todo.app/docs/'],
            [t.report, `${repo}/issues`],
            [t.source, repo],
            ['Discord', 'https://discord.gg/mmSsuCRduD'],
            ['family.open-todo.app', 'https://family.open-todo.app'],
          ].map(([label, href]) => (
            <li key={label}>
              <Away href={href}>{label}</Away>
            </li>
          ))}
        </CardList>
      </Group>
      <Group title={t.support}>
        <div className="grid gap-2 sm:grid-cols-2">
          <Away href="https://buymeacoffee.com/pixari" className={`bg-coffee text-on-coffee ${button}`}>
            <Coffee aria-hidden className="size-5" strokeWidth={1.75} />
            {t.coffee}
          </Away>
          <Away href="https://github.com/sponsors/pixari" className={`border border-line bg-card ${button}`}>
            <Heart aria-hidden className="size-5" strokeWidth={1.75} />
            {t.sponsor}
          </Away>
        </div>
        <p className="px-1 text-sm text-soft">{t.thanks}</p>
      </Group>
    </>
  )
}
