import { DeviceFor, Settings } from '../app/Settings'
import { useMessages, type Lang } from '../i18n'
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
    />
  )
}
