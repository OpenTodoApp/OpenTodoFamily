import { Check, ListTodo, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useMessages, type Lang } from '../i18n'
import { CodeFields } from '../ui/CodeFields'
import { Button, Chips } from '../ui/controls'
import { CheckField, TextField } from '../ui/fields'
import { call } from './api'
import { AddressField } from './Connection'
import { ScanButton } from './Scan'
import { deviceName } from './device'
import { Page, StepForm, useStep } from './form'
import { CardList } from '../ui/layout'

interface Opened {
  setup: string
  workspaces: { id: string; name: string }[]
}
interface Planned {
  list: string
  name: string
  existing?: string
  ready: boolean
}

/** Connects the home to a workspace, or makes lists again that were deleted. */
export default function Setup({
  again,
  lang,
  onDone,
  onCancel,
}: {
  again: boolean
  lang: Lang
  onDone: () => Promise<void>
  onCancel?: () => void
}) {
  const t = useMessages()
  const step = useStep()
  const [setupCode, setSetupCode] = useState('')
  const [known, setKnown] = useState(again)
  const [where, setWhere] = useState<string>()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [way, setWay] = useState<'password' | 'token'>('password')
  const [token, setToken] = useState('')
  const [challenge, setChallenge] = useState('')
  const [code, setCode] = useState('')
  const [recovery, setRecovery] = useState(false)
  const [opened, setOpened] = useState<Opened>()
  const [workspace, setWorkspace] = useState<string>()
  const [plan, setPlan] = useState<Planned[]>()
  const [use, setUse] = useState<Record<string, boolean>>({})
  /** The others of the workspace, the first time only, and who of them does not live here. */
  const [people, setPeople] = useState<{ id: string; name: string }[]>()
  const [without, setWithout] = useState<string[]>([])
  /** OpenTodo beside this server is empty, and the first person makes its owner here. */
  const [create, setCreate] = useState(false)
  const [name, setName] = useState('')

  const started = (got: { fixed?: boolean; address?: string; create?: boolean }) => {
    setKnown(true)
    setCreate(!!got.create)
    if (!got.fixed) setWhere(got.address ?? '')
  }
  // From the home network the server needs no code: try once without it before asking for one.
  useEffect(() => {
    if (again) return
    call<Parameters<typeof started>[0]>('POST', '/setup/start', { setupCode: '' }).then(started, () => {})
  }, [again])

  const look = async (setup: string, id: string) => {
    setWorkspace(id)
    const got = await call<{ lists: Planned[]; people?: typeof people }>('POST', '/setup/plan', { setup, workspace: id, lang }) // prettier-ignore
    setPlan(got.lists)
    setPeople(got.people)
    setWithout([])
  }
  const signedIn = async (got: Opened & { challenge?: string }) => {
    if (got.challenge) return setChallenge(got.challenge)
    setOpened(got)
    if (got.workspaces.length === 1) await look(got.setup, got.workspaces[0].id)
  }

  if (!known) {
    return (
      <Page title={t.door.welcome} text={t.door.setupIntro}>
        <StepForm
          step={step}
          go={t.door.next}
          onSubmit={() =>
            step.run(async () => {
              started(await call('POST', '/setup/start', { setupCode }))
            })
          }
        >
          <TextField
            label={t.door.setupCode}
            hint={t.door.setupCodeHint}
            value={setupCode}
            onChange={(e) => setSetupCode(e.target.value)}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            required
          />
        </StepForm>
      </Page>
    )
  }

  if (where !== undefined) {
    return (
      <Page title={t.door.addressIntro}>
        <StepForm
          step={step}
          go={t.door.next}
          onSubmit={() =>
            step.run(async () => {
              await call('POST', '/setup/address', { setupCode, address: where })
              setWhere(undefined)
            })
          }
        >
          <AddressField value={where} set={setWhere} />
          <ScanButton onAddress={setWhere} />
        </StepForm>
      </Page>
    )
  }

  if (!opened && create) {
    return (
      <Page title={t.door.create} text={t.door.createIntro}>
        <StepForm
          step={step}
          go={t.door.create}
          onSubmit={() =>
            step.run(async () =>
              signedIn(await call('POST', '/setup/create', { setupCode, name, email, password, lang })),
            )
          }
        >
          <TextField
            label={t.door.name}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <TextField
            label={t.door.email}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <TextField
            label={t.door.password}
            hint={t.door.newPassword}
            type="password"
            autoComplete="new-password"
            minLength={10}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </StepForm>
        <Button kind="quiet" onClick={() => setCreate(false)} className="-mt-3 self-center">
          {t.door.haveAccount}
        </Button>
      </Page>
    )
  }

  if (!opened) {
    return (
      <Page title={again ? t.repair : t.door.signIn} text={way === 'token' ? t.door.setupToken : t.door.setupPassword}>
        <StepForm
          step={step}
          go={t.door.next}
          onSubmit={() =>
            step.run(async () =>
              signedIn(
                challenge
                  ? await call('POST', '/setup/code', { setupCode, challenge, code, recovery })
                  : await call(
                      'POST',
                      '/setup/start',
                      way === 'token' ? { setupCode, token } : { setupCode, email, password },
                    ),
              ),
            )
          }
        >
          {challenge ? (
            <CodeFields {...{ code, setCode, recovery, setRecovery }} />
          ) : way === 'token' ? (
            <div>
              <TextField
                label={t.door.adminToken}
                type="password"
                autoComplete="off"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
              <p className="mt-2 text-sm text-soft">{t.door.adminTokenHint}</p>
            </div>
          ) : (
            <>
              <TextField
                label={t.door.email}
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <TextField
                label={t.door.password}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </>
          )}
        </StepForm>
        {!challenge && (
          <Button
            kind="quiet"
            onClick={() => setWay(way === 'password' ? 'token' : 'password')}
            className="-mt-3 self-center"
          >
            {way === 'password' ? t.door.useToken : t.door.usePassword}
          </Button>
        )}
        {onCancel && (
          <Button kind="quiet" onClick={onCancel} className="-mt-3 self-center">
            {t.door.goBack}
          </Button>
        )}
      </Page>
    )
  }

  if (!opened.workspaces.length) {
    return (
      <Page title={t.door.whichHome} text={t.door.noHome}>
        <Button
          kind="main"
          onClick={() => {
            setOpened(undefined)
            setChallenge('')
            setCode('')
          }}
        >
          {t.tryAgain}
        </Button>
      </Page>
    )
  }

  const undecided = plan?.some((p) => p.existing && use[p.list] === undefined)
  return (
    <Page title={opened.workspaces.length > 1 ? t.door.whichHome : opened.workspaces[0].name}>
      <StepForm
        step={step}
        go={t.door.connect}
        disabled={!plan || undecided}
        onSubmit={() =>
          step.run(async () => {
            const chosen = plan!.filter((p) => p.existing && use[p.list]).map((p) => [p.list, p.existing])
            await call('POST', '/setup/finish', {
              setup: opened.setup,
              workspace,
              lang,
              use: Object.fromEntries(chosen),
              people: people?.filter((p) => !without.includes(p.id)).map((p) => p.id),
              device: deviceName(),
            })
            await onDone()
          })
        }
      >
        {opened.workspaces.length > 1 && (
          <Chips
            label={t.door.whichHome}
            value={workspace}
            options={opened.workspaces.map((w) => ({ value: w.id, label: w.name }))}
            onChange={(id) => void step.run(() => look(opened.setup, id))}
          />
        )}
        {!!people?.length && (
          <fieldset>
            <legend className="mb-1 text-soft">{t.door.whoLives}</legend>
            {people.map((p) => (
              <CheckField
                key={p.id}
                label={p.name}
                on={!without.includes(p.id)}
                set={(on) => setWithout((w) => (on ? w.filter((id) => id !== p.id) : [...w, p.id]))}
              />
            ))}
          </fieldset>
        )}
        {plan && (
          <div className="flex flex-col gap-3">
            <p className="text-soft">{t.door.willMake}</p>
            <CardList>
              {plan.map((p) => (
                <li key={p.list} className="flex flex-col gap-3 p-4">
                  <span className="flex items-center gap-3">
                    <ListTodo aria-hidden className="size-5 text-soft" strokeWidth={1.75} />
                    <span className="flex-1">{p.name}</span>
                    {p.ready ? (
                      <span className="flex items-center gap-1 text-sm text-soft">
                        <Check aria-hidden className="size-4" strokeWidth={2} />
                        {t.door.ready}
                      </span>
                    ) : (
                      !p.existing && <Plus aria-hidden className="size-4 text-soft" strokeWidth={2} />
                    )}
                  </span>
                  {p.existing && (
                    <div className="flex flex-col gap-2">
                      <p className="text-sm text-soft">{t.door.exists(p.name)}</p>
                      <Chips
                        label={p.name}
                        value={use[p.list] === undefined ? undefined : use[p.list] ? 'use' : 'make'}
                        options={[
                          { value: 'use', label: t.door.useIt },
                          { value: 'make', label: t.door.makeAnother },
                        ]}
                        onChange={(v) => setUse({ ...use, [p.list]: v === 'use' })}
                      />
                    </div>
                  )}
                </li>
              ))}
            </CardList>
          </div>
        )}
      </StepForm>
    </Page>
  )
}
