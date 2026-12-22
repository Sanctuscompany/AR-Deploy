import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { installForeignDomGuard } from './app/foreignDomGuard'
import { onPreloadError } from './app/newBuildReload'
import './index.css'

installForeignDomGuard()
window.addEventListener('vite:preloadError', (e) => onPreloadError(e))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
