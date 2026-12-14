import { useCallback, useEffect, useMemo, useState } from 'react'
import { App } from '../app/App'
import { browserLang, catalogues, MessagesContext, type Lang } from '../i18n'
import { Button } from '../ui/controls'
import { dayOf } from '../household/days'
import { itemKey } from '../household/shopping'
import type { Household } from '../household/types'
import { call, received, Refused, type Me, type Sent, type Status } from './api'
import { dropCopy, readCopy, writeCopy, type Kept } from './copy'
import { Page } from './form'
import { change, clearShown, forget, readNotifications } from './notifications'
import { Settings } from './Settings'
import { Setup } from './Setup'
import { SignIn } from './SignIn'
import { follow, remoteStore, type RemoteStore } from './store'

type View =
  { at: 'loading' | 'away' | 'signIn' } | { at: 'setup'; again: boolean } | { at: 'home'; me: Me; store: RemoteStore }

const langKey = 'family-lang'
const firstLang = (): Lang => {
  try {
    const saved = localStorage.getItem(langKey)
    if (saved && Object.hasOwn(catalogues, saved)) return saved as Lang
  } catch {
    /* not allowed to look */
  }
  return browserLang()
}

/** The app of a real home: whatever has to come first, and then the household. */
export function Live() {
  const [lang, chooseLang] = useState(firstLang)
  const [view, setView] = useState<View>({ at: 'loading' })
  const [settings, setSettings] = useState(false)
  const t = catalogues[lang]

  const enter = useCallback((me: Me, household: Household, waiting: Kept[]) => {
    const store = remoteStore(
      {
        household,
        waiting,
        keep: (h, w) => writeCopy({ me, household: h, waiting: w }),
        onSignedOut: () => {
          writeCopy({ me, waiting: readCopy()?.waiting ?? [] })
          setView({ at: 'signIn' })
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
    try {
      const status = await call<Status>('GET', '/status')
      if (!status.setUp) return setView({ at: 'setup', again: false })
      const { me } = status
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
      else setView({ at: 'away' })
    }
  }, [enter])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- it sets nothing before the server has answered
    void open()
  }, [open])

  const store = view.at === 'home' ? view.store : undefined
  useEffect(() => store && follow(store), [store])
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
    chooseLang(next)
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
  const openSettings = useMemo(() => () => setSettings(true), [])
  const repair = useMemo(() => () => setView({ at: 'setup', again: true }), [])

  return (
    <MessagesContext value={t}>
      {view.at === 'away' && (
        <Page title={t.noAnswer}>
          <Button kind="main" onClick={() => void open()}>
            {t.tryAgain}
          </Button>
        </Page>
      )}
      {view.at === 'signIn' && <SignIn onDone={open} />}
      {view.at === 'setup' && (
        <Setup again={view.again} lang={lang} onDone={open} onCancel={view.again ? () => void open() : undefined} />
      )}
      {view.at === 'home' && (
        <App
          store={view.store}
          personId={view.me.id}
          shared={view.me.shared}
          lang={lang}
          openSettings={openSettings}
          repair={repair}
          share={view.store.share}
        />
      )}
      {settings && view.at === 'home' && (
        <Settings
          lang={lang}
          setLang={setLang}
          shared={view.me.shared}
          onClose={() => setSettings(false)}
          onSignedOut={() => {
            setSettings(false)
            void forget()
            dropCopy()
            setView({ at: 'signIn' })
          }}
        />
      )}
    </MessagesContext>
  )
}
