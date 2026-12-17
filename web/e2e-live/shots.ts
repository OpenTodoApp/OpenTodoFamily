// Screenshots of what only a real home has: node e2e-live/shots.ts <folder>
import { chromium, type Page } from '@playwright/test'
import { password, startHouse } from './house.ts'
const out = process.argv[2]
const house = await startHouse({ tellAddress: false })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
for (const colorScheme of ['light', 'dark'] as const) {
  const page: Page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme, locale: 'it-IT', reducedMotion: 'reduce' }) // prettier-ignore
  const shot = (name: string) => page.screenshot({ path: `${out}/live-${name}-${colorScheme}.png` })
  await page.goto(house.url)
  if (colorScheme === 'light') {
    await page.getByLabel('Codice di installazione').fill(await house.code())
    await shot('1-code')
    await page.getByRole('button', { name: 'Avanti' }).click()
    await page.getByLabel('Indirizzo di OpenTodo').fill(house.openTodo)
    await shot('1-address')
    await page.getByRole('button', { name: 'Avanti' }).click()
    await page.getByLabel('Email').fill(house.ari.email)
    await page.getByLabel('Password').fill(password)
    await shot('2-password')
    await page.getByRole('button', { name: 'Avanti' }).click()
    await page.getByRole('listitem').first().waitFor()
    await shot('3-plan')
    await page.getByRole('button', { name: 'Collega' }).click()
    await page.getByRole('button', { name: 'Piatti' }).click()
    await page.getByRole('button', { name: 'Bucato' }).click()
    await page.getByText('Da prendere').waitFor()
    await shot('4-first')
  } else {
    await page.getByLabel('Email').fill(house.ari.email)
    await page.getByLabel('Password').fill(password)
    await shot('2-signin')
    await page.getByRole('button', { name: 'Entra', exact: true }).click()
    await page.getByText('Da prendere').waitFor()
  }
  await page.getByRole('button', { name: /^Piatti/ }).last().click() // prettier-ignore
  await shot('5-chore')
  await page.getByRole('button', { name: 'Modifica' }).click()
  await shot('6-change')
  await page.getByRole('button', { name: 'Chiudi' }).click()
  await page.getByRole('link', { name: 'Casa' }).click()
  await shot('7-home')
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await page.getByLabel('Nome').fill('Bo')
  await shot('8-person')
  await page.getByRole('button', { name: 'Chiudi' }).click()
  await page.getByRole('link', { name: 'Impostazioni', exact: true }).click()
  await page.getByText('Dove hai fatto').waitFor()
  await page.getByText('Collegato, versione').waitFor()
  await page.screenshot({ path: `${out}/live-9-settings-${colorScheme}.png`, fullPage: true })
  await page.getByRole('button', { name: 'Cambia indirizzo' }).click()
  await page.getByRole('button', { name: 'Avanti' }).click()
  await page.getByLabel('Codice di installazione').waitFor()
  await shot('10-address')
  await page.close()
}
await browser.close()
await house.stop()
