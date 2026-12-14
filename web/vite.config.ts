import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Writes sw.js with the list of everything that was built. */
const offline = (): Plugin => ({
  name: 'offline',
  apply: (_, { command, mode }) => command === 'build' && mode !== 'demo',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const shown = readdirSync('public').filter((f) => !f.startsWith('.'))
      const files = ['/', ...Object.keys(bundle).filter((f) => f !== 'index.html'), ...shown].map((f) =>
        f === '/' ? f : `/${f}`,
      )
      const hash = createHash('sha256').update(files.join())
      for (const f of shown) hash.update(readFileSync(`public/${f}`))
      const page = bundle['index.html']
      if (page?.type === 'asset') hash.update(page.source)
      const source = readFileSync('src/live/sw.js', 'utf8')
        .replace('__FILES__', JSON.stringify(files))
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), offline()],
  // `npm run dev` talks to a server on its usual port; `npm run dev:demo` needs none.
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8080', changeOrigin: false } } },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
})
