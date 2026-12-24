/** Light or dark, chosen for this device. */
export type Look = 'auto' | 'light' | 'dark'
const key = 'family-look'

export function readLook(): Look {
  try {
    const saved = localStorage.getItem(key)
    return saved === 'light' || saved === 'dark' ? saved : 'auto'
  } catch {
    return 'auto' // not allowed to look
  }
}

/** Puts the choice on the page; index.css and the frame of the browser follow. */
export function showLook(look: Look) {
  const root = document.documentElement
  if (look === 'auto') delete root.dataset.look
  else root.dataset.look = look
  for (const frame of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    frame.dataset.own ??= frame.media
    frame.media = look === 'auto' ? frame.dataset.own : frame.dataset.own.includes(look) ? 'all' : 'not all'
  }
}

export function chooseLook(look: Look) {
  showLook(look)
  try {
    if (look === 'auto') localStorage.removeItem(key)
    else localStorage.setItem(key, look === 'dark' ? 'dark' : 'light') // one of two words, whatever was handed in
  } catch {
    /* until the next visit */
  }
}
