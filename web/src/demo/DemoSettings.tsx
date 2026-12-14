import { DeviceFor, Settings } from '../app/Settings'
import { useMessages, type Lang } from '../i18n'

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
      openTodo={<p className="rounded-card bg-card p-4">{t.door.inDemo}</p>}
    />
  )
}
