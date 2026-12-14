import { useEffect, useState } from 'react'
import { problem, useMessages, type Lang } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { call, Refused, type Device } from './api'

export function Settings({
  lang,
  setLang,
  shared,
  onSignedOut,
  onClose,
}: {
  lang: Lang
  setLang: (lang: Lang) => void
  shared: boolean
  onSignedOut: () => void
  onClose: () => void
}) {
  const t = useMessages()
  const [devices, setDevices] = useState<Device[]>()
  const [error, setError] = useState<string>()
  const failed = (e: unknown) => setError(e instanceof Refused && !e.unreachable ? problem(t, e.code) : t.noAnswer)
  useEffect(() => {
    if (shared) return
    call<{ devices: Device[] }>('GET', '/devices').then((got) => setDevices(got.devices), failed)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- once, when it opens
  }, [])
  const end = (d: Device) =>
    call('DELETE', `/devices/${d.id}`).then(() => setDevices((all) => all?.filter((x) => x.id !== d.id)), failed)
  return (
    <Sheet title={t.settings} onClose={onClose}>
      <div>
        <h3 className="mb-2 text-sm font-medium text-soft">{t.language}</h3>
        <Chips
          label={t.language}
          value={lang}
          options={[
            { value: 'it', label: 'Italiano' },
            { value: 'en', label: 'English' },
          ]}
          onChange={setLang}
        />
      </div>
      {!!devices?.length && (
        <div>
          <h3 className="mb-2 text-sm font-medium text-soft">{t.devices}</h3>
          <ul className="divide-y divide-line rounded-card bg-card">
            {devices.map((d) => (
              <li key={d.id} className="flex min-h-14 items-center gap-3 py-1 pr-1 pl-4">
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{d.device}</span>
                  <span className="block text-sm text-soft">{d.this ? t.thisDevice : t.usedOn(d.usedAt)}</span>
                </span>
                {!d.this && (
                  <Button kind="quiet" aria-label={`${t.signOut}: ${d.device}`} onClick={() => void end(d)}>
                    {t.signOut}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <Button onClick={() => call('POST', '/sign-out', {}).then(onSignedOut, failed)}>{t.signOut}</Button>
    </Sheet>
  )
}
