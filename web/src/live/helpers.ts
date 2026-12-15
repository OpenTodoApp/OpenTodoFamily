import type { HelperLinks } from '../app/context'
import { call, type Helper } from './api'

/** The links for helpers, on this server. */
export const helperLinks: HelperLinks = {
  list: () => call<{ helpers: Helper[] }>('GET', '/helpers').then((got) => got.helpers),
  make: (person, days) => call('POST', '/helpers', { person, days }),
  end: (person) => call<unknown>('DELETE', `/helpers/${encodeURIComponent(person)}`).then(() => {}),
}
