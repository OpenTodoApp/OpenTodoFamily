import { useMemo } from 'react'
import { DeviceFor, Settings } from '../app/Settings'
import type { Household } from '../household/types'
import { useMessages, type Lang } from '../i18n'
import { has, shell } from '../live/shell'
import { Button } from '../ui/controls'
import { MealieSettings } from '../live/Mealie'
import { Card } from '../ui/layout'
import { demoCall, filled } from './mealie'

export default function DemoSettings({
  lang,
  setLang,
  onShared,
  home,
}: {
  lang: Lang
  setLang: (lang: Lang) => void
  onShared: (shared: boolean) => void
  /** The home in this browser, for the demo's Mealie to change. */
  home: { get: () => Household; put: (h: Household) => void }
}) {
  const t = useMessages()
  const call = useMemo(() => demoCall(home.get, home.put, lang), [home, lang])
  return (
    <Settings
      lang={lang}
      setLang={setLang}
      deviceFor={<DeviceFor onChange={onShared} />}
      openTodo={<Card>{t.door.inDemo}</Card>}
      // In the app, tried from its first screen: the way to one's own home (OpenSpec change native-lived-in).
      signOut={has('server') && <Button onClick={() => shell()!.changeServer()}>{t.otherHome}</Button>}
      mealie={<MealieSettings call={call} filled={filled} />}
    />
  )
}
