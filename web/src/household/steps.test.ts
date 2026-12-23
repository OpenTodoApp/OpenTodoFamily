import { expect, test } from 'vitest'
import { samples } from '../demo/samples'
import { addChore, changeChore, inputOf, tick, tickStep } from './chores'

const today = '2026-12-23'
const now = new Date(`${today}T09:00`).getTime()
const h = samples.flatmates(today, 'en')
const start = (steps: string[]) =>
  addChore(h, 'close', {
    title: 'Close the home',
    day: today,
    holderId: 'ari',
    repeat: { days: 1, from: 'fixed' },
    steps,
  }).household
const stepsOf = (x: typeof h) =>
  x.chores
    .find((c) => c.id === 'close')!
    .steps?.map((s) => (s.done ? '✓' : '') + s.title)
    .join(' ')

test('steps are kept in order and each once', () => {
  expect(stepsOf(start(['Lights', ' lights ', '', 'Heating   down', 'Door']))).toBe('Lights Heating down Door')
  expect(stepsOf(start(['', ' ']))).toBeUndefined()
})

test('a step is ticked for the day that was seen, and Undo opens it again', () => {
  const x = start(['Lights', 'Door'])
  const { household: once, undo } = tickStep(x, 'close', today, 'Lights', true)
  expect(stepsOf(once)).toBe('✓Lights Door')
  expect(tickStep(once, 'close', today, 'Lights', true).household).toBe(once)
  expect(tickStep(once, 'close', '2026-12-22', 'Door', true).household).toBe(once)
  expect(stepsOf(undo(once))).toBe('Lights Door')
})

test('the next day begins with the first step, and Undo gives back how far it was', () => {
  const x = tickStep(start(['Lights', 'Door']), 'close', today, 'Lights', true).household
  const { household: done, undo } = tick(x, { choreId: 'close', day: today, personId: 'ari', now })
  expect(stepsOf(done)).toBe('Lights Door')
  expect(stepsOf(undo(done))).toBe('✓Lights Door')
})

test('a change keeps the ticks, and says nothing of the steps unless it does', () => {
  const x = tickStep(start(['Lights', 'Door']), 'close', today, 'Lights', true).household
  const input = inputOf(x.chores.find((c) => c.id === 'close')!)
  expect(stepsOf(changeChore(x, 'close', { ...input, title: 'Night' }).household)).toBe('✓Lights Door')
  expect(stepsOf(changeChore(x, 'close', { ...input, steps: ['Door', 'Lights', 'Cat'] }).household)).toBe(
    'Door ✓Lights Cat',
  )
  expect(stepsOf(changeChore(x, 'close', { ...input, steps: [] }).household)).toBeUndefined()
})
