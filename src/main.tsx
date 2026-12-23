import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import './styles/base.css'
import './styles/glass.css'
import './styles/parts.css'

const root = document.getElementById('root')!
// The built page already holds all its text, so it can be read before (or without) this script.
if (root.firstElementChild) hydrateRoot(root, <App />)
else createRoot(root).render(<App />)
