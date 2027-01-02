import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createServer, type RequestListener, type Server } from 'node:http'
import { join } from 'node:path'

const types: Record<string, string> = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
}

const servers: Server[] = []
async function serve(answer: RequestListener) {
  const server = createServer(answer)
  servers.push(server)
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  return `http://127.0.0.1:${(server.address() as { port: number }).port}`
}
test.afterEach(() => {
  for (const s of servers.splice(0)) {
    s.close()
    s.closeAllConnections()
  }
})

/** The app behind a proxy that asks for a sign-in of its own, on another address or on the page itself. */
async function behind(wall: 'elsewhere' | 'here') {
  const gate = { open: true }
  const signIn = await serve((_, r) =>
    r.writeHead(200, { 'Content-Type': 'text/html' }).end(`<h1>The proxy</h1><a href="${home}/back">Enter</a>`),
  )
  const home: string = await serve((q, r) => {
    const name = q.url === '/' ? '/index.html' : q.url!
    if (name === '/back') {
      // Slower than the app waits for a network, and not to be answered by the app.
      return void setTimeout(() => {
        gate.open = true
        r.writeHead(302, { Location: '/' }).end()
      }, 3500)
    }
    if (!gate.open && wall === 'elsewhere') return void r.writeHead(302, { Location: signIn }).end()
    if (!gate.open) {
      r.writeHead(name.startsWith('/api/') ? 401 : 403, { 'Content-Type': 'text/html' })
      return void r.end('<h1>The proxy</h1><a href="/back">Enter</a>')
    }
    if (name.startsWith('/api/')) return void r.writeHead(503).end()
    try {
      const body = readFileSync(join(import.meta.dirname, '../dist', name))
      r.writeHead(200, { 'Content-Type': types[name.split('.').at(-1)!] ?? 'application/octet-stream' }).end(body)
    } catch {
      r.writeHead(404).end()
    }
  })
  return { home, gate }
}

const app = (page: Page) => page.getByRole('heading', { name: /^No answer/ })
const proxy = (page: Page) => page.getByRole('heading', { name: 'The proxy' })

for (const wall of ['elsewhere', 'here'] as const) {
  test(`a sign-in in front of the server that ended is shown, ${wall}, and leads back`, async ({ page }) => {
    const { home, gate } = await behind(wall)
    await page.goto(home)
    await page.evaluate(() => navigator.serviceWorker.ready)
    await expect(app(page)).toBeVisible()

    // Opened again later.
    gate.open = false
    await page.reload()
    await expect(proxy(page)).toBeVisible()
    await page.getByRole('link', { name: 'Enter' }).click()
    await expect(app(page)).toBeVisible()

    // While the app is open.
    gate.open = false
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(proxy(page)).toBeVisible()
  })
}
