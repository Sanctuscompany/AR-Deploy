import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { onPreloadError } from './app/newBuildReload'
import './index.css'

window.addEventListener('vite:preloadError', (e) => onPreloadError(e))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
