// The first load stays small: compressed JavaScript of the demo build, the larger of the two.
import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const limit = Number(process.env.SIZE_LIMIT_KB ?? 120)
const dir = 'dist-demo/assets'
const kb =
  readdirSync(dir)
    .filter((f) => f.endsWith('.js'))
    .reduce((sum, f) => sum + gzipSync(readFileSync(`${dir}/${f}`)).length, 0) / 1024
console.log(`JavaScript: ${kb.toFixed(1)} KB compressed, limit ${limit} KB`)
if (kb > limit) process.exit(1)
