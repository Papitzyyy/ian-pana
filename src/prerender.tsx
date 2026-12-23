import { renderToString } from 'react-dom/server'
import { App } from './App'
import { me } from './content'
import type { Page } from './lib/page'

// Used by scripts/finish.mjs, never by the browser.
export const render = (page: Page) => renderToString(<App page={page} />)
export { me }
