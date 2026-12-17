import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { readColour, showColour } from './app/colour'
import { readLook, showLook } from './app/look'
import { lendWakeLock } from './live/shell'
import './index.css'

lendWakeLock() // inside the app on a phone or tablet
showLook(readLook())
showColour(readColour())

// A new version has replaced a part that this page had not loaded yet.
addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('reloaded'))
  if (!navigator.onLine || Date.now() - last < 60_000) return // it is not the version
  sessionStorage.setItem('reloaded', String(Date.now()))
  location.reload()
})

// The samples are in the demo build only.
const demo = import.meta.env.MODE === 'demo'
const Root = demo ? (await import('./demo/Demo')).Demo : (await import('./live/Live')).Live
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense>
      <Root />
    </Suspense>
  </StrictMode>,
)

if (import.meta.env.MODE === 'production' && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(() => {}) // then it needs the network to open, as any page
}
