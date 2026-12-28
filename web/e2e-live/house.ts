// A whole home on this computer: a throwaway OpenTodo with three people, and OpenTodo Family on top of it.
// The tests use it, and `npm run house` keeps one running to look at.
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

export const password = 'correct-horse-battery-9'
const root = join(import.meta.dirname, '../..')

// Each worker has ports of its own, below those that systems give to outgoing connections (32768 on Linux): one of
// those could be taken between the moment it is found free and the moment a server listens on it.
let next = 20_000 + Number(process.env.TEST_PARALLEL_INDEX ?? 0) * 1000
const freePort = (): Promise<number> => {
  const port = next++
  return new Promise<number>((done, fail) => {
    const s = createServer()
      .once('error', (e: NodeJS.ErrnoException) => (e.code === 'EADDRINUSE' ? done(freePort()) : fail(e)))
      .listen(port, '127.0.0.1', () => s.close(() => done(port)))
  })
}

async function up(url: string) {
  for (let i = 0; i < 200; i++) {
    if ((await fetch(url).catch(() => null))?.ok) return
    await new Promise((r) => setTimeout(r, 50))
  }
  throw new Error(`${url} did not start`)
}

export interface OpenTodoPerson {
  name: string
  email: string
  id: string
  /** Calls OpenTodo as this person, as its own app would. */
  call: <T = Record<string, unknown>>(method: string, path: string, body?: unknown) => Promise<T>
}

/** Builds the app into the server once, for all tests; Playwright runs this before them. */
export default function build() {
  const out = join(mkdtempSync(join(tmpdir(), 'family-')), 'opentodofamily')
  const env = { ...process.env, NODE_ENV: 'production' }
  execFileSync('npx', ['vite', 'build', '--logLevel', 'error'], { cwd: join(root, 'web'), stdio: 'inherit', env })
  execFileSync('go', ['build', '-o', out, './cmd/opentodofamily'], { cwd: root, stdio: 'inherit', env })
  process.env.FAMILY_BINARY = out
  return () => rmSync(dirname(out), { recursive: true, force: true })
}

export async function startHouse({
  port,
  host = '127.0.0.1',
  tellAddress = true,
  keep,
  release,
  settings = {},
  empty = false,
}: {
  port?: number
  host?: string
  /** Whether the server is started with the address of OpenTodo, or asks for it. */
  tellAddress?: boolean
  /** A folder to keep the home in, so that it is the same one next time. Give a port too: OpenTodo gets the next one. */
  keep?: string
  /** A released server to begin with, until `update`. */
  release?: string
  /** More variables for the server, or other values for those it gets here. */
  settings?: Record<string, string>
  /** OpenTodo has no accounts yet, and Family holds its setup token, as the bundle starts. Nobody is made. */
  empty?: boolean
} = {}) {
  const openTodo = process.env.OTF_TEST_OPENTODO
  if (!openTodo) throw new Error('set OTF_TEST_OPENTODO to an OpenTodo binary; scripts/get-opentodo.sh fetches one')
  if (!process.env.FAMILY_BINARY) build()
  const family = process.env.FAMILY_BINARY!
  const data = keep ?? mkdtempSync(join(tmpdir(), 'house-'))
  const before = existsSync(join(data, 'opentodo'))
  for (const part of ['opentodo', 'family']) mkdirSync(join(data, part), { recursive: true, mode: 0o700 })
  const todoPort = keep && port ? port + 1 : await freePort()
  const todo = `http://${host}:${todoPort}`
  const familyPort = port ?? (await freePort())
  const url = `http://${host}:${familyPort}`
  let log = ''
  const run = (file: string, env: Record<string, string>) => {
    const child = spawn(file, { env: { ...process.env, ...env } })
    const keep = (text: Buffer) => void (log += text)
    child.stdout.on('data', keep)
    child.stderr.on('data', keep)
    return child
  }
  const stop = (child: ChildProcess) =>
    new Promise<void>((done) => {
      if (child.exitCode !== null) return done()
      child.once('exit', () => done())
      child.kill('SIGTERM')
    })
  const startTodo = async () => {
    const child = run(openTodo, {
      OPENTODO_ADDR: `${host}:${todoPort}`,
      OPENTODO_DATA_DIR: join(data, 'opentodo'),
      // Its own web app opens only at this address.
      OPENTODO_BASE_URL: host === '127.0.0.1' ? 'https://todo.example.com' : todo,
      OPENTODO_SETUP_TOKEN: 'house-setup-token',
      OPENTODO_CALENDAR_FEEDS: 'true',
    })
    await up(`${todo}/api/v1/health`)
    return child
  }
  if (empty) {
    // Family would make the token itself; here it is the one this OpenTodo was started with.
    const file = join(data, 'family', 'opentodo-setup-token')
    writeFileSync(file, 'house-setup-token\n', { mode: 0o600 })
    settings = { OTF_OPENTODO_SETUP_TOKEN_FILE: file, OTF_OPENTODO_PORT: String(todoPort), ...settings }
  }
  let given = ''
  /** The next code that the server prints, for setup or for changing the connection. Its log arrives a little later. */
  const code = async () => {
    for (let i = 0; i < 200; i++) {
      const last = [...log.matchAll(/code=([A-Z0-9-]{14})/g)].at(-1)?.[1]
      if (last && last !== given) return (given = last)
      await new Promise((r) => setTimeout(r, 25))
    }
    throw new Error(`no new code in the log\n${log}`)
  }
  let todoServer = await startTodo()
  const startFamily = async (file: string) => {
    const child = run(file, {
      OTF_OPENTODO_URL: tellAddress ? todo : '',
      OTF_PUBLIC_URL: url,
      OTF_DATA_DIR: join(data, 'family'),
      OTF_ADDR: `${host === '127.0.0.1' ? host : '0.0.0.0'}:${familyPort}`,
      ...settings,
    })
    await up(`http://127.0.0.1:${familyPort}/healthz`).catch((e) => Promise.reject(new Error(`${e.message}\n${log}`)))
    return child
  }
  let familyServer = await startFamily(release ?? family)

  const join2 = async (name: string, body: Record<string, string>): Promise<OpenTodoPerson> => {
    const email = `${name.toLowerCase()}@example.com`
    let cookie = ''
    const call: OpenTodoPerson['call'] = async (method, path, sent) => {
      const answer = await fetch(`${todo}/api/v1${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', cookie },
        body: method === 'GET' ? undefined : JSON.stringify(sent ?? {}),
      })
      const text = await answer.text()
      if (!answer.ok) throw new Error(`${method} ${path}: ${answer.status} ${text}`)
      const set = answer.headers.getSetCookie().map((c) => c.split(';')[0])
      if (set.length) cookie = set.join('; ')
      return text ? JSON.parse(text) : {}
    }
    if (!before) await call('POST', '/auth/register', { name, email, password, ...body })
    const { user } = await call<{ user: { id: string } }>('POST', '/auth/login', { email, password })
    return { name, email, id: user.id, call }
  }
  const ari = empty ? (undefined as unknown as OpenTodoPerson) : await join2('Ari', { setupToken: 'house-setup-token' })
  const name = 'Via Roma 12'
  const workspace = empty
    ? { id: '' }
    : before
      ? (await ari.call<{ workspaces: { id: string; name: string }[] }>('GET', '/workspaces')).workspaces.find((w) => w.name === name)! // prettier-ignore
      : await ari.call<{ id: string }>('POST', '/workspaces', { name })
  const invite = async () => {
    const { link } = await ari.call<{ link: string }>('POST', `/workspaces/${workspace.id}/invites`, { role: 'member' })
    return { workspaceInvite: link.slice(link.lastIndexOf('/') + 1) }
  }
  const sam = empty ? (undefined as unknown as OpenTodoPerson) : await join2('Sam', before ? {} : await invite())

  return {
    url,
    workspaceId: workspace.id,
    ari,
    sam,
    invite: async (name: string) => join2(name, await invite()),
    /** Someone opens an invite link and makes an account. */
    join: (name: string, link: string) => join2(name, { workspaceInvite: link.slice(link.lastIndexOf('/') + 1) }),
    openTodo: todo,
    code,
    log: () => log,
    stopOpenTodo: () => stop(todoServer),
    startOpenTodo: async () => void (todoServer = await startTodo()),
    /** The server of this checkout takes over the same data. */
    update: async () => {
      await stop(familyServer)
      familyServer = await startFamily(family)
    },
    /** Connects the home without the screens, for tests about what comes after. */
    setUp: async () => {
      if ((await (await fetch(`${url}/api/status`)).json()).setUp) return
      const post = async (path: string, body: unknown) => {
        const answer = await fetch(`${url}/api${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: url },
          body: JSON.stringify(body),
        })
        const got = await answer.json()
        if (!answer.ok) throw new Error(`${path}: ${JSON.stringify(got)}`)
        return got
      }
      const setupCode = await code()
      if (!tellAddress) await post('/setup/address', { setupCode, address: todo })
      const { setup } = await post('/setup/start', { setupCode, email: ari.email, password })
      await post('/setup/finish', { setup, workspace: workspace.id, lang: 'en', device: 'Setup' })
    },
    stop: async () => {
      await stop(familyServer)
      await stop(todoServer)
      if (!keep) rmSync(data, { recursive: true, force: true })
    },
  }
}
export type House = Awaited<ReturnType<typeof startHouse>>

if (import.meta.main) {
  const { PORT, HOST: host, KEEP: keep } = process.env
  const house = await startHouse({ port: Number(PORT ?? 5181), host, keep, tellAddress: false })
  const ready = process.argv.includes('--ready')
  console.log(`${house.url}\n  people    ari@example.com, sam@example.com\n  password  ${password}`)
  if (ready) await house.setUp()
  else console.log(`  OpenTodo  ${house.openTodo}\n  code      ${await house.code()}`)
  process.on('SIGINT', () => void house.stop().then(() => process.exit()))
  process.on('SIGTERM', () => void house.stop().then(() => process.exit()))
}
