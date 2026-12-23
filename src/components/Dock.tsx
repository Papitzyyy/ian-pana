import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Clock, Drop, Home, Mail, Message, PuzzlePiece, Rocket, type JiggiconHandle } from 'jiggicons-react'
import { useDrop } from '../lib/drop'
import { useLens } from '../lib/lens'
import { isStill, splash } from '../lib/pool'
import { jiggle } from '../lib/spring'
import { usePage, type Page } from '../lib/page'
import { switchTheme, useTheme } from '../lib/theme'
import type { Jiggly } from './ui'

type Place = { id: string; label: string; icon: Jiggly; href?: string }

// On a project page, Home leads back to the home page; every other place is on the page itself.
const placesOf: Record<Page, Place[]> = {
  home: [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'work', label: 'Work', icon: Rocket },
    { id: 'skills', label: 'Skills', icon: PuzzlePiece },
    { id: 'contact', label: 'Contact', icon: Mail },
  ],
  interntrack: [
    { id: 'home', label: 'Home', icon: Home, href: '../' },
    { id: 'interntrack', label: 'InternTrack', icon: Clock },
    { id: 'playground', label: 'Try the AI', icon: Message },
    { id: 'contact', label: 'Contact', icon: Mail },
  ],
  tankful: [
    { id: 'home', label: 'Home', icon: Home, href: '../' },
    { id: 'tankful', label: 'Tankful', icon: Drop },
    { id: 'install', label: 'Set up', icon: PuzzlePiece },
    { id: 'contact', label: 'Contact', icon: Mail },
  ],
}

function useCurrentPlace(places: Place[]) {
  const first = Math.max(0, places.findIndex((place) => !place.href))
  const [current, setCurrent] = useState(first)
  const held = useRef<{ index: number; until: number } | null>(null)
  useEffect(() => {
    let queued = 0
    const look = () => {
      queued = 0
      if (held.current) {
        if (performance.now() < held.current.until) return
        held.current = null
      }
      const line = innerHeight * 0.42
      let found = first
      places.forEach((place, i) => {
        if (place.href) return
        const top = document.getElementById(place.id)?.getBoundingClientRect().top ?? Infinity
        if (top <= line) found = i
      })
      // The last section is short: at the very bottom it is always the one being read.
      if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) found = places.length - 1
      setCurrent(found)
    }
    const onScroll = () => { queued ||= requestAnimationFrame(look) }
    const arrived = () => { held.current = null; look() }
    look()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('scrollend', arrived)
    addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(queued)
      removeEventListener('scroll', onScroll)
      removeEventListener('scrollend', arrived)
      removeEventListener('resize', onScroll)
    }
  }, [places, first])
  const go = (index: number) => {
    const place = places[index]
    if (place.href) { location.href = place.href; return }
    const section = document.getElementById(place.id)
    if (!section) return
    held.current = { index, until: performance.now() + 1600 }
    setCurrent(index)
    const top = index === first ? 0 : section.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(section).scrollMarginTop || '0')
    scrollTo({ top, behavior: isStill() ? 'auto' : 'smooth' })
    history.replaceState(null, '', `#${place.id}`)
    const heading = section.querySelector<HTMLElement>('h1, h2')
    heading?.setAttribute('tabindex', '-1')
    heading?.focus({ preventScroll: true })
  }
  return { current, go }
}

export function Dock() {
  const places = placesOf[usePage()]
  const { current, go } = useCurrentPlace(places)
  const bar = useRef<HTMLDivElement>(null), drop = useRef<HTMLSpanElement>(null), copy = useRef<HTMLSpanElement>(null)
  const icons = useRef<Array<JiggiconHandle | null>>([])
  const pick = (index: number) => { icons.current[index]?.play(); go(index) }
  useDrop({ bar, drop, copy, active: current, onPick: pick })
  useLens(bar, { band: 24, strength: 64 })
  const click = (event: MouseEvent, index: number) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    pick(index)
  }
  return (
    <nav className="dock" aria-label="Sections">
      <div className="dock-bar glass" ref={bar} data-dry>
        <div className="drop-base">
          {places.map(({ id, label, icon: Icon }, i) => (
            <a key={id} href={places[i].href ?? `#${id}`} data-tab aria-current={i === current ? 'true' : undefined} onClick={(event) => click(event, i)}>
              <Icon size={24} variant="outline" animate="none" /><span>{label}</span>
            </a>
          ))}
        </div>
        <span className="drop" ref={drop} aria-hidden="true">
          <span className="drop-copy" ref={copy}>
            {places.map(({ id, label, icon: Icon }, i) => <span key={id}><Icon ref={(handle) => { icons.current[i] = handle }} size={24} variant="solid" animate="none" /><span>{label}</span></span>)}
          </span>
        </span>
      </div>
      <ThemeSwitch />
    </nav>
  )
}

function ThemeSwitch() {
  const theme = useTheme()
  const button = useRef<HTMLButtonElement>(null)
  useLens(button, { band: 20, strength: 56 })
  return (
    <button
      ref={button} type="button" className="dock-theme glass" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        // A key press has no place on the screen, so it starts from the button.
        const x = event.detail ? event.clientX : box.left + box.width / 2
        const y = event.detail ? event.clientY : box.top + box.height / 2
        switchTheme(x, y)
        splash(x, y, 1)
        jiggle(event.currentTarget, 1.4)
      }}
    >
      <svg className="sun-moon" width="25" height="25" viewBox="0 0 24 24" aria-hidden="true">
        <mask id="bite"><rect width="24" height="24" fill="#fff" /><circle className="bite" cx="25" cy="3" r="7.4" fill="#000" /></mask>
        <circle className="disc" cx="12" cy="12" r="5" fill="currentColor" mask="url(#bite)" />
        <g className="rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 1.9v1.8M12 20.3v1.8M1.9 12h1.8M20.3 12h1.8M4.9 4.9l1.2 1.2M17.9 17.9l1.2 1.2M4.9 19.1l1.2-1.2M17.9 6.1l1.2-1.2" /></g>
      </svg>
    </button>
  )
}
