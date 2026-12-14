import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'

const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
}

test('an update replaces the app as a whole, and it can be installed', async ({ page, context }) => {
  const dist = join(import.meta.dirname, '../dist')
  let updated = false
  const server = createServer((q, r) => {
    const name = q.url === '/' ? '/index.html' : q.url!
    if (name.startsWith('/api/')) return void r.writeHead(503).end()
    let body: Buffer | string
    try {
      body = readFileSync(join(dist, name))
    } catch {
      return void r.writeHead(404).end()
    }
    if (updated && name === '/index.html') body = `${body}`.replace(/<title>.*<\/title>/, '<title>Newer</title>')
    if (updated && name === '/sw.js') body = `${body}`.replace(/'family-\w+'/, "'family-newer'")
    r.writeHead(200, { 'Content-Type': types[extname(name)] ?? 'application/octet-stream' }).end(body)
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const { port } = server.address() as { port: number }
  const caches = () => page.evaluate(() => window.caches.keys())
  try {
    await page.goto(`http://127.0.0.1:${port}/`)
    await page.evaluate(() => navigator.serviceWorker.ready)
    await expect.poll(caches).toHaveLength(1)
    const browser = await context.newCDPSession(page)
    expect(
      (await browser.send('Page.getInstallabilityErrors')).installabilityErrors
        .map((e) => e.errorId)
        .filter((e) => e !== 'in-incognito'),
    ).toEqual([])

    updated = true
    await page.reload()
    await expect(page).toHaveTitle('Newer') // the network comes first
    await expect.poll(caches).toEqual(['family-newer'])
    await context.setOffline(true)
    await page.reload()
    await expect(page).toHaveTitle('Newer')
    await expect(page.getByRole('heading', { name: /^No answer/ })).toBeVisible()
  } finally {
    server.close()
    server.closeAllConnections()
  }
})
