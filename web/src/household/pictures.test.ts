import { describe, expect, it } from 'vitest'
import { pictureOf } from './pictures'

describe('pictureOf', () => {
  it.each([
    ['Empty the dishwasher', 'utensils-crossed'],
    ['Svuota la lavastoviglie', 'utensils-crossed'],
    ['Set the table', 'utensils'],
    ['Apparecchia', 'utensils'],
    ['Water the plants', 'sprout'],
    ['Annaffia le piante', 'sprout'],
    ['Hang the washing', 'washing-machine'],
    ['Stendi il bucato', 'washing-machine'],
    ['Take the bins out', 'trash-2'],
    ['Porta giù la spazzatura', 'trash-2'],
    ['Feed the cat', 'paw-print'],
    ['Dai da mangiare al gatto', 'paw-print'],
    ['Make your bed', 'bed-double'],
    ['Rifai il letto', 'bed-double'],
    ['Put away your school bag', 'backpack'],
    ['Clean the fridge', 'brush-cleaning'],
    ['Pick up the parcel before the post office closes', 'package'],
  ])('%s', (title, want) => expect(pictureOf({ title })).toBe(want))

  it('takes the chosen one, and a room when the title says nothing', () => {
    expect(pictureOf({ title: 'Make your bed', picture: 'sprout' })).toBe('sprout')
    expect(pictureOf({ title: 'Something', picture: '<img>' })).toBeUndefined()
    expect(pictureOf({ title: 'Something' }, 'Garden')).toBe('sprout')
    expect(pictureOf({ title: 'Something' }, 'Hall')).toBeUndefined()
    expect(pictureOf({ title: 'Go with Noor to the appointment', ride: { eventId: 'e', way: 'there' } })).toBe('car')
  })
})
