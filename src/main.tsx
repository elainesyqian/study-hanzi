import '@fontsource-variable/inter/wght.css'
import '@fontsource/noto-serif-sc/latin-400.css'
import '@fontsource/noto-serif-sc/latin-600.css'
import { Analytics } from '@vercel/analytics/react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <Analytics />
  </>,
)
