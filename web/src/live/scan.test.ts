import { describe, expect, it } from 'vitest'
import { addressIn } from './Scan'

describe('a scanned code', () => {
  it('gives the address of an OpenTodo', () => {
    expect(addressIn('http://192.168.1.10:8080')).toBe('http://192.168.1.10:8080')
    expect(addressIn(' https://todo.example.com/settings?x=1 ')).toBe('https://todo.example.com')
  })
  it('is nothing else', () => {
    for (const text of ['', 'hello', 'otpauth://totp/x', 'javascript:alert(1)', 'file:///etc/passwd']) {
      expect(addressIn(text)).toBeUndefined()
    }
  })
})
