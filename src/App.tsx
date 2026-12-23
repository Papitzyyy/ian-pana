import { useEffect, useLayoutEffect, useRef } from 'react'
import { Toaster } from 'tastie'
import { Contact } from './components/Contact'
import { Dock } from './components/Dock'
import { Hero } from './components/Hero'
import { InternTrack } from './components/InternTrack'
import { Skills } from './components/Skills'
import { Tankful } from './components/Tankful'
import { Work } from './components/Work'
import { PageContext, type Page } from './lib/page'
import { setPoolTheme, startPool } from './lib/pool'
import { currentTheme, useTheme, watchSystemTheme } from './lib/theme'

export function App({ page }: { page: Page }) {
  const water = useRef<HTMLCanvasElement>(null)
  const theme = useTheme()
  useLayoutEffect(() => {
    const stop = startPool(water.current!)
    setPoolTheme(currentTheme() === 'dark')
    return stop
  }, [])
  useEffect(watchSystemTheme, [])
  return (
    <PageContext value={page}>
      <a className="skip" href={page === 'home' ? '#work' : `#${page}`}>{page === 'home' ? 'Skip to the work' : 'Skip to the content'}</a>
      <canvas className="water" ref={water} aria-hidden="true" />
      <main data-page={page}>
        {page === 'home' && <><Hero /><Work /><Skills /></>}
        {page === 'interntrack' && <InternTrack />}
        {page === 'tankful' && <Tankful />}
        <Contact />
      </main>
      <Dock />
      <Toaster position="top-center" sound={false} fill={theme === 'dark' ? '#0c3a45' : '#ffffff'} />
    </PageContext>
  )
}
