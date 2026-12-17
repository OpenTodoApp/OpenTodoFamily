// A QR code for a short address: byte mode, error correction L, versions 1 to 6 (up to 134 bytes), the mask with
// the fewest long runs and the best balance of dark and light (rules 1 and 4 of ISO/IEC 18004). Small on purpose: an address is all the app ever puts in one.

const dataWords = [19, 34, 55, 80, 108, 136]
const ecWords = [7, 10, 15, 20, 26, 18]
const blocks = [1, 1, 1, 1, 1, 2]
const alignAt = [0, 18, 22, 26, 30, 34]

// The field GF(256) with x^8 + x^4 + x^3 + x^2 + 1.
const exp = new Uint8Array(512)
const log = new Uint8Array(256)
for (let i = 0, x = 1; i < 255; i++, x = x & 0x80 ? (x << 1) ^ 0x11d : x << 1) {
  exp[i] = x
  log[x] = i
}
for (let i = 255; i < 512; i++) exp[i] = exp[i - 255]
const times = (a: number, b: number) => (a && b ? exp[log[a] + log[b]] : 0)

/** The error correction words of a block (Reed–Solomon). */
function correction(data: number[], count: number) {
  let gen = [1]
  for (let i = 0; i < count; i++) {
    const next = new Array<number>(gen.length + 1).fill(0)
    gen.forEach((g, j) => {
      next[j] ^= g
      next[j + 1] ^= times(g, exp[i])
    })
    gen = next
  }
  const rest = [...data, ...new Array<number>(count).fill(0)]
  for (let i = 0; i < data.length; i++) {
    const f = rest[i]
    if (f) for (let j = 0; j < gen.length; j++) rest[i + j] ^= times(gen[j], f)
  }
  return rest.slice(data.length)
}

/** The codewords of `bytes` in version `v` (0-based), blocks interleaved. */
function codewords(bytes: Uint8Array, v: number) {
  const bits: number[] = []
  const put = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1)
  }
  put(4, 4)
  put(bytes.length, 8)
  bytes.forEach((b) => put(b, 8))
  const capacity = dataWords[v] * 8
  put(0, Math.min(4, capacity - bits.length))
  while (bits.length % 8) bits.push(0)
  const words: number[] = []
  for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2))
  for (let pad = 0xec; words.length < dataWords[v]; pad ^= 0xec ^ 0x11) words.push(pad)
  const per = dataWords[v] / blocks[v]
  const parts = Array.from({ length: blocks[v] }, (_, b) => words.slice(b * per, (b + 1) * per))
  const checks = parts.map((p) => correction(p, ecWords[v]))
  const out: number[] = []
  for (let i = 0; i < per; i++) parts.forEach((p) => out.push(p[i]))
  for (let i = 0; i < ecWords[v]; i++) checks.forEach((c) => out.push(c[i]))
  return out
}

const masks: ((y: number, x: number) => boolean)[] = [
  (y, x) => (y + x) % 2 === 0,
  (y) => y % 2 === 0,
  (_, x) => x % 3 === 0,
  (y, x) => (y + x) % 3 === 0,
  (y, x) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
  (y, x) => ((y * x) % 2) + ((y * x) % 3) === 0,
  (y, x) => (((y * x) % 2) + ((y * x) % 3)) % 2 === 0,
  (y, x) => (((y + x) % 2) + ((y * x) % 3)) % 2 === 0,
]

/** The 15 format bits: level L (01) and the mask, with their BCH code, masked. */
function format(mask: number) {
  const data = (1 << 3) | mask
  let rest = data << 10
  for (let i = 14; i >= 10; i--) if ((rest >>> i) & 1) rest ^= 0x537 << (i - 10)
  return ((data << 10) | rest) ^ 0x5412
}

function draw(words: number[], v: number, mask: number) {
  const size = 21 + 4 * v
  const dark: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const fixed: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const set = (y: number, x: number, on: boolean) => {
    dark[y][x] = on
    fixed[y][x] = true
  }
  for (const [cy, cx] of [
    [3, 3],
    [3, size - 4],
    [size - 4, 3],
  ])
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const y = cy + dy
        const x = cx + dx
        if (y < 0 || x < 0 || y >= size || x >= size) continue
        const d = Math.max(Math.abs(dy), Math.abs(dx))
        set(y, x, d !== 2 && d !== 4)
      }
  if (v > 0) {
    const a = alignAt[v]
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) set(a + dy, a + dx, Math.max(Math.abs(dy), Math.abs(dx)) !== 1)
  }
  for (let i = 8; i < size - 8; i++) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  const f = format(mask)
  const bit = (i: number) => ((f >>> i) & 1) === 1
  for (let i = 0; i <= 5; i++) set(i, 8, bit(i))
  set(7, 8, bit(6))
  set(8, 8, bit(7))
  set(8, 7, bit(8))
  for (let i = 9; i < 15; i++) set(8, 14 - i, bit(i))
  for (let i = 0; i < 8; i++) set(8, size - 1 - i, bit(i))
  for (let i = 8; i < 15; i++) set(size - 15 + i, 8, bit(i))
  set(size - 8, 8, true)

  let i = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let step = 0; step < size; step++) {
      const upward = ((right + 1) & 2) === 0
      const y = upward ? size - 1 - step : step
      for (let j = 0; j < 2; j++) {
        const x = right - j
        if (fixed[y][x]) continue
        const on = i < words.length * 8 && ((words[i >>> 3] >>> (7 - (i & 7))) & 1) === 1
        i++
        dark[y][x] = on !== masks[mask](y, x)
      }
    }
  }
  return dark
}

/** How hard a pattern is to read, lower is better: long runs of one colour, and too much of one (rules 1 and 4). */
function penalty(m: boolean[][]) {
  let score = 0
  let darkCount = 0
  for (const along of [false, true])
    for (let a = 0; a < m.length; a++) {
      let run = 0
      for (let b = 0; b < m.length; b++) {
        const here = along ? m[b][a] : m[a][b]
        if (!along && here) darkCount++
        run = b && here === (along ? m[b - 1][a] : m[a][b - 1]) ? run + 1 : 1
        if (run === 5) score += 3
        else if (run > 5) score++
      }
    }
  return score + Math.floor(Math.abs((darkCount * 100) / m.length ** 2 - 50) / 5) * 10
}

/** The modules of `text`, dark as true, with a quiet border; undefined when it is too long. */
export function qr(text: string, border = 2, mask?: number): boolean[][] | undefined {
  const bytes = new TextEncoder().encode(text)
  const v = dataWords.findIndex((d) => d * 8 >= 12 + bytes.length * 8)
  if (v < 0) return undefined
  const words = codewords(bytes, v)
  const best =
    mask === undefined
      ? masks.map((_, k) => draw(words, v, k)).reduce((a, b) => (penalty(b) < penalty(a) ? b : a))
      : draw(words, v, mask)
  const size = best.length + border * 2
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => best[y - border]?.[x - border] ?? false),
  )
}
