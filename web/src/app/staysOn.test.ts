import { expect, it } from 'vitest'
import { byDay } from './staysOn'

it('is day from 6:00 until 22:00', () => {
  const at = (hour: number, minute = 0) => byDay(new Date(2026, 5, 1, hour, minute))
  expect([at(5, 59), at(6), at(21, 59), at(22), at(0)]).toEqual([false, true, true, false, false])
})
