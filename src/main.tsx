import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { pageFromPath, pages, type Page } from './lib/page'
import './styles/base.css'
import './styles/glass.css'
import './styles/parts.css'

const root = document.getElementById('root')!
// Each built page says which one it is. The dev server serves one file everywhere, so there it is the address.
const named = root.dataset.page as Page | undefined
const page = named && pages.includes(named) ? named : pageFromPath(location.pathname)
// The built page already holds all its text, so it can be read before (or without) this script.
if (root.firstElementChild) hydrateRoot(root, <App page={page} />)
else createRoot(root).render(<App page={page} />)
