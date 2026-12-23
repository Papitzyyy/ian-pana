import { renderToString } from 'react-dom/server'
import { App } from './App'
import { me } from './content'

// Used by scripts/finish.mjs, never by the browser.
export const render = () => renderToString(<App />)
export { me }
