import { encode } from 'uqr'
import { describe, expect, it } from 'vitest'
import { qr } from './qr'

const addresses = [
  'https://family.example/',
  'http://192.168.1.4:8080/',
  'https://demo-family.open-todo.app/',
  'https://casa-dei-rossi.tail1234.ts.net/',
  `https://${'a'.repeat(60)}.example.com/`,
  `https://${'b'.repeat(110)}.example/`,
]

describe('a QR code', () => {
  it('is the same as a full encoder’s, module for module, for every mask', () => {
    for (const text of addresses)
      for (let mask = 0; mask < 8; mask++) {
        const theirs = encode(text, { ecc: 'L', maskPattern: mask, border: 2, maxVersion: 6 }).data
        expect(qr(text, 2, mask), `${text} mask ${mask}`).toEqual(theirs)
      }
  })

  it('chooses one of the eight masks', () => {
    for (const text of addresses) {
      const all = [0, 1, 2, 3, 4, 5, 6, 7].map(
        (mask) => encode(text, { ecc: 'L', maskPattern: mask, border: 2, maxVersion: 6 }).data,
      )
      expect(all).toContainEqual(qr(text))
    }
  })

  it('says no to what does not fit', () => {
    expect(qr('x'.repeat(135))).toBeUndefined()
  })
})
