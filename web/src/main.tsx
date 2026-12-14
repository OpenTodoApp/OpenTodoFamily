import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { readLook, showLook } from './app/look'
import './index.css'

showLook(readLook())

// The samples are in the demo build only.
const demo = import.meta.env.MODE === 'demo'
const Root = demo ? (await import('./demo/Demo')).Demo : (await import('./live/Live')).Live
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)

if (import.meta.env.MODE === 'production' && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(() => {}) // then it needs the network to open, as any page
}
