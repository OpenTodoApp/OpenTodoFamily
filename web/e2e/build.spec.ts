import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'

const made: string[] = []
test.afterAll(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })))

test('a home’s build has no sample household in it', () => {
  test.skip(!!process.env.BASE_URL, 'looks at the files, not at a site')
  const text = (mode: string) => {
    const out = mkdtempSync(join(tmpdir(), 'family-'))
    made.push(out)
    execFileSync('npx', ['vite', 'build', '--mode', mode, '--outDir', out, '--emptyOutDir'], { stdio: 'pipe' })
    return readdirSync(join(out, 'assets'))
      .filter((f) => f.endsWith('.js'))
      .map((f) => readFileSync(join(out, 'assets', f), 'utf8'))
      .join('')
  }
  expect(text('demo')).toContain('Appletree House')
  expect(text('production')).not.toContain('Appletree House')
})
