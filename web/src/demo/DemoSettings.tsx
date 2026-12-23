import { DeviceFor, Settings } from '../app/Settings'
import { useMessages, type Lang } from '../i18n'
import { has, shell } from '../live/shell'
import { Button } from '../ui/controls'
import { Card } from '../ui/layout'

export default function DemoSettings({
  lang,
  setLang,
  onShared,
}: {
  lang: Lang
  setLang: (lang: Lang) => void
  onShared: (shared: boolean) => void
}) {
  const t = useMessages()
  return (
    <Settings
      lang={lang}
      setLang={setLang}
      deviceFor={<DeviceFor onChange={onShared} />}
      openTodo={<Card>{t.door.inDemo}</Card>}
      // In the app, tried from its first screen: the way to one's own home (OpenSpec change native-lived-in).
      signOut={has('server') && <Button onClick={() => shell()!.changeServer()}>{t.otherHome}</Button>}
    />
  )
}
