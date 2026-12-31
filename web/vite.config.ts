import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { execFileSync } from 'node:child_process'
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

/** "0.1.0 (658c1d0)": the version, and which commit when that is known. An image is built without the repository. */
function version() {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }
  let commit = process.env.SOURCE_COMMIT ?? ''
  try {
    commit ||= execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    /* not a repository */
  }
  return /^[0-9a-f]{7}/.test(commit) ? `${version} (${commit.slice(0, 7)})` : version
}

export default defineConfig({
  build: {
    // No list of what each screen needs, ahead: it weighed 3.8 KB on the first load. A home keeps every file on the
    // device after the first visit, offline, and its server is on the home's own network.
    modulePreload: false,
    rolldownOptions: {
      output: {
        // The rules of a home, the drawings of buttons and the smallest parts are little files that Today needs nearly all
        // of: one chunk, not thirty, is smaller compressed. Reading a sentence and choosing a drawing are the exceptions:
        // they come with the screens that do it. The words of some screens are together for the same reason.
        codeSplitting: {
          groups: [
            { name: 'household', test: /src[\\/]household[\\/](?!sentence|drawn)/ },
            { name: 'icons', test: /lucide-react/ },
            { name: 'ui', test: /src[\\/]ui[\\/](use|Toast|controls|layout|ChorePicture|Tick|fields|Segmented)/ },
            { name: 'today', test: /src[\\/]app[\\/](timeFormat|chores|ticking|useDayline|mood|faceOf)\./ },
            { name: 'words', test: /src[\\/]app[\\/][a-z]+Words\./ },
          ],
        },
      },
    },
  },
  define: { __APP_VERSION__: JSON.stringify(version()) },
  plugins: [react(), tailwindcss(), offline()],
  // `npm run dev` talks to a server on its usual port; `npm run dev:demo` needs none.
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8080', changeOrigin: false } } },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
})
