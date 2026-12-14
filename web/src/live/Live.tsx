import { useCallback, useEffect, useMemo, useState } from 'react'
import { App } from '../app/App'
import { browserLang, catalogues, MessagesContext, type Lang } from '../i18n'
import { Button } from '../ui/controls'
import { call, Refused, type Me, type Sent, type Status } from './api'
import { Page } from './form'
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

  const open = useCallback(async () => {
    try {
      const status = await call<Status>('GET', '/status')
      if (!status.setUp) return setView({ at: 'setup', again: false })
      if (!status.me) return setView({ at: 'signIn' })
      const first = await call<Sent>('GET', '/household')
      const store = remoteStore(first, call, () => setView({ at: 'signIn' }))
      setView({ at: 'home', me: status.me, store })
    } catch (e) {
      setView({ at: e instanceof Refused && e.status === 401 ? 'signIn' : 'away' })
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- it sets nothing before the server has answered
    void open()
  }, [open])

  const store = view.at === 'home' ? view.store : undefined
  useEffect(() => store && follow(store), [store])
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
            setView({ at: 'signIn' })
          }}
        />
      )}
    </MessagesContext>
  )
}
