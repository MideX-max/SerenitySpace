import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// An open tab can request a code chunk from the previous release.
// Offer a reload instead of dropping a draft or looping on a failed download.
window.addEventListener('vite:preloadError', event => {
  if (window.confirm('This page could not load. A new version may be available. Reload now? Unsaved changes will be lost.')) {
    event.preventDefault()
    window.location.reload()
  }
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
