import { createContext, useContext } from 'react'

// The site has three pages: the home page, and one folder for each project.
export type Page = 'home' | 'interntrack' | 'tankful'
export const pages: Page[] = ['home', 'interntrack', 'tankful']

export const PageContext = createContext<Page>('home')
export const usePage = () => useContext(PageContext)

/** Where the home folder is from this page: links and files are relative, so the site works in any folder. */
export const useHome = () => (usePage() === 'home' ? './' : '../')

/** The page a browser is on, for the dev server, which serves the same file at every address. */
export function pageFromPath(path: string): Page {
  const found = path.match(/\/(interntrack|tankful)\/?(?:index\.html)?$/)?.[1]
  return (found as Page | undefined) ?? 'home'
}
