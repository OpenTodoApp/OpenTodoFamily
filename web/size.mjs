// The first load stays small: the compressed JavaScript of the demo that is needed to show Today in one language, found
// by following the imports. The other screens, sheets and languages come after it, and have a limit of their own.
import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
// A fourth language: its words are a chunk of their own, but the aisles, the offers and the meals it also fills live in
// `household-`, which the first load already carries. First stays tight; all grows by the words of one more language.
const limits = { first: Number(process.env.SIZE_LIMIT_KB ?? 136), all: 275 }
const dir = 'dist-demo/assets'
const all = readdirSync(dir).filter((f) => f.endsWith('.js'))
const code = Object.fromEntries(all.map((f) => [f, readFileSync(`${dir}/${f}`, 'utf8')]))
const first = new Set()
const follow = (f) => {
  if (first.has(f)) return
  first.add(f)
  for (const [, name] of code[f].matchAll(/(?:from|import)\s*["']\.\/([^"']+\.js)["']/g)) follow(name)
}
for (const start of ['index-', 'Demo-', 'it-']) follow(all.find((f) => f.startsWith(start)))
const kb = (files) => [...files].reduce((sum, f) => sum + gzipSync(code[f]).length, 0) / 1024
console.log(`JavaScript, compressed: ${kb(first).toFixed(1)} KB first, limit ${limits.first} KB; ${kb(all).toFixed(1)} KB in all, limit ${limits.all} KB`) // prettier-ignore
if (kb(first) > limits.first || kb(all) > limits.all) process.exit(1)
