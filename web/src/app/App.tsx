import {
  ArrowLeft,
  BrushCleaning,
  CalendarDays,
  CloudOff,
  CookingPot,
  House,
  ListChecks,
  Plus,
  Settings,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { flushSync } from 'react-dom'
import { dayOf } from '../household/days'
import type { Kind } from '../household/sentence'
import type { HouseholdStore } from '../household/store'
import type { Places } from '../live/shell'
import type { Surface } from './surface'
import { useMessages } from '../i18n'
import { IconButton } from '../ui/controls'
import { Face } from '../ui/Face'
import { ToastArea } from '../ui/Toast'
import { showColour } from './colour'
import { SessionContext, useMayAdd, useSession, type WithServer } from './context'
import { Outside } from './LitHouse'
import { useMood } from './mood'
import { Today } from './Today'

const weekday = (day: string, lang: string) =>
  new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' }).format(new Date(day))

/** The app opens on Today; the other screens come right after it, so that a tap finds them there. */
const others = {
  lists: () => import('./Lists').then((m) => ({ default: m.Lists })),
  calendar: () => import('./Calendar'),
  cleaning: () => import('./Cleaning').then((m) => ({ default: m.Cleaning })),
  meals: () => import('./Meals').then((m) => ({ default: m.Meals })),
  home: () => import('./Home').then((m) => ({ default: m.Home })),
  add: () => import('./AddSheet'),
  chore: () => import('./ChoreForm').then((m) => ({ default: m.ChoreForm })),
  open: () => import('./ChoreSheet'),
  meal: () => import('./MealSheet'),
  days: () => import('./Days'),
  one: () => import('./One'),
  plan: () => import('./Plan'),
  date: () => import('./DateSheet'),
  appointment: () => import('./AppointmentSheet'),
}
const screens = {
  today: Today,
  calendar: lazy(others.calendar),
  lists: lazy(others.lists),
  cleaning: lazy(others.cleaning),
  meals: lazy(others.meals),
  home: lazy(others.home),
}
const AddSheet = lazy(others.add)
/** It comes with the calendar: a tap before the calendar is there would be lost. */
const NewAppointment = lazy(() => others.calendar().then((m) => ({ default: m.NewAppointment })))
const AtRest = lazy(() => import('./AtRest').then((m) => ({ default: m.AtRest })))
const AppsInRail = lazy(() => import('./YourApps').then((m) => ({ default: m.AppsInRail })))
type Screen = keyof typeof screens
/** Those with a place in the bar. The cleaning opens from Home. */
const barred: Screen[] = ['today', 'calendar', 'lists', 'meals', 'home']
/** Someone who helps now and then, with a link: the chores and lists of the day. */
const forHelpers: Screen[] = ['today', 'lists']
/** Settings are rare: they open from the face at the top, not from the bar. */
type Place = Screen | 'settings'
const icons: Record<Screen, LucideIcon> = {
  today: Sun,
  calendar: CalendarDays,
  lists: ListChecks,
  cleaning: BrushCleaning,
  meals: CookingPot,
  home: House,
}

/** What stands on the hill behind the title. */
const things: Partial<Record<Place, string>> = {
  calendar: 'event-day',
  lists: 'chore-shopping-cart',
  meals: 'chore-chef-hat',
  cleaning: 'chore-brush-cleaning',
}

/** `#/lists/<id>`: the screen, and what is open on it. */
const here = (): { screen: Place; at?: string } => {
  const [name, at] = location.hash.replace(/^#\/?/, '').split('/')
  return { screen: name === 'settings' || Object.hasOwn(screens, name) ? (name as Place) : 'today', at }
}

/** An icon saved to the home screen opens the page it was saved from. One that is open already stays what it is. */
function useIcon(screen: Place, at: string | undefined, name: string) {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel=manifest]')
    if (!link || matchMedia('(display-mode: standalone)').matches) return
    const start = screen === 'settings' || (screen === 'today' && !at)
    const page = `?${new URLSearchParams({ at: at ? `${screen}/${at}` : screen, name })}`
    link.href = link.href.replace(/\?.*/, '') + (start ? '' : page)
  }, [screen, at, name])
}

function useScreen() {
  const [place, setPlace] = useState(here)
  useEffect(() => {
    const go = () => {
      setPlace(here())
      scrollTo(0, 0)
    }
    const follow = () =>
      'startViewTransition' in document && matchMedia('(prefers-reduced-motion: no-preference)').matches
        ? document.startViewTransition(() => flushSync(go))
        : go()
    addEventListener('hashchange', follow)
    return () => removeEventListener('hashchange', follow)
  }, [])
  return place
}

/** The current day, also on a tablet that nobody reloads for weeks. */
function useToday() {
  const [today, setToday] = useState(() => dayOf(new Date()))
  useEffect(() => {
    const look = () => setToday(dayOf(new Date()))
    const timer = setInterval(look, 30_000)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [])
  return today
}

const barFrame =
  'pointer-events-none fixed inset-x-0 bottom-0 *:pointer-events-auto flex gap-2 bg-linear-to-t from-page from-40% px-[max(1rem,50%-20rem)] pt-8 pb-[calc(0.5rem+env(safe-area-inset-bottom))]'
const railFrame =
  'wide:inset-y-0 wide:right-auto wide:w-28 wide:bg-none wide:pt-0 wide:flex-col wide:gap-6 wide:border-r wide:border-line wide:px-3 wide:pb-0'

/** Below, beside the places: on every screen, so that they never move. */
function NewThing({ kind }: { kind?: Kind }) {
  const t = useMessages()
  const [adding, setAdding] = useState(false)
  const may = useMayAdd()
  if (!may.length) return null
  return (
    <>
      <IconButton
        icon={Plus}
        label={t.addAnything}
        kind="main"
        size="l"
        onClick={() => setAdding(true)}
        className="self-center"
      />
      {adding && (
        <Suspense>
          <AddSheet start={may.find((k) => k === kind)} onClose={() => setAdding(false)} />
        </Suspense>
      )}
    </>
  )
}

/**
 * The app draws the bar and the + beside it (OpenTodo's floating bar): it is told the places, the open one and whether
 * + is there, and a tap on + comes back as the intent `newChore`.
 */
function ToApp({
  onPlaces,
  places,
  current,
  add,
}: {
  onPlaces: (places: Places | null) => void
  places: Screen[]
  current: Screen | null
  add: boolean
}) {
  const t = useMessages()
  const { household } = useSession()
  const [adding, setAdding] = useState(false)
  const anything = !!useMayAdd().length && add
  const appointments = current === 'calendar' && !household.missing.includes('people')
  const plus = anything ? t.addAnything : appointments ? t.newAppointment : undefined
  useEffect(() => {
    onPlaces({ places: places.map((s) => ({ id: s, label: t[s] })), current, add: plus })
  }, [onPlaces, places, t, current, plus])
  useEffect(() => {
    if (!anything) return
    const hear = (e: Event) => {
      if ((e as CustomEvent<{ kind?: string }>).detail?.kind === 'newChore') setAdding(true)
    }
    addEventListener('family-intent', hear)
    return () => removeEventListener('family-intent', hear)
  }, [anything])
  return (
    adding && (
      <Suspense>
        <AddSheet onClose={() => setAdding(false)} />
      </Suspense>
    )
  )
}

/** Who is using this, and the way to the settings. A shared screen is nobody's. */
function ToSettings() {
  const t = useMessages()
  const { person, personId, shared } = useSession()
  const me = shared ? undefined : person(personId)
  const moodOf = useMood()
  return (
    <a
      href="#/settings"
      aria-label={me ? t.settingsOf(me.name) : t.settings}
      className="-mt-1 grid size-11 shrink-0 place-items-center rounded-full text-soft"
    >
      {me ? (
        <Face person={me} size="m" mood={moodOf(me.id)} hidden />
      ) : (
        <Settings aria-hidden className="size-6" strokeWidth={1.75} />
      )}
    </a>
  )
}

export interface AppProps extends WithServer {
  store: HouseholdStore
  personId: string
  shared: boolean
  helper?: boolean
  /** One line above everything. */
  banner?: ReactNode
  /** The settings screen. */
  settings: ReactNode
  repair?: () => void
  /** The app on a phone draws the bar itself: it is told the places, and the + moves to the top of Today. */
  onPlaces?: (places: Places | null) => void
  surface?: Surface
}

export function App({
  store,
  personId,
  shared,
  helper,
  banner,
  settings,
  repair,
  helpers,
  share,
  admit,
  invite,
  addCalendar,
  toMealie,
  weekOfMeals,
  eventsFrom,
  apps,
  onPlaces,
  surface,
}: AppProps) {
  const t = useMessages()
  const { screen, at } = useScreen()
  const today = useToday()
  const session = useMemo(
    () => ({
      store,
      personId,
      shared,
      helper,
      today,
      repair,
      helpers,
      share,
      admit,
      invite,
      addCalendar,
      toMealie,
      weekOfMeals,
      eventsFrom,
      apps,
      surface,
    }),
    [
      store,
      personId,
      shared,
      helper,
      today,
      repair,
      helpers,
      share,
      admit,
      invite,
      addCalendar,
      toMealie,
      weekOfMeals,
      eventsFrom,
      apps,
      surface,
    ],
  )
  const fresh = useSyncExternalStore(store.subscribe, store.fresh)
  const waits = useSyncExternalStore(store.subscribe, store.waits)
  const { colour, picture: chosen, plain } = useSyncExternalStore(store.subscribe, store.get)
  /** A picture that could not be loaded. */
  const [lost, setLost] = useState<string>()
  const picture = !plain && chosen !== lost && chosen
  useLayoutEffect(() => showColour(colour), [colour])
  useLayoutEffect(() => {
    document.documentElement.lang = t.lang
    document.documentElement.toggleAttribute('data-shared', shared)
  }, [t.lang, shared])
  useEffect(() => {
    for (const load of Object.values(others)) void load().catch(() => {}) // asked for again when it is opened
  }, [])
  const days = screen === 'today' && at === 'days'
  useIcon(screen, at, days ? t.later : t[screen])
  const ofToday = screen === 'today' && !days
  /** The house of Today; a home with a picture of its own has that instead, everywhere, and a plain one nothing. */
  const house = ofToday && !picture
  const Current = screen === 'settings' ? undefined : screens[screen]
  /** The place in the bar that this screen belongs to. */
  const place = screen === 'cleaning' ? 'home' : screen
  const places = useMemo(() => barred.filter((s) => !helper || forHelpers.includes(s)), [helper])
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-bar', !!onPlaces)
    return () => onPlaces?.(null) // signed out: no places
  }, [onPlaces])
  return (
    <SessionContext value={session}>
      <ToastArea onRefusal={store.onRefusal}>
        <div className="wide:pl-28">
          {banner}
          {!fresh && (
            <p role="status" className="flex items-center justify-center gap-2 px-4 pt-3 text-sm text-soft">
              <CloudOff aria-hidden className="size-4" strokeWidth={1.75} />
              {waits ? t.waits : t.stale}
            </p>
          )}
          <div className="relative" data-living>
            {!picture && !plain && (
              <Outside thing={ofToday ? undefined : (things[screen] ?? false)} tall={screen === 'home'} />
            )}
            {picture && (
              <img
                src={picture}
                alt=""
                onError={() => setLost(picture)}
                className="home-picture absolute inset-x-0 top-0 h-42 w-full object-cover"
              />
            )}
            <main
              className={`relative mx-auto px-5 pt-5 pb-[calc(8rem+env(safe-area-inset-bottom))] wide:pb-24 barred:pb-[calc(3rem+env(safe-area-inset-bottom))] ${shared ? '' : `max-w-2xl lg:px-8 lg:pt-8 ${screen === 'calendar' ? 'lg:max-w-7xl' : 'lg:max-w-5xl'}`}`}
            >
              <header
                className={`mb-5 flex items-start justify-between gap-3 ${plain ? '' : picture ? 'pt-14 [--soft:var(--ink)]' : `over-house ${house ? 'min-h-33 wide:min-h-[180px]' : 'min-h-16 wide:min-h-22'}`}`}
              >
                {(days || screen === 'cleaning') && (
                  <IconButton
                    icon={ArrowLeft}
                    label={days ? t.backToToday : t.home}
                    href={days ? '#/today' : '#/home'}
                    iconSize="l"
                    className="-mt-1 -mr-2 -ml-3"
                  />
                )}
                <div className="min-w-0 flex-1 wide:flex wide:items-baseline wide:gap-4">
                  {ofToday ? (
                    <h1 className="font-display text-[clamp(2rem,10.5vw,2.625rem)] leading-none font-bold tracking-tight">
                      <span className="sr-only">{t.today}, </span>
                      <span className="inline-block first-letter:uppercase">{weekday(today, t.lang)}</span>
                    </h1>
                  ) : (
                    <h1 className="font-display text-4xl leading-none font-bold tracking-tight">
                      {days ? t.later : t[screen]}
                    </h1>
                  )}
                  {ofToday && <p className="mt-1.5 font-medium">{t.dayMonth(today)}</p>}
                </div>
                <div className="flex shrink-0 gap-1">
                  {/* The next days are in Calendar, which a helper does not have. */}
                  {ofToday && helper && (
                    <IconButton
                      icon={CalendarDays}
                      label={t.later}
                      href="#/today/days"
                      iconSize="l"
                      className="-mt-1"
                    />
                  )}
                  {screen !== 'settings' && <ToSettings />}
                </div>
              </header>
              <Suspense>{Current ? <Current key={`${personId} ${shared}`} at={at} /> : settings}</Suspense>
            </main>
          </div>
        </div>
        {onPlaces && (
          <ToApp
            onPlaces={onPlaces}
            places={places}
            current={place === 'settings' ? null : place}
            add={screen === 'today' && !days}
          />
        )}
        {!onPlaces && (
          <div className={`bar ${barFrame} ${railFrame}`}>
            {/* As much room above the places as below, where the other apps are: the places stay in the middle. */}
            <div className="hidden wide:block wide:flex-1" />
            <nav
              aria-label={t.nav}
              className="flex-1 rounded-full border border-line bg-card p-1 shadow-lg wide:flex-none wide:rounded-none wide:border-0 wide:bg-transparent wide:p-0 wide:shadow-none"
            >
              <ul className="flex wide:flex-col wide:gap-2">
                {places.map((s) => {
                  const Icon = icons[s]
                  return (
                    <li key={s} className="flex-auto">
                      <a
                        href={`#/${s}`}
                        aria-current={s === screen ? 'page' : s === place ? 'true' : undefined}
                        className="flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-medium text-soft max-[22rem]:text-[0.625rem] wide:rounded-3xl aria-[current]:bg-tint aria-[current]:text-link"
                      >
                        <Icon aria-hidden className="size-5.5" strokeWidth={1.75} />
                        {t[s]}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </nav>
            <div className="empty:hidden wide:empty:block wide:h-16 wide:self-center">
              {screen === 'calendar' ? (
                <Suspense>
                  <NewAppointment />
                </Suspense>
              ) : (
                <NewThing kind={screen === 'meals' ? 'meal' : screen === 'lists' && !at ? 'shopping' : undefined} />
              )}
            </div>
            <div className="hidden wide:flex wide:flex-1 wide:flex-col wide:justify-end wide:pb-4">
              {!!apps?.length && (
                <Suspense>
                  <AppsInRail />
                </Suspense>
              )}
            </div>
          </div>
        )}
        {shared && (
          <Suspense>
            <AtRest />
          </Suspense>
        )}
      </ToastArea>
    </SessionContext>
  )
}
