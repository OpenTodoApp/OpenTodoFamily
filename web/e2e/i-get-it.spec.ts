import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const at = (hash: string, shared = 0) => `/?lang=en&sample=generations&shared=${shared}#/${hash}`

test('a thing to buy is somebody’s, and a tap still puts it in the cart', async ({ page }) => {
  await page.goto(at('lists'))
  const milk = page.getByRole('checkbox', { name: /^milk/ })
  await expect(milk).toHaveAccessibleName('milk 3')
  await milk.click({ button: 'right' }) // or held, on a phone
  const sheet = page.getByRole('dialog', { name: 'milk' })
  const who = sheet.getByRole('group', { name: 'Who gets it?' })
  await expect(who.getByRole('button', { name: 'Anyone' })).toHaveAttribute('aria-pressed', 'true')
  await expect(who.getByRole('button', { name: 'Bo' })).toHaveCount(0) // has no account
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await who.getByRole('button', { name: 'Ari' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(milk).toHaveAccessibleName('milk 3 Ari gets it')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(milk).toHaveAccessibleName('milk 3')

  // The same without holding.
  await page.getByRole('main').getByRole('button', { name: 'Change', exact: true }).click()
  await page.getByRole('button', { name: 'Change “milk”' }).click()
  await who.getByRole('button', { name: 'Toni' }).click()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(milk).toHaveAccessibleName('milk 3 Toni gets it')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await milk.click()
  await expect(page.getByRole('region', { name: 'In the cart' })).toContainText('milk')

  // The next time it is nobody's.
  await page.getByLabel('What do we need?').fill('milk')
  await page.keyboard.press('Enter')
  await expect(milk).toHaveAccessibleName('milk')
})

test('on another list, whoever sees it is offered', async ({ page }) => {
  await page.goto(at('lists/bags'))
  await page.getByRole('button', { name: 'Change “Chargers”' }).click()
  const who = page.getByRole('group', { name: 'Who gets it?' })
  await expect(who.getByRole('button')).toHaveText(['Anyone', 'Noor', 'Toni', 'Ari', 'Kai'])
  await who.getByRole('button', { name: 'Kai' }).click()
  const row = page.getByRole('checkbox', { name: /Chargers/ })
  await expect(row).toHaveAccessibleName('Chargers Kai gets it')
  await expect(row).not.toBeChecked()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Change “Chargers”' }).click()
  await who.getByRole('button', { name: 'Anyone' }).click()
  await expect(row).toHaveAccessibleName('Chargers')
})

test('nobody asks who on a list that I alone see', async ({ page }) => {
  await page.goto('/?lang=en&sample=flatmates&shared=0&as=ari#/lists/gift')
  await page.getByRole('button', { name: 'Change “Clay pot”' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Who gets it?' })).toHaveCount(0)
})

test('the app on a phone shows whose it is, and holding a thing makes it mine', async ({ page }) => {
  await page.addInitScript(() => {
    const none = () => {}
    const shell = {
      bridge: 1,
      platform: 'android',
      app: '1',
      capabilities: ['shopping'],
      painted: none,
      keepScreenOn: none,
    }
    Object.assign(window, {
      familyShell: { ...shell, shopping: (json: string) => Object.assign(window, { shown: json && JSON.parse(json) }) },
    })
  })
  await page.goto(at('lists'))
  const item = (name: string) =>
    page.evaluate((name) => {
      const { shown } = window as unknown as { shown?: { sections: { items: { id: string; name: string }[] }[] } }
      return shown?.sections.flatMap((s) => s.items).find((i) => i.name === name)
    }, name)
  await expect.poll(() => item('carrots')).toMatchObject({ face: { name: 'Toni' }, whose: 'Toni gets it' })
  await expect.poll(() => item('milk')).toMatchObject({ claim: 'I’ll get it' })
  const { id } = (await item('milk'))!
  const intent = (detail: object) =>
    page.evaluate((detail) => dispatchEvent(new CustomEvent('family-intent', { detail })), detail)
  await intent({ kind: 'claim', id })
  await expect.poll(() => item('milk')).toMatchObject({ whose: 'Ari gets it', claim: 'Not me after all' })
  await intent({ kind: 'undo' })
  await expect.poll(() => item('milk')).not.toHaveProperty('face')
})
