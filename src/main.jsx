import { createRoot } from 'react-dom/client'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import './styles.css'
import App from './App.jsx'

addEventListener('keydown', (e) => e.key === 'Tab' && document.documentElement.classList.add('keys'), true)
addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'), true)

createRoot(document.getElementById('root')).render(<App />)
