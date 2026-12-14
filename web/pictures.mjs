// The README's pictures, made with the app itself: npm run pictures
// Needs the demo at 127.0.0.1:5180 (npm run dev:demo), OTF_TEST_OPENTODO, and ffmpeg.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { password, startHouse } from './e2e-live/house.ts'
import { share } from './e2e-live/share.ts'

const out = join(import.meta.dirname, '../docs/images')
const demo = process.env.DEMO ?? 'http://127.0.0.1:5180'
const work = mkdtempSync(join(tmpdir(), 'pictures-'))
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const phone = { width: 390, height: 844 }
const tablet = { width: 1180, height: 820 }
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args])
const img = (png, style) => `<img src="data:image/png;base64,${png.toString('base64')}" style="${style}">`

/** Screens side by side in their frames, on nothing, so that they fit any background. */
async function strip(name, scheme, screens, gap = 40) {
  const width = screens.reduce((sum, s) => sum + s.width + 20, gap * (screens.length - 1))
  const page = await browser.newPage({ viewport: { width, height: screens[0].height + 20 } })
  const line = scheme === 'dark' ? '#3f3f46' : '#d4d4d8'
  await page.setContent(
    `<body style="margin:0;display:flex;gap:${gap}px;align-items:center">${screens
      .map((s) => img(s.png, `width:${s.width}px;height:${s.height}px;border:10px solid ${line};border-radius:46px`))
      .join('')}`,
  )
  const png = join(work, `${name}-${scheme}.png`)
  await page.screenshot({ path: png, omitBackground: true })
  await page.close()
  ffmpeg('-i', png, '-c:v', 'libwebp', '-quality', '88', join(out, `${name}-${scheme}.webp`))
}

/** One screen of the demo, after `then`. */
async function screen(scheme, size, place, then, shared = false) {
  const context = await browser.newContext({
    viewport: size,
    colorScheme: scheme,
    locale: 'en-GB',
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  await page.clock.setFixedTime(new Date().setHours(9, 30, 0, 0))
  await page.goto(`${demo}/?sample=generations&lang=en&shared=${shared ? 1 : 0}#/${place}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.getByText('A demo of your own').evaluate((line) => line.parentElement.style.setProperty('display', 'none'))
  await then?.(page)
  await page.waitForTimeout(300)
  const png = await page.screenshot()
  await context.close()
  return { png, ...size }
}

for (const scheme of ['light', 'dark']) {
  await strip('phones', scheme, [
    await screen(scheme, phone, 'today'),
    await screen(scheme, phone, 'lists'),
    await screen(scheme, phone, 'cleaning'),
    await screen(scheme, phone, 'meals'),
  ])
  await strip('kitchen', scheme, [await screen(scheme, tablet, 'today', undefined, true)])
  await strip('details', scheme, [
    await screen(scheme, phone, 'meals', async (p) => {
      await p.getByRole('link', { name: 'Recipes' }).click()
      await p.getByRole('link', { name: 'Baked pasta' }).click()
    }),
    await screen(scheme, phone, 'today', async (p) => {
      await p.getByRole('button', { name: 'New chore' }).click()
      await p.getByLabel('What?').fill('Take the bins out')
      await p.getByLabel('Again').selectOption('Every week')
      const turns = p.getByRole('group', { name: 'In turns' })
      for (const name of [/Ari/, /Kai/, /Bo/]) await turns.getByRole('button', { name }).click()
    }),
    await screen(scheme, phone, 'home', async (p) => {
      await p.getByRole('button', { name: 'Ari, you' }).click()
      await p.getByRole('button', { name: 'I’m away' }).click()
    }),
  ])
}

// A phone and the kitchen, on a real server.
const house = await startHouse()
try {
  await house.setUp()
  const enter = async (person, viewport) => {
    const context = await browser.newContext({ viewport, locale: 'en-GB', reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(house.url)
    await page.getByLabel('Email').fill(person.email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('heading', { level: 1, name: 'Today' }).waitFor()
    return page
  }
  const sam = await enter(house.sam, phone)
  const kitchen = await enter(house.ari, tablet)
  const home = () => kitchen.evaluate(() => fetch('/api/household').then((r) => r.json()))
  let n = 0
  const act = async (action) => {
    const got = await kitchen.evaluate(
      (body) =>
        fetch('/api/actions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }).then(async (r) => ({ ok: r.ok, text: await r.text() })),
      { id: `picture-${n++}`, ...action },
    )
    if (!got.ok) throw new Error(`${action.type}: ${got.text}`)
  }
  const day = await kitchen.evaluate(() => new Date().toLocaleDateString('sv'))
  await act({ type: 'addPerson', name: 'Bo', icon: 'turtle', hue: 'teal' })
  const { people, mealtimes } = await home()
  const id = (name) => people.find((p) => p.name === name).id
  await act({ type: 'changePerson', person: id('Ari'), name: 'Ari', icon: 'cat', hue: 'orange' })
  const often = { days: 1, from: 'fixed' }
  for (const [title, holder] of [
    ['Feed the cat', 'Bo'],
    ['Water the plants', 'Ari'],
    ['Hang the washing', 'Sam'],
    ['Take the bins out', null],
    ['Empty the dishwasher', null],
  ])
    await act({
      type: 'addChore',
      input: { title, day, holderId: holder && id(holder), repeat: often, doneMeans: '', areaId: '' },
    })
  await act({
    type: 'addRecipe',
    name: 'Baked pasta',
    ingredients: ['400 g pasta', '700 g passata', '2 mozzarella'],
    text: 'Bake at 200° for 25 minutes.',
  })
  const lunch = mealtimes.find((m) => m.name === 'Lunch').id
  await act({ type: 'setMeal', day, mealtime: lunch, dish: 'Sandwiches', person: null })
  await share(kitchen)
  await sam.getByRole('button', { name: 'I’ll take it: Take the bins out' }).waitFor()

  const frames = []
  const stage = await browser.newPage({ viewport: { width: 1200, height: 620 } })
  const shoot = async (hold) => {
    const [a, b] = [await sam.screenshot(), await kitchen.screenshot()]
    const frame = 'border:8px solid #18181b;border-radius:34px;box-shadow:0 12px 32px #0002'
    await stage.setContent(
      `<body style="margin:0;height:100vh;display:flex;gap:44px;align-items:center;justify-content:center;background:#e4ece8">` +
        img(a, `height:536px;${frame}`) +
        img(b, `height:500px;${frame}`),
    )
    const file = join(work, `frame-${frames.length}.png`)
    await stage.screenshot({ path: file })
    frames.push([file, hold])
  }
  /** Shows where the finger goes, taps, and shows what came of it on both. */
  const tap = async (page, target, hold = 1.6) => {
    await target.scrollIntoViewIfNeeded()
    const box = await target.boundingBox()
    await page.evaluate(
      ([x, y]) => {
        const dot = document.createElement('div')
        dot.id = 'finger'
        dot.popover = 'manual'
        dot.style.cssText = `position:fixed;inset:auto;margin:0;border:0;padding:0;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;background:#0f7a5f66;outline:3px solid #0f7a5f;pointer-events:none`
        document.body.append(dot)
        dot.showPopover()
      },
      [box.x + box.width / 2, box.y + box.height / 2],
    )
    await shoot(0.7)
    await page.evaluate(() => document.getElementById('finger')?.remove())
    await target.click()
    await page.waitForTimeout(1500)
    await shoot(hold)
  }
  await sam.waitForTimeout(1000)
  await shoot(1.6)
  await tap(sam, sam.getByRole('button', { name: 'I’ll take it: Take the bins out' }), 2)
  await tap(sam, sam.getByRole('button', { name: 'Dinner: choose' }), 1)
  const sheet = sam.getByRole('dialog')
  await tap(sam, sheet.getByRole('button', { name: 'Baked pasta' }), 1)
  await tap(sam, sheet.getByRole('button', { name: 'Sam' }), 1)
  await tap(sam, sheet.getByRole('button', { name: 'Close' }), 2.4)
  await tap(kitchen, kitchen.getByRole('button', { name: 'Done: Feed the cat' }), 2.6)

  const list = join(work, 'frames.txt')
  const lines = frames.map(([file, hold]) => `file '${file}'\nduration ${hold}`)
  writeFileSync(list, `${lines.join('\n')}\nfile '${frames.at(-1)[0]}'\n`)
  ffmpeg(
    ...['-f', 'concat', '-safe', '0', '-i', list, '-vsync', 'vfr'],
    ...['-vf', 'split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=none'],
    join(out, 'together.gif'),
  )
} finally {
  await house.stop()
  await browser.close()
  rmSync(work, { recursive: true, force: true })
}
