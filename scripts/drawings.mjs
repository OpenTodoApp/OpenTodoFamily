#!/usr/bin/env node
// The web app's drawings (web/src/assets/drawings.svg) for the Android and iOS apps (OpenSpec change native-lived-in):
// mobile/shared/drawings/drawings.json, every shape as a path of only M, L, C and Z in absolute numbers, so each app
// draws it with a few lines and no SVG library. Colours stay names where the page fills them in: c, d and l of a
// person or a chore, and the scene's sky, hill, tree and the rest.
//
//   node scripts/drawings.mjs           writes the file
//   node scripts/drawings.mjs --check   fails if the file is not the one the drawings make
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'web/src/assets/drawings.svg')
const target = join(root, 'mobile/shared/drawings/drawings.json')

const round = (n) => Math.round(n * 100) / 100

/** The attributes of one tag. */
function attributes(tag) {
  const out = {}
  for (const [, key, value] of tag.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) out[key] = value
  return out
}

/** `rotate(a cx cy)`, `translate(x y)` and `scale(s)` as a matrix [a b c d e f]. */
function matrixOf(transform) {
  let m = [1, 0, 0, 1, 0, 0]
  for (const [, kind, args] of transform.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const n = args.split(/[\s,]+/).filter(Boolean).map(Number)
    let t
    if (kind === 'rotate') {
      const r = (n[0] * Math.PI) / 180
      const [cos, sin, cx, cy] = [Math.cos(r), Math.sin(r), n[1] ?? 0, n[2] ?? 0]
      t = [cos, sin, -sin, cos, cx - cos * cx + sin * cy, cy - sin * cx - cos * cy]
    } else if (kind === 'translate') t = [1, 0, 0, 1, n[0], n[1] ?? 0]
    else if (kind === 'scale') t = [n[0], 0, 0, n[1] ?? n[0], 0, 0]
    else throw new Error(`transform ${kind} is not supported`)
    m = multiply(m, t)
  }
  return m
}
const multiply = (a, b) => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
]

/** An arc as cubic curves (the SVG implementation notes, F.6). */
function arcToCubics(x1, y1, rx, ry, angle, large, sweep, x2, y2) {
  if (rx === 0 || ry === 0) return [[x1, y1, x2, y2, x2, y2]]
  const phi = (angle * Math.PI) / 180
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)]
  const dx = (x1 - x2) / 2
  const dy = (y1 - y2) / 2
  const x1p = cos * dx + sin * dy
  const y1p = -sin * dx + cos * dy
  rx = Math.abs(rx)
  ry = Math.abs(ry)
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry)
  if (lambda > 1) {
    rx *= Math.sqrt(lambda)
    ry *= Math.sqrt(lambda)
  }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p
  const coef = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den))
  const cxp = (coef * rx * y1p) / ry
  const cyp = (-coef * ry * x1p) / rx
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2
  const angleOf = (ux, uy, vx, vy) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
    return a
  }
  const theta = angleOf(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry)
  let delta = angleOf((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry)
  if (!sweep && delta > 0) delta -= 2 * Math.PI
  if (sweep && delta < 0) delta += 2 * Math.PI
  const parts = Math.max(1, Math.ceil(Math.abs(delta) / (Math.PI / 2)))
  const step = delta / parts
  const k = (4 / 3) * Math.tan(step / 4)
  const point = (t) => [cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos]
  const derivative = (t) => [-rx * Math.sin(t) * cos - ry * Math.cos(t) * sin, -rx * Math.sin(t) * sin + ry * Math.cos(t) * cos]
  const out = []
  for (let i = 0; i < parts; i++) {
    const t1 = theta + i * step
    const t2 = t1 + step
    const [p1, p2, d1, d2] = [point(t1), point(t2), derivative(t1), derivative(t2)]
    out.push([p1[0] + k * d1[0], p1[1] + k * d1[1], p2[0] - k * d2[0], p2[1] - k * d2[1], p2[0], p2[1]])
  }
  if (out.length) {
    out[out.length - 1][4] = x2
    out[out.length - 1][5] = y2
  }
  return out
}

/** Path data as a list of absolute M, L, C and Z. */
function absolute(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/g) ?? []
  const out = []
  let i = 0
  let command = ''
  let [x, y, sx, sy] = [0, 0, 0, 0]
  let [lcx, lcy] = [0, 0] // the last control point, for S and T
  let lastKind = ''
  const num = () => Number(tokens[i++])
  const flag = () => {
    // Flags can be written together: `a44 44 0 1 0 1 1`, or `a4 4 0 0110 10`.
    const t = tokens[i]
    if (t.length > 1 && /^[01]/.test(t)) {
      tokens[i] = t.slice(1)
      return Number(t[0])
    }
    i++
    return Number(t)
  }
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) command = tokens[i++]
    const rel = command === command.toLowerCase()
    const ox = rel ? x : 0
    const oy = rel ? y : 0
    switch (command.toUpperCase()) {
      case 'M': {
        x = ox + num()
        y = oy + num()
        sx = x
        sy = y
        out.push(['M', x, y])
        command = rel ? 'l' : 'L'
        lastKind = 'M'
        continue
      }
      case 'L':
        x = ox + num()
        y = oy + num()
        out.push(['L', x, y])
        lastKind = 'L'
        continue
      case 'H':
        x = ox + num()
        out.push(['L', x, y])
        lastKind = 'L'
        continue
      case 'V':
        y = oy + num()
        out.push(['L', x, y])
        lastKind = 'L'
        continue
      case 'C': {
        const c = [ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num()]
        out.push(['C', ...c])
        ;[lcx, lcy, x, y] = [c[2], c[3], c[4], c[5]]
        lastKind = 'C'
        continue
      }
      case 'S': {
        const [c1x, c1y] = lastKind === 'C' ? [2 * x - lcx, 2 * y - lcy] : [x, y]
        const c = [ox + num(), oy + num(), ox + num(), oy + num()]
        out.push(['C', c1x, c1y, ...c])
        ;[lcx, lcy, x, y] = c
        lastKind = 'C'
        continue
      }
      case 'Q':
      case 'T': {
        const [qx, qy] =
          command.toUpperCase() === 'Q' ? [ox + num(), oy + num()] : lastKind === 'Q' ? [2 * x - lcx, 2 * y - lcy] : [x, y]
        const [ex, ey] = [ox + num(), oy + num()]
        out.push(['C', x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), ex + (2 / 3) * (qx - ex), ey + (2 / 3) * (qy - ey), ex, ey])
        ;[lcx, lcy, x, y] = [qx, qy, ex, ey]
        lastKind = 'Q'
        continue
      }
      case 'A': {
        const [rx, ry, angle] = [num(), num(), num()]
        const [large, sweep] = [flag(), flag()]
        const [ex, ey] = [ox + num(), oy + num()]
        for (const c of arcToCubics(x, y, rx, ry, angle, large, sweep, ex, ey)) out.push(['C', ...c])
        ;[x, y] = [ex, ey]
        lastKind = 'A'
        continue
      }
      case 'Z':
        out.push(['Z'])
        ;[x, y] = [sx, sy]
        lastKind = 'Z'
        continue
      default:
        throw new Error(`path command ${command} in ${d}`)
    }
  }
  return out
}

/** The four quarter curves of an ellipse. */
function ellipse(cx, cy, rx, ry) {
  const k = 0.5522847498
  return [
    ['M', cx + rx, cy],
    ['C', cx + rx, cy + k * ry, cx + k * rx, cy + ry, cx, cy + ry],
    ['C', cx - k * rx, cy + ry, cx - rx, cy + k * ry, cx - rx, cy],
    ['C', cx - rx, cy - k * ry, cx - k * rx, cy - ry, cx, cy - ry],
    ['C', cx + k * rx, cy - ry, cx + rx, cy - k * ry, cx + rx, cy],
    ['Z'],
  ]
}

function rect(x, y, w, h, rx, ry) {
  rx = Math.min(rx ?? ry ?? 0, w / 2)
  ry = Math.min(ry ?? rx, h / 2)
  if (!rx || !ry) return [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']]
  const k = 0.5522847498
  return [
    ['M', x + rx, y],
    ['L', x + w - rx, y],
    ['C', x + w - rx + k * rx, y, x + w, y + ry - k * ry, x + w, y + ry],
    ['L', x + w, y + h - ry],
    ['C', x + w, y + h - ry + k * ry, x + w - rx + k * rx, y + h, x + w - rx, y + h],
    ['L', x + rx, y + h],
    ['C', x + rx - k * rx, y + h, x, y + h - ry + k * ry, x, y + h - ry],
    ['L', x, y + ry],
    ['C', x, y + ry - k * ry, x + rx - k * rx, y, x + rx, y],
    ['Z'],
  ]
}

const apply = (m, commands) =>
  commands.map(([c, ...n]) => {
    const out = [c]
    for (let j = 0; j < n.length; j += 2) out.push(m[0] * n[j] + m[2] * n[j + 1] + m[4], m[1] * n[j] + m[3] * n[j + 1] + m[5])
    return out
  })

const text = (commands) => commands.map(([c, ...n]) => c + n.map(round).join(' ')).join('')

/** `var(--c)` as `c`, a colour as it is, `none` as nothing. */
function paint(value) {
  if (value === undefined || value === 'none') return undefined
  const named = value.match(/^var\(--([a-z]+)\)$/)
  return named ? named[1] : value.toUpperCase()
}

export function drawings(svg) {
  const out = {}
  for (const [, open, body] of svg.matchAll(/<symbol([^>]*)>([\s\S]*?)<\/symbol>/g)) {
    const { id, viewBox } = attributes(open)
    const parts = []
    const stack = [{ m: [1, 0, 0, 1, 0, 0], style: {} }]
    for (const [tag] of body.matchAll(/<\/?[a-z]+[^>]*>/g)) {
      if (tag.startsWith('</')) {
        if (tag === '</g>') stack.pop()
        continue
      }
      const name = tag.match(/^<([a-z]+)/)[1]
      const a = attributes(tag)
      const top = stack[stack.length - 1]
      const m = a.transform ? multiply(top.m, matrixOf(a.transform)) : top.m
      const style = { ...top.style }
      for (const key of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity'])
        if (a[key] !== undefined) style[key] = a[key]
      if (name === 'g') {
        if (!tag.endsWith('/>')) stack.push({ m, style })
        continue
      }
      const n = (k) => (a[k] === undefined ? undefined : Number(a[k]))
      let commands
      if (name === 'path') commands = absolute(a.d)
      else if (name === 'circle') commands = ellipse(n('cx') ?? 0, n('cy') ?? 0, n('r'), n('r'))
      else if (name === 'ellipse') commands = ellipse(n('cx') ?? 0, n('cy') ?? 0, n('rx'), n('ry'))
      else if (name === 'rect') commands = rect(n('x') ?? 0, n('y') ?? 0, n('width'), n('height'), n('rx'), n('ry'))
      else throw new Error(`<${name}> in ${id} is not supported`)
      const part = { p: text(apply(m, commands)) }
      const fill = style.fill === undefined ? '#000000' : paint(style.fill)
      if (fill) part.f = fill
      const stroke = paint(style.stroke)
      if (stroke) {
        part.s = stroke
        part.w = Number(style['stroke-width'] ?? 1) * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))
        if (style['stroke-linecap'] && style['stroke-linecap'] !== 'butt') part.cap = style['stroke-linecap']
        if (style['stroke-linejoin'] && style['stroke-linejoin'] !== 'miter') part.join = style['stroke-linejoin']
      }
      if (style.opacity !== undefined) part.o = Number(style.opacity)
      parts.push(part)
    }
    out[id] = { box: viewBox.split(/\s+/).map(Number), parts }
  }
  return out
}

const json = `${JSON.stringify(drawings(readFileSync(source, 'utf8')))}\n`
if (process.argv.includes('--check')) {
  let now = ''
  try {
    now = readFileSync(target, 'utf8')
  } catch {}
  if (now !== json) {
    console.error('mobile/shared/drawings/drawings.json is not the one web/src/assets/drawings.svg makes: run node scripts/drawings.mjs')
    process.exit(1)
  }
} else writeFileSync(target, json)
