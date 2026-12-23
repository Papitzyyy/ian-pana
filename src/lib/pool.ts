// Runs the water: one clock, one pointer and one list of ripples for the whole page.
import { castLetters, createLetters, type Look, type Shape } from './letters'
import { MAX_RIPPLES, createWater, type Pool } from './water'

const pool: Pool = {
  time: 40, dark: 0, tile: 132, width: 1, height: 1, pointerX: -999, pointerY: -999,
  hush: 1e6, wake: 1e6, drift: 0, quiet: [0, 0, 0, 0], ripples: [],
}

type Drop = { x: number; y: number; vx: number; vy: number; r: number; want: number }

let water: Awaited<ReturnType<typeof createWater>> = null
let letters: Awaited<ReturnType<typeof createLetters>> = null
/** Settles once the water is running, or has turned out to be impossible here. */
let ready: Promise<boolean> = Promise.resolve(false)
let waterCanvas: HTMLCanvasElement | null = null
let lettersCanvas: HTMLCanvasElement | null = null
let heading: HTMLElement | null = null
let hero: HTMLElement | null = null
let words: HTMLElement | null = null
/** The last section and its words: the water plays again around them. */
let closing: HTMLElement | null = null
let closingWords: Element | null = null
let shape: Shape | null = null
let quality = 1
let running = 0
let last = 0
let busyUntil = 0
let introStart = -1
let still = false
let queued = false
let pointerInside = false
let targetX = -999, targetY = -999
const bead: Drop = { x: 0, y: 0, vx: 0, vy: 0, r: 0, want: 0 }
let slowFrames = 0
/** Too slow to move here: the water stays a picture, redrawn only when the page has come to rest. */
let tired = false
let crawl = 0
let chances = 1

const root = () => document.documentElement
export const isStill = () => still

const easeOut = (x: number) => 1 - (1 - x) ** 3
/** Runs past the end and settles: glass that has just poured. */
const settle = (x: number) => (x >= 1 ? 1 : 1 - Math.exp(-6.2 * x) * Math.cos(8.4 * x) * (1 - x ** 6))

const INTRO = 1.9
/** Must match the media query for the plain name in parts.css. */
const SMALL = '(max-width: 760px), (max-height: 480px)'

function look(now: number): Look {
  if (!shape) return { thin: 0, wave: 0, melt: 1, drops: [] }
  const k = shape.fontSize
  const wave = still ? k * 0.012 : k * 0.026
  const drops: Look['drops'] = []
  let thin = 0
  const t = introStart < 0 ? INTRO : (now - introStart) / 1000
  if (t < INTRO && !still) {
    thin = shape.bevel * 1.3 * (1 - settle(Math.max(0, t - 0.36) / (INTRO - 0.36)))
    const count = Math.min(12, shape.seeds.length)
    for (let i = 0; i < count; i++) {
      const [x, y] = shape.seeds[Math.floor((i + 0.5) * shape.seeds.length / count)]
      const delay = (i % 5) * 0.045
      const fall = easeOut(Math.min(1, Math.max(0, (t - delay) / 0.74)))
      const grow = Math.min(1, t / 0.25) * Math.max(0, 1 - Math.max(0, t - 0.9) / 0.6)
      const side = Math.sin(i * 12.9) * k * 0.55
      drops.push([x + side * (1 - fall), y - (0.42 + 0.3 * Math.abs(Math.sin(i * 4.7))) * k * (1 - fall), k * (0.055 + 0.05 * Math.abs(Math.sin(i * 7.3))) * grow])
    }
  }
  if (bead.r > 0.5) drops.push([bead.x, bead.y, bead.r])
  return { thin, wave, melt: k * 0.13, drops }
}

function step(dt: number) {
  // The bead of glass under the pointer: it is pulled along and swings a little past.
  const gain = 150, drag = 17
  bead.vx += ((targetX - bead.x) * gain - bead.vx * drag) * dt
  bead.vy += ((targetY - bead.y) * gain - bead.vy * drag) * dt
  bead.x += bead.vx * dt
  bead.y += bead.vy * dt
  bead.r += (bead.want - bead.r) * Math.min(1, dt * 9)
}

function paint(now: number) {
  pool.drift = still ? 0 : scrollY * 0.32
  const heroBox = hero?.getBoundingClientRect()
  const heroSeen = heroBox ? heroBox.bottom > 0 : false
  pool.hush = heroBox ? heroBox.bottom : -1e4
  pool.wake = closing ? closing.getBoundingClientRect().top : 1e6
  // The water stays calm right under the words, so they are easy to read.
  const calm = (heroSeen ? words : closingWords)?.getBoundingClientRect()
  pool.quiet = calm ? [calm.left + calm.width / 2, calm.top + calm.height / 2, calm.width / 2, calm.height / 2] : [0, 0, 0, 0]
  water?.draw(pool)
  if (letters && lettersCanvas && shape && heroSeen) {
    const box = lettersCanvas.getBoundingClientRect()
    if (box.bottom > 0 && box.top < pool.height) letters.draw(pool, look(now), box.left, box.top)
  }
}

/** A still picture is better than a slow page. */
function rest() {
  tired = still = true
  crawl = slowFrames = 0
  quality = 0.6
  bead.r = bead.want = 0
  pool.ripples = []
  root().dataset.tired = ''
  cancelAnimationFrame(running)
  resize()
  // Something else may have kept the computer busy for a moment, so the water gets one more try.
  if (chances-- > 0) setTimeout(() => {
    if (!water || !tired || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    tired = still = false
    delete root().dataset.tired
    last = performance.now()
    running = requestAnimationFrame(frame)
  }, 4000)
}

function frame(now: number) {
  running = requestAnimationFrame(frame)
  const heroSeen = pool.hush > 0
  // Far from the name and with nobody touching the water, half the frames look the same.
  if (!heroSeen && now > busyUntil && now - last < 30) return
  const gap = now - last
  last = now
  const dt = Math.min(0.05, gap / 1000)
  pool.time += dt * 0.82
  pool.ripples = pool.ripples.filter((ripple) => pool.time - ripple.start < 3.4)
  for (let i = 0; i < 3; i++) step(dt / 3)
  paint(now)

  // A computer that can't keep up gets softer water first, and then water that rests.
  crawl = gap > 100 && gap < 1500 ? crawl + 1 : Math.max(0, crawl - 1)
  if (crawl > 7) return rest()
  if (heroSeen && gap < 200) {
    slowFrames = gap > 27 ? slowFrames + 1 : Math.max(0, slowFrames - 0.5)
    if (slowFrames > 26) {
      slowFrames = 0
      if (quality > 0.5) { quality -= 0.2; resize() }
      else if (gap > 48) return rest()
    }
  }
}

/** One picture, for people who asked for less motion. */
function paintOnce() {
  if (queued) return
  queued = true
  requestAnimationFrame((now) => { queued = false; paint(now) })
}

function resize() {
  pool.width = innerWidth
  // On phones the canvas is taller than the window, so it still fills it when the address bar slides away.
  pool.height = waterCanvas?.clientHeight || innerHeight
  pool.tile = Math.max(84, Math.min(138, innerWidth * 0.096))
  water?.resize(pool.width, pool.height, Math.max(0.3, 0.55 * quality))
  if (letters && lettersCanvas && heading) {
    const box = lettersCanvas.getBoundingClientRect()
    if (box.width > 10) {
      shape = castLetters(heading, box)
      if (shape) letters.setShape(shape, Math.max(1, Math.min(devicePixelRatio || 1, 2) * quality))
    }
  }
  if (still) paintOnce()
}

/** A ring that spreads from this point of the window. */
export function splash(x: number, y: number, strength = 1) {
  if (still) return
  pool.ripples.push({ x, y, start: pool.time, strength })
  if (pool.ripples.length > MAX_RIPPLES) pool.ripples.shift()
  busyUntil = performance.now() + 2600
}

/** Repaints at once, so a theme change never shows one frame of the old water. */
export function setPoolTheme(dark: boolean) {
  pool.dark = dark ? 1 : 0
  if (water) paint(performance.now())
}

const nextFrame = () => new Promise<void>((next) => requestAnimationFrame(() => setTimeout(next)))

/** Waits until something is really on the screen, which can be much later than the first frame. */
function firstPaint() {
  if (!PerformanceObserver.supportedEntryTypes?.includes('paint')) return nextFrame()
  return new Promise<void>((next) => {
    const timer = setTimeout(next, 1500)
    new PerformanceObserver((_, observer) => { observer.disconnect(); clearTimeout(timer); next() }).observe({ type: 'paint', buffered: true })
  })
}

export function startPool(canvas: HTMLCanvasElement) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  still = reduce.matches
  waterCanvas = canvas
  closing = document.getElementById('contact')
  closingWords = closing?.firstElementChild ?? null
  let gone = false
  // The words come first, then the buttons and the dock, then the water, then the glass letters.
  // The first time a browser draws all this it needs a moment, and nobody should have to wait to read.
  ready = firstPaint().then(() => {
    root().dataset.painted = ''
    return nextFrame()
  }).then(() => createWater(canvas)).catch(() => null).then((made) => {
    if (gone || !made) return false
    water = made
    if (made.byProcessor) { chances = 0; rest() } else resize()
    last = performance.now()
    paint(last)
    root().dataset.water = 'on'
    if (still) paintOnce(); else running = requestAnimationFrame(frame)
    return true
  })

  let previousX = 0, previousY = 0, travelled = 0
  const move = (event: PointerEvent) => {
    pool.pointerX = event.clientX
    pool.pointerY = event.clientY
    if (still) return
    busyUntil = performance.now() + 900
    travelled += Math.hypot(event.clientX - previousX, event.clientY - previousY)
    previousX = event.clientX
    previousY = event.clientY
    // A finger or pointer pulled through the water leaves small rings behind it.
    if (travelled > 130) { travelled = 0; splash(event.clientX, event.clientY, 0.22) }
    if (!lettersCanvas || !shape) return
    const box = lettersCanvas.getBoundingClientRect()
    targetX = event.clientX - box.left
    targetY = event.clientY - box.top
    const inside = event.pointerType !== 'touch' && targetX > 0 && targetY > shape.fontSize * 0.2 && targetX < box.width && targetY < box.height - shape.fontSize * 0.2
    if (inside && !pointerInside && bead.r < 2) { bead.x = targetX; bead.y = targetY; bead.vx = bead.vy = 0 }
    pointerInside = inside
    bead.want = inside ? shape.fontSize * 0.115 : 0
  }
  const press = (event: PointerEvent) => {
    const target = event.target as Element | null
    if (target?.closest('a, button, input, [role=slider], [data-dry]')) return
    splash(event.clientX, event.clientY, 0.95)
  }
  const leave = () => { bead.want = 0; pointerInside = false; pool.pointerX = pool.pointerY = -999 }
  let timer = 0, pause = 0
  const scroll = () => {
    if (tired) { clearTimeout(pause); pause = window.setTimeout(paintOnce, 160) }
    else if (still) paintOnce()
    else busyUntil = performance.now() + 500
  }
  const resized = () => { clearTimeout(timer); timer = window.setTimeout(resize, 90) }
  const motion = () => {
    still = reduce.matches || tired
    cancelAnimationFrame(running)
    if (!water) return
    if (still) paintOnce(); else { last = performance.now(); running = requestAnimationFrame(frame) }
  }

  addEventListener('pointermove', move, { passive: true })
  addEventListener('pointerdown', press, { passive: true })
  root().addEventListener('pointerleave', leave)
  addEventListener('scroll', scroll, { passive: true })
  addEventListener('resize', resized)
  reduce.addEventListener('change', motion)
  return () => {
    gone = true
    cancelAnimationFrame(running)
    removeEventListener('pointermove', move)
    removeEventListener('pointerdown', press)
    root().removeEventListener('pointerleave', leave)
    removeEventListener('scroll', scroll)
    removeEventListener('resize', resized)
    reduce.removeEventListener('change', motion)
    delete root().dataset.water
    water = null
  }
}

/** Casts the heading in glass. Until this succeeds the page shows ordinary letters. */
export async function pourLetters(parts: { section: HTMLElement; title: HTMLElement; canvas: HTMLCanvasElement; words: HTMLElement }) {
  hero = parts.section
  heading = parts.title
  words = parts.words
  lettersCanvas = parts.canvas
  // At phone size the glare and shadow of the glass hide the shapes of the letters: plain ones stay.
  if (matchMedia(SMALL).matches) return false
  const style = getComputedStyle(parts.title)
  const [running, made] = await Promise.all([
    ready,
    ready.then((flowing) => (flowing ? nextFrame().then(() => createLetters(parts.canvas)) : null)).catch(() => null),
    document.fonts.load(`${style.fontWeight} expanded 100px ${style.fontFamily}`, parts.title.textContent ?? '').catch(() => []),
  ])
  if (!running || !made || lettersCanvas !== parts.canvas) return false
  letters = made
  resize()
  if (!shape) return false
  // On a slow computer the plain letters are already there: the glass then takes their place at once.
  introStart = Number(style.opacity) > 0 ? -1 : performance.now()
  paint(performance.now())
  return true
}
