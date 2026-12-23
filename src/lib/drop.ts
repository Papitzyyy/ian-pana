// The drop of glass that marks the chosen tab. Tap a tab and it slides there, stretching on the way;
// hold it and it lifts off the bar, magnifies what is under it, and follows the finger.
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { Spring, reducedMotion } from './spring'

type Options = {
  /** The bar. Its tabs carry data-tab; the drop's own copies do not. */
  bar: RefObject<HTMLElement | null>
  drop: RefObject<HTMLElement | null>
  /** The magnified copy of the tabs inside the drop. */
  copy: RefObject<HTMLElement | null>
  active: number
  onPick: (index: number) => void
}

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function useDrop({ bar, drop, copy, active, onPick }: Options) {
  const pick = useRef(onPick)
  pick.current = onPick
  const chosen = useRef(active)
  const moveTo = useRef<(index: number, jump?: boolean) => void>(() => {})

  useBrowserLayoutEffect(() => {
    const host = bar.current, lens = drop.current, inner = copy.current
    if (!host || !lens || !inner) return
    const x = new Spring(0, 300, 23), w = new Spring(60, 300, 26), lift = new Spring(0, 420, 24)
    let tabs: Array<{ centre: number; width: number }> = []
    let running = 0, last = 0, dragging = false, startX = 0, startTime = 0, moved = false, swallow = false, settleTimer = 0

    const paint = () => {
      const speed = Math.min(1, Math.abs(x.velocity) / 2600)
      const up = lift.value
      const half = w.value / 2, wide = 1 + up * 0.13 + speed * 0.3
      lens.style.width = `${w.value}px`
      lens.style.transform = `translate3d(${x.value - half}px, 0, 0) scale(${wide}, ${1 + up * 0.17 - speed * 0.2})`
      // The tabs underneath are cut out where the drop is, so nothing shows twice.
      host.style.setProperty('--from', `${x.value - half * wide}px`)
      host.style.setProperty('--to', `${x.value + half * wide}px`)
      lens.style.setProperty('--lift', String(Math.max(0, Math.min(1, up))))
      inner.style.transformOrigin = `${x.value}px 50%`
      inner.style.transform = `translate3d(${half - x.value}px, 0, 0) scale(${1 + up * 0.1})`
    }
    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000)
      last = now
      for (const spring of [x, w, lift]) spring.step(dt)
      paint()
      if (!dragging && x.resting(0.1) && w.resting(0.1) && lift.resting(0.004)) {
        for (const spring of [x, w, lift]) spring.jump(spring.target)
        paint()
        running = 0
        return
      }
      running = requestAnimationFrame(frame)
    }
    const run = () => {
      if (running) return
      last = performance.now()
      running = requestAnimationFrame(frame)
    }
    const measure = () => {
      const box = host.getBoundingClientRect()
      const scale = box.width / host.offsetWidth || 1
      tabs = [...host.querySelectorAll<HTMLElement>('[data-tab]')].map((tab) => {
        const rect = tab.getBoundingClientRect()
        return { centre: (rect.left - box.left) / scale + rect.width / scale / 2 - host.clientLeft, width: rect.width / scale }
      })
      inner.style.width = `${host.clientWidth}px`
    }
    moveTo.current = (index, jump) => {
      const tab = tabs[index]
      if (!tab) return
      x.target = tab.centre
      w.target = tab.width
      if (jump || reducedMotion()) { x.jump(tab.centre); w.jump(tab.width); lift.jump(0); paint(); return }
      run()
    }
    const nearest = (at: number) => tabs.reduce((best, tab, i) => (Math.abs(tab.centre - at) < Math.abs(tabs[best].centre - at) ? i : best), 0)
    const place = (event: PointerEvent) => {
      const box = host.getBoundingClientRect()
      return (event.clientX - box.left) * (host.offsetWidth / box.width) - host.clientLeft
    }

    const down = (event: PointerEvent) => {
      if (event.button !== 0 || !event.isPrimary) return
      measure()
      dragging = true
      moved = false
      startX = event.clientX
      startTime = event.timeStamp
      if (reducedMotion()) return
      lift.target = 1
      x.target = tabs[nearest(place(event))].centre
      run()
    }
    const move = (event: PointerEvent) => {
      if (!dragging) return
      if (!moved) {
        if (Math.abs(event.clientX - startX) < 6) return
        moved = true
        try { host.setPointerCapture(event.pointerId) } catch { /* the pointer is already gone */ }
      }
      const at = place(event)
      const low = tabs[0].centre, high = tabs[tabs.length - 1].centre
      x.target = at < low ? low - Math.sqrt(low - at) : at > high ? high + Math.sqrt(at - high) : at
      w.target = tabs[nearest(at)].width
      if (reducedMotion()) { x.jump(x.target); w.jump(w.target); paint() }
    }
    const up = (event: PointerEvent) => {
      if (!dragging) return
      dragging = false
      const cancelled = event.type === 'pointercancel'
      const index = cancelled ? chosen.current : nearest(place(event))
      // A quick tap still shows the drop lifting on its way.
      clearTimeout(settleTimer)
      settleTimer = window.setTimeout(() => { lift.target = 0; run() }, Math.max(0, 150 - (event.timeStamp - startTime)))
      moveTo.current(index)
      if (cancelled || !moved) return
      swallow = true
      setTimeout(() => { swallow = false }, 0)
      chosen.current = index
      pick.current(index)
    }
    const click = (event: MouseEvent) => { if (swallow) { event.preventDefault(); event.stopPropagation() } }
    const still = (event: Event) => event.preventDefault()

    measure()
    moveTo.current(chosen.current, true)
    host.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    host.addEventListener('click', click, true)
    host.addEventListener('dragstart', still)
    const observer = new ResizeObserver(() => { measure(); moveTo.current(chosen.current, true) })
    observer.observe(host)
    return () => {
      cancelAnimationFrame(running)
      clearTimeout(settleTimer)
      observer.disconnect()
      host.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      host.removeEventListener('click', click, true)
      host.removeEventListener('dragstart', still)
    }
  }, [bar, drop, copy])

  useBrowserLayoutEffect(() => {
    if (chosen.current === active) return
    chosen.current = active
    moveTo.current(active)
  }, [active])
}
