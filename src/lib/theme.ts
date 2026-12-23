import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { isStill, setPoolTheme } from './pool'

export type Theme = 'light' | 'dark'

const KEY = 'ian-pana-theme'
const listeners = new Set<() => void>()
const root = () => document.documentElement

export const currentTheme = (): Theme => (root().dataset.theme === 'dark' ? 'dark' : 'light')

export const useTheme = () => useSyncExternalStore(
  (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  currentTheme,
  () => 'light' as Theme,
)

function apply(theme: Theme) {
  root().dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#04161b' : '#a9e4e8')
  setPoolTheme(theme === 'dark')
  listeners.forEach((listener) => listener())
}

/** Follows the system until the visitor picks one. */
export function watchSystemTheme() {
  const query = matchMedia('(prefers-color-scheme: dark)')
  const follow = () => {
    let chosen: string | null = null
    try { chosen = localStorage.getItem(KEY) } catch { /* storage is off */ }
    if (!chosen) apply(query.matches ? 'dark' : 'light')
  }
  query.addEventListener('change', follow)
  return () => query.removeEventListener('change', follow)
}

/** The other theme spreads in a sharp circle from exactly where the pointer let go. */
export function switchTheme(x: number, y: number) {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem(KEY, next) } catch { /* storage is off */ }
  const change = () => {
    root().classList.add('switching')
    flushSync(() => apply(next))
  }
  const done = () => root().classList.remove('switching')
  if (!document.startViewTransition || isStill()) {
    change()
    requestAnimationFrame(() => requestAnimationFrame(done))
    return
  }
  const transition = document.startViewTransition(change)
  transition.ready.then(() => {
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    root().animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 680, easing: 'cubic-bezier(.45, 0, .15, 1)', pseudoElement: '::view-transition-new(root)' },
    )
  }).catch(() => {})
  transition.finished.finally(done)
}
