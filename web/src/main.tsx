import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

// The samples are in the demo build only.
const demo = import.meta.env.MODE === 'demo'
const Root = demo ? (await import('./demo/Demo')).Demo : (await import('./live/Live')).Live
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
