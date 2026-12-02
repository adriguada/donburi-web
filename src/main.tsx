import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Shippori Mincho: weight 400 includes the Japanese glyphs in unicode-range
// slices; 600, 700 and 800 are latin only.
import '@fontsource/shippori-mincho/400.css'
import '@fontsource/shippori-mincho/latin-600.css'
import '@fontsource/shippori-mincho/latin-700.css'
import '@fontsource/shippori-mincho/latin-800.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
