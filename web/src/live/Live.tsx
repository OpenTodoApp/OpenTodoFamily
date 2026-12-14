import { lazy, startTransition, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { App } from '../app/App'
import { browserLang, isLang, MessagesContext, useLanguage, type Lang } from '../i18n'
import { Button } from '../ui/controls'
import { dayOf } from '../household/days'
import { itemKey } from '../household/shopping'
import type { Household } from '../household/types'
import { call, received, Refused, type Me, type Sent, type Status } from './api'
import { dropCopy, readCopy, writeCopy, type Kept } from './copy'
import { Page } from './form'
import { change, clearShown, forget, readNotifications } from './notifications'
import { OpenTodo, useConnection } from './Connection'
import { SignIn } from './SignIn'
import { follow, remoteStore, type RemoteStore } from './store'

const loadSettings = () => import('./Settings')
const LiveSettings = lazy(loadSettings)
const Setup = lazy(() => import('./Setup'))

type View =
  | { at: 'loading' | 'signIn' }
  | { at: 'away'; me?: Me }
  | { at: 'setup'; again: boolean }
  | { at: 'home'; me: Me; store: RemoteStore }

const langKey = 'family-lang'
const firstLang = (): Lang => {
  try {
    const saved = localStorage.getItem(langKey)
    if (saved && isLang(saved)) return saved
  } catch {
    /* not allowed to look */
  }
  return browserLang()
}

/** OpenTodo may be silent because it moved: whoever is signed in can say where it is now. */
function AwayConnection({ onChanged }: { onChanged: () => Promise<void> }) {
  const connection = useConnection(false)
  return <OpenTodo {...connection} onChanged={onChanged} onEnded={() => void onChanged()} />
}

/** The app of a real home: whatever has to come first, and then the household. */
export function Live() {
  const [lang, chooseLang] = useState(firstLang)
  const [view, setView] = useState<View>({ at: 'loading' })
  const [openTodo, setOpenTodo] = useState<string>()
  const t = useLanguage(lang)

  const enter = useCallback((me: Me, household: Household, waiting: Kept[]) => {
    const store = remoteStore(
      {
        household,
        waiting,
        keep: (h, w) => writeCopy({ me, household: h, waiting: w }),
        onSignedOut: () => {
          writeCopy({ me, waiting: readCopy()?.waiting ?? [] })
          setView({ at: 'signIn' })
          // The home itself may have been disconnected.
          void call<Status>('GET', '/status').then(
            (now) => {
              setOpenTodo(now.openTodo)
              if (!now.setUp) setView({ at: 'setup', again: false })
            },
            () => {},
          )
        },
      },
      call,
    )
    setView({ at: 'home', me, store })
    return store
  }, [])

  const open = useCallback(async () => {
    const copy = readCopy()
    // What was here last time is shown at once, and then compared with the server.
    const early = copy?.household && enter(copy.me, copy.household, copy.waiting)
    let me: Me | undefined
    try {
      const status = await call<Status>('GET', '/status')
      if (!status.setUp) return setView({ at: 'setup', again: false })
      me = status.me
      setOpenTodo(status.openTodo)
      if (!me) {
        if (copy) writeCopy({ me: copy.me, waiting: copy.waiting })
        return setView({ at: 'signIn' })
      }
      if (early && copy.me.id === me.id && copy.me.shared === me.shared) return void early.refresh()
      const first = received(await call<Sent>('GET', '/household'), dayOf(new Date()), itemKey)
      const same = copy?.me.id === me.id
      void enter(me, first, same ? copy.waiting : []).refresh()
    } catch (e) {
      if (e instanceof Refused && e.status === 401) setView({ at: 'signIn' })
      else if (early) void early.refresh()
      else setView({ at: 'away', me })
    }
  }, [enter])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- it sets nothing before the server has answered
    void open()
  }, [open])

  const store = view.at === 'home' ? view.store : undefined
  useEffect(() => store && follow(store), [store])
  useEffect(() => void (store && loadSettings().catch(() => {})), [store])
  useEffect(() => {
    const clear = () => void clearShown()
    clear()
    document.addEventListener('visibilitychange', clear)
    return () => document.removeEventListener('visibilitychange', clear)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    if (view.at !== 'home') document.documentElement.removeAttribute('data-shared')
  }, [lang, view.at])
  useEffect(() => {
    if (view.at !== 'away') return
    const timer = setInterval(() => void open(), 5000)
    return () => clearInterval(timer)
  }, [view.at, open])

  const setLang = (next: Lang) => {
    startTransition(() => chooseLang(next))
    try {
      localStorage.setItem(langKey, next)
    } catch {
      /* until the next visit */
    }
    if (view.at === 'home' && !view.me.shared)
      readNotifications()
        .then((set) => (set.on ? change(next, set.hour ?? -1) : undefined))
        .catch(() => {}) // they go on in the language from before
  }
  const repair = useMemo(() => () => setView({ at: 'setup', again: true }), [])

  return (
    <MessagesContext value={t}>
      {view.at === 'away' && (
        <Page title={t.noAnswer}>
          <Button kind="main" onClick={() => void open()}>
            {t.tryAgain}
          </Button>
          {view.me && !view.me.shared && <AwayConnection onChanged={open} />}
        </Page>
      )}
      {view.at === 'signIn' && <SignIn openTodo={openTodo} onDone={open} />}
      {view.at === 'setup' && (
        <Suspense>
          <Setup again={view.again} lang={lang} onDone={open} onCancel={view.again ? () => void open() : undefined} />
        </Suspense>
      )}
      {view.at === 'home' && (
        <App
          store={view.store}
          personId={view.me.id}
          shared={view.me.shared}
          settings={
            <LiveSettings
              home={view.store.get().name}
              lang={lang}
              setLang={setLang}
              shared={view.me.shared}
              onShared={() => {
                // What only this person may see leaves the device; what still waits is sent.
                writeCopy({ me: { ...view.me, shared: true }, waiting: readCopy()?.waiting ?? [] })
                void open()
              }}
              onSignedOut={() => {
                void forget()
                dropCopy()
                history.replaceState(null, '', location.pathname)
                setView({ at: 'signIn' })
                void open()
              }}
            />
          }
          repair={repair}
          share={view.store.share}
          admit={view.store.admit}
          invite={view.store.invite}
          addCalendar={view.store.addCalendar}
          weekOfMeals={view.store.weekOfMeals}
        />
      )}
    </MessagesContext>
  )
}
