import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const root = createRoot(document.getElementById('root')!)

// The samples are in the demo build only; a home's build has no household until it has a server.
if (import.meta.env.MODE === 'demo' || import.meta.env.DEV) {
  const { Demo } = await import('./demo/Demo')
  root.render(
    <StrictMode>
      <Demo />
    </StrictMode>,
  )
} else {
  root.render(<p style={{ padding: '2rem' }}>OpenTodoFamily</p>)
}
