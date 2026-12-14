import { useEffect, useState } from 'react'
import { problem, useMessages, type Lang } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { call, Refused, type Device } from './api'
import { deviceName } from './device'
import { useStep } from './form'
import { can, change, hours, readNotifications, turnOff, turnOn, type Hour, type Notifications } from './notifications'

function NotificationSettings({ lang }: { lang: Lang }) {
  const t = useMessages()
  const [possible, setPossible] = useState(() => can(deviceName()))
  const [set, setSet] = useState<Notifications>()
  const { busy, error, run } = useStep()
  useEffect(() => {
    if (possible === 'yes') readNotifications().then(setSet, () => {}) // the list of devices says that nobody answers
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- once, when it opens
  }, [])
  if (possible === 'no' || (possible === 'yes' && !set)) return null
  const on = (key: string) =>
    run(async () => {
      try {
        await turnOn(key, lang, 8)
        setSet({ key, on: true, hour: 8 })
      } finally {
        setPossible(can(deviceName()))
      }
    })
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-soft">{t.notifications}</h3>
      {possible === 'homeScreen' && <p>{t.notifyHomeScreen}</p>}
      {possible === 'blocked' && <p>{t.errors.push_blocked}</p>}
      {possible === 'yes' && set && !set.on && (
        <>
          <p>{t.notifyWhat}</p>
          <Button disabled={busy} onClick={() => void on(set.key)} className="self-start">
            {busy ? t.wait : t.turnOn}
          </Button>
        </>
      )}
      {possible === 'yes' && set?.on && (
        <>
          <p>{t.notifyDaily}</p>
          <Chips
            label={t.notifyDaily}
            value={`${set.hour}`}
            options={hours.map((h) => ({ value: `${h}`, label: h < 0 ? t.never : `${h}:00` }))}
            onChange={(h) =>
              void run(async () => {
                await change(lang, Number(h) as Hour)
                setSet({ ...set, hour: Number(h) })
              })
            }
          />
          <Button
            kind="quiet"
            disabled={busy}
            className="-ml-4 self-start"
            onClick={() =>
              void run(async () => {
                await turnOff()
                setSet({ ...set, on: false })
              })
            }
          >
            {t.turnOff}
          </Button>
        </>
      )}
      {error && possible !== 'blocked' && <p role="alert">{error}</p>}
    </div>
  )
}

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
      {!shared && <NotificationSettings lang={lang} />}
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
