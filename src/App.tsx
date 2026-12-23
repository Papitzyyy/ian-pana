import { useEffect, useLayoutEffect, useRef } from 'react'
import { Toaster } from 'tastie'
import { Contact } from './components/Contact'
import { Dock } from './components/Dock'
import { GymSystem } from './components/GymSystem'
import { Hero } from './components/Hero'
import { InternTrack } from './components/InternTrack'
import { Skills } from './components/Skills'
import { Tankful } from './components/Tankful'
import { setPoolTheme, startPool } from './lib/pool'
import { currentTheme, useTheme, watchSystemTheme } from './lib/theme'

export function App() {
  const water = useRef<HTMLCanvasElement>(null)
  const theme = useTheme()
  useLayoutEffect(() => {
    const stop = startPool(water.current!)
    setPoolTheme(currentTheme() === 'dark')
    return stop
  }, [])
  useEffect(watchSystemTheme, [])
  return (
    <>
      <a className="skip" href="#tankful">Skip to the work</a>
      <canvas className="water" ref={water} aria-hidden="true" />
      <main>
        <Hero />
        <Tankful />
        <InternTrack />
        <GymSystem />
        <Skills />
        <Contact />
      </main>
      <Dock />
      <Toaster position="top-center" sound={false} fill={theme === 'dark' ? '#0c3a45' : '#ffffff'} />
    </>
  )
}
