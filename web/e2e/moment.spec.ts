import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Missed days, part of the year, time of day and chores that need no yes (OpenSpec change chores-of-the-moment).
const open = (page: Page, screen: string, shared = 0) =>
  page.goto(`/?lang=en&sample=generations&shared=${shared}#/${screen}`)
const audit = async (page: Page) => {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)))
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0].html}`)).toEqual([])
}
const start = async (page: Page, title: string) => {
  await page.getByRole('button', { name: 'Add something' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('What').fill(title)
  await sheet.getByRole('button', { name: 'Details' }).click()
  return sheet
}

test('a chore for the evening, whose missed days are over', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00'))
  await open(page, 'today')
  const sheet = await start(page, 'Feed the cat')
  const over = sheet.getByLabel('A missed day is over at midnight')
  await expect(over).toHaveCount(0) // once has no next day
  await sheet.getByLabel('Again').selectOption('Every month')
  await expect(over).toHaveCount(0)
  await sheet.getByLabel('Again').selectOption('Every day')
  await over.check()
  await sheet.getByText('More', { exact: true }).click()
  await sheet.getByRole('group', { name: 'Time of day' }).getByText('Evening').click()
  await audit(page)
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByRole('button', { name: /^Feed the cat/ }).click()
  await sheet.getByRole('button', { name: 'Change', exact: true }).click()
  await expect(over).toBeChecked()
})

test('the lawn waits for its months', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00'))
  await open(page, 'today')
  const sheet = await start(page, 'Mow the lawn')
  await sheet.getByText('More', { exact: true }).click()
  await expect(sheet.getByLabel('Only part of the year')).toHaveCount(0)
  await sheet.getByLabel('Again').selectOption('Every week')
  await sheet.getByLabel('Only part of the year').check()
  await expect(sheet.getByLabel('From', { exact: true })).toHaveValue('12')
  await expect(sheet.getByLabel('To', { exact: true })).toHaveValue('5')
  await sheet.getByLabel('From', { exact: true }).selectOption('April')
  await sheet.getByLabel('To', { exact: true }).selectOption('October')
  await audit(page)
  await sheet.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByText('Mow the lawn: added')).toBeVisible()
  await expect(page.getByRole('button', { name: /Mow the lawn/ })).toHaveCount(0)
})
