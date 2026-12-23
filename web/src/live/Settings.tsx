import { Card, CardList } from '../ui/layout'
import { useEffect, useState } from 'react'
import { problem, useMessages, type Lang } from '../i18n'
import { DeviceFor, Group, Settings } from '../app/Settings'
import { JoinCode } from '../ui/JoinCode'
import { Button, Chips, Sheet } from '../ui/controls'
import { call, Refused, type Device } from './api'
import { OpenTodo, useConnection } from './Connection'
import { MealieSettings } from './Mealie'
import { deviceName } from './device'
import { useStep } from './form'
import {
  can,
  change,
  forget,
  hours,
  readNotifications,
  turnOff,
  turnOn,
  type Hour,
  type Notifications,
} from './notifications'
import { has, shell } from './shell'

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
    <Group title={t.notifications}>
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
          {has('notify') && <p>{t.notifyInApp}</p>}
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
    </Group>
  )
}

function Devices({ failed }: { failed: (e: unknown) => void }) {
  const t = useMessages()
  const [devices, setDevices] = useState<Device[]>([])
  useEffect(() => {
    call<{ devices: Device[] }>('GET', '/devices').then((got) => setDevices(got.devices), failed)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- once, when it opens
  }, [])
  const end = (d: Device) =>
    call('DELETE', `/devices/${d.id}`).then(() => setDevices((all) => all.filter((x) => x.id !== d.id)), failed)
  if (!devices.length) return null
  return (
    <Group title={t.devices}>
      <CardList>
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
      </CardList>
    </Group>
  )
}

/** Giving a device to the whole home is one tap; taking it back is a new sign-in, as anyone may be standing there. */
function LiveDeviceFor({ onShared, onSignOut }: { onShared: () => void; onSignOut: () => Promise<void> }) {
  const t = useMessages()
  const { busy, error, run } = useStep()
  const [to, setTo] = useState<'home' | 'me'>()
  const go = () =>
    run(async () => {
      if (to === 'me') return onSignOut()
      await call('POST', '/device/shared', {})
      await forget()
      setTo(undefined)
      onShared()
    })
  return (
    <>
      <DeviceFor onChange={(shared) => setTo(shared ? 'home' : 'me')} />
      {to && (
        <Sheet title={to === 'home' ? t.forHome : t.forMe} onClose={() => setTo(undefined)}>
          <p>{to === 'home' ? t.toHome : t.toMe}</p>
          {error && <p role="alert">{error}</p>}
          <Button kind="main" disabled={busy} onClick={() => void go()}>
            {busy ? t.wait : to === 'home' ? t.toHomeGo : t.door.signIn}
          </Button>
        </Sheet>
      )}
    </>
  )
}

/** The settings of someone who came with a helper's link: there is little to set. */
export function HelperSettings({
  lang,
  setLang,
  until,
  onSignedOut,
}: {
  lang: Lang
  setLang: (lang: Lang) => void
  until?: number
  onSignedOut: () => void
}) {
  const t = useMessages()
  const [error, setError] = useState<string>()
  return (
    <Settings
      lang={lang}
      setLang={setLang}
      until={until}
      deviceFor={null}
      signOut={
        <div className="flex flex-col gap-2">
          {error && <p role="alert">{error}</p>}
          <Button
            onClick={() =>
              void call('POST', '/sign-out', {}).then(onSignedOut, (e: unknown) =>
                setError(e instanceof Refused && !e.unreachable ? problem(t, e.code) : t.noAnswer),
              )
            }
          >
            {t.signOut}
          </Button>
        </div>
      }
    />
  )
}

/** The settings of a real home. */
export default function LiveSettings({
  home,
  lang,
  setLang,
  shared,
  onShared,
  onSignedOut,
}: {
  home: string
  lang: Lang
  setLang: (lang: Lang) => void
  shared: boolean
  onShared: () => void
  /** Also when the home itself was disconnected. */
  onSignedOut: () => void
}) {
  const t = useMessages()
  const connection = useConnection(shared)
  const [error, setError] = useState<string>()
  const failed = (e: unknown) => setError(e instanceof Refused && !e.unreachable ? problem(t, e.code) : t.noAnswer)
  const signOut = () => call('POST', '/sign-out', {}).then(onSignedOut)
  return (
    <Settings
      lang={lang}
      setLang={setLang}
      email={connection.now?.email}
      deviceFor={<LiveDeviceFor onShared={onShared} onSignOut={signOut} />}
      openTodo={<OpenTodo {...connection} home={home} onEnded={onSignedOut} />}
      mealie={<MealieSettings call={call} />}
      notifications={!shared && <NotificationSettings lang={lang} />}
      devices={!shared && <Devices failed={failed} />}
      join={
        <Group title={t.join}>
          <Card className="flex flex-col items-center gap-3 py-6">
            <JoinCode address={`${location.origin}/`} label={t.joinCode(location.host)} />
            <p className="text-center text-soft">{location.host}</p>
          </Card>
        </Group>
      }
      signOut={
        <div className="flex flex-col gap-2">
          {error && <p role="alert">{error}</p>}
          <Button onClick={() => void signOut().catch(failed)}>{t.signOut}</Button>
          {has('server') && <Button onClick={() => shell()!.changeServer()}>{t.otherHome}</Button>}
        </div>
      }
    />
  )
}
