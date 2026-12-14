import { CloudOff, CookingPot, House, ListChecks, Plus, Settings, Sun, type LucideIcon } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { dayOf } from '../household/days'
import type { HouseholdStore } from '../household/store'
import { catalogues, MessagesContext, useMessages, type Lang } from '../i18n'
import { Face } from '../ui/Face'
import { ToastArea } from '../ui/Toast'
import { ChoreForm } from './ChoreForm'
import { SessionContext, useSession, type WithServer } from './context'
import { Meals } from './Meals'
import { Home } from './Home'
import { Lists } from './Lists'
import { Today } from './Today'

const screens = { today: Today, lists: Lists, meals: Meals, home: Home }
type Screen = keyof typeof screens
/** Settings are rare: they open from the face at the top, not from the bar. */
type Place = Screen | 'settings'
const icons: Record<Screen, LucideIcon> = { today: Sun, lists: ListChecks, meals: CookingPot, home: House }

/** `#/lists/<id>`: the screen, and what is open on it. */
const here = (): { screen: Place; at?: string } => {
  const [name, at] = location.hash.replace(/^#\/?/, '').split('/')
  return { screen: name === 'settings' || Object.hasOwn(screens, name) ? (name as Place) : 'today', at }
}

function useScreen() {
  const [place, setPlace] = useState(here)
  useEffect(() => {
    const follow = () => {
      setPlace(here())
      scrollTo(0, 0)
    }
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
  'pointer-events-none fixed inset-x-0 bottom-0 mx-auto *:pointer-events-auto flex max-w-2xl gap-2 px-4 pb-[calc(0.5rem+env(safe-area-inset-bottom))]'
const railFrame =
  'wide:inset-y-0 wide:right-auto wide:mx-0 wide:w-28 wide:flex-col wide:justify-center wide:gap-6 wide:border-r wide:border-line wide:px-3 wide:pb-0'

function NewChore() {
  const t = useMessages()
  const { allowed } = useSession()
  const [adding, setAdding] = useState(false)
  if (!allowed('chores')) return null
  return (
    <>
      <button
        type="button"
        aria-label={t.newChore}
        onClick={() => setAdding(true)}
        className="grid size-16 shrink-0 place-items-center self-center rounded-full bg-act text-on-act shadow-lg"
      >
        <Plus aria-hidden className="size-6" strokeWidth={1.75} />
      </button>
      {adding && <ChoreForm onClose={() => setAdding(false)} />}
    </>
  )
}

/** Who is using this, and the way to the settings. A shared screen is nobody's. */
function ToSettings() {
  const t = useMessages()
  const { person, personId, shared } = useSession()
  const me = shared ? undefined : person(personId)
  return (
    <a
      href="#/settings"
      aria-label={me ? t.settingsOf(me.name) : t.settings}
      className="-mt-1 grid size-11 shrink-0 place-items-center rounded-full text-soft"
    >
      {me ? <Face person={me} size="m" hidden /> : <Settings aria-hidden className="size-6" strokeWidth={1.75} />}
    </a>
  )
}

export interface AppProps extends WithServer {
  store: HouseholdStore
  personId: string
  shared: boolean
  lang: Lang
  /** One line above everything. */
  banner?: ReactNode
  /** The settings screen. */
  settings: ReactNode
  repair?: () => void
}

export function App({
  store,
  personId,
  shared,
  lang,
  banner,
  settings,
  repair,
  share,
  admit,
  invite,
  addCalendar,
  weekOfMeals,
}: AppProps) {
  const t = catalogues[lang]
  const { screen, at } = useScreen()
  const today = useToday()
  const session = useMemo(
    () => ({ store, personId, shared, today, repair, share, admit, invite, addCalendar, weekOfMeals }),
    [store, personId, shared, today, repair, share, admit, invite, addCalendar, weekOfMeals],
  )
  const fresh = useSyncExternalStore(store.subscribe, store.fresh)
  const waits = useSyncExternalStore(store.subscribe, store.waits)
  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.toggleAttribute('data-shared', shared)
  }, [lang, shared])
  const Current = screen === 'settings' ? undefined : screens[screen]
  return (
    <MessagesContext value={t}>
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
            <main
              className={`mx-auto px-5 pt-5 pb-[calc(8rem+env(safe-area-inset-bottom))] wide:pb-24 ${shared ? '' : 'max-w-2xl lg:max-w-5xl lg:px-8 lg:pt-8'}`}
            >
              <header className="mb-5 flex items-start justify-between gap-3">
                <div className="wide:flex wide:items-baseline wide:gap-4">
                  <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight">{t[screen]}</h1>
                  {screen === 'today' && <p className="text-soft first-letter:uppercase">{t.date(today)}</p>}
                </div>
                {screen !== 'settings' && <ToSettings />}
              </header>
              {Current ? <Current key={`${personId} ${shared}`} at={at} /> : settings}
            </main>
          </div>
          <div className={`${barFrame} ${railFrame}`}>
            <nav
              aria-label={t.nav}
              className="flex-1 rounded-full border border-line bg-card p-1 shadow-lg wide:flex-none wide:rounded-none wide:border-0 wide:bg-transparent wide:p-0 wide:shadow-none"
            >
              <ul className="flex wide:flex-col wide:gap-2">
                {(Object.keys(screens) as Screen[]).map((s) => {
                  const Icon = icons[s]
                  return (
                    <li key={s} className="flex-1">
                      <a
                        href={`#/${s}`}
                        aria-current={s === screen ? 'page' : undefined}
                        className="flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-xs text-soft wide:rounded-xl aria-[current]:bg-well aria-[current]:font-medium aria-[current]:text-ink"
                      >
                        <Icon aria-hidden className="size-5.5" strokeWidth={1.75} />
                        {t[s]}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </nav>
            {/* In the rail it keeps its room on every screen, so that the places above never move. */}
            <div className="empty:hidden wide:empty:block wide:h-16 wide:self-center">
              {screen === 'today' && <NewChore />}
            </div>
          </div>
        </ToastArea>
      </SessionContext>
    </MessagesContext>
  )
}
