import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { AI_LOGO_BOX, AI_LOGO_BUBBLE, AI_LOGO_EYES } from '../lib/aiLogo'
import { ReasoningSlide, SLIDER_EDGE, SLIDER_HEIGHT, SLIDER_MARGIN, starsPainter } from '../lib/reasoningStars'

export type Reasoning = 'low' | 'medium' | 'high'
export const reasoningLevels: Array<{ value: Reasoning; label: string; description: string }> = [
  { value: 'low', label: 'Low', description: 'Fastest, short answers' },
  { value: 'medium', label: 'Mid', description: 'Balanced' },
  { value: 'high', label: 'High', description: 'Thinks longer on hard questions' },
]
const levels = reasoningLevels.map((level) => level.value)

/**
 * InternTrack's Reasoning slider, copied from the app: swipe the AI logo between Low, Mid and High, or tap a
 * word. The starry red grows behind the logo.
 */
export function ReasoningSlider({ value, onChange, dark }: { value: Reasoning; onChange: (value: Reasoning) => void; dark: boolean }) {
  const track = useRef<HTMLDivElement>(null)
  const logo = useRef<HTMLSpanElement>(null)
  const face = useRef<SVGSVGElement>(null)
  const eyes = useRef<SVGPathElement>(null)
  const isDark = useRef(dark)
  const [slide] = useState(() => new ReasoningSlide(Math.max(0, levels.indexOf(value))))
  const [near, setNear] = useState(slide.near)

  useEffect(() => { isDark.current = dark }, [dark])
  useEffect(() => {
    const level = levels.indexOf(value)
    if (!slide.held && level >= 0 && Math.round(slide.to * 2) !== level) slide.go(level)
  }, [slide, value])

  useLayoutEffect(() => {
    const box = track.current
    if (!box) return
    const canvas = document.createElement('canvas')
    canvas.className = 'rs-stars'
    box.prepend(canvas)
    const gl = canvas.getContext('webgl', { antialias: false })
    let paint: ReturnType<typeof starsPainter> | null = null
    // Without a graphics chip the plain track stays, and everything still works.
    try { if (gl) paint = starsPainter(gl) } catch { paint = null }
    box.toggleAttribute('data-drawn', Boolean(paint))
    const lost = () => { paint = null; box.removeAttribute('data-drawn') }
    canvas.addEventListener('webglcontextlost', lost)
    const lessMotion = matchMedia('(prefers-reduced-motion: reduce)')
    let request = 0, last = 0, width = 0, shown = slide.near, still = ''
    // Off screen, nothing is drawn.
    let seen = true
    const watch = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting })
    watch.observe(box)
    const draw = (now: number) => {
      request = requestAnimationFrame(draw)
      const seconds = last ? Math.max(0, Math.min(0.05, (now - last) / 1000)) : 0
      last = now
      if (!seen || !box.clientWidth) return
      if (box.clientWidth !== width) {
        width = box.clientWidth
        const sharp = Math.min(3, Math.max(2, devicePixelRatio || 1))
        canvas.width = Math.round((width + SLIDER_MARGIN * 2) * sharp)
        canvas.height = Math.round((SLIDER_HEIGHT + SLIDER_MARGIN * 2) * sharp)
        canvas.style.width = `${width + SLIDER_MARGIN * 2}px`
        canvas.style.height = `${SLIDER_HEIGHT + SLIDER_MARGIN * 2}px`
        still = ''
      }
      slide.step(seconds, width, lessMotion.matches)
      if (slide.near !== shown) setNear(shown = slide.near)
      const frame = slide.frame(width)
      const picture = `${frame.x} ${width} ${isDark.current}`
      if (lessMotion.matches && picture === still) return
      still = picture
      paint?.(frame, width, isDark.current, canvas.width, canvas.height)
      box.style.setProperty('--filled', `${frame.level > 0.02 ? frame.x : 0}px`)
      if (logo.current) logo.current.style.transform = `translateX(${frame.x}px) scale(${frame.logo.scaleX}, ${frame.logo.scaleY})`
      if (face.current) face.current.style.transform = `rotate(${frame.logo.turn}deg)`
      if (eyes.current) eyes.current.style.transform = `translateX(${frame.eyes.x}px) scale(${frame.eyes.scaleX}, ${frame.eyes.scaleY})`
    }
    draw(performance.now())
    return () => {
      cancelAnimationFrame(request)
      watch.disconnect()
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.remove()
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [slide])

  const choose = (level: number) => {
    const next = Math.max(0, Math.min(levels.length - 1, level))
    slide.go(next)
    onChange(levels[next])
  }
  const finger = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return [(event.clientX - box.left) * (event.currentTarget.clientWidth / box.width), event.currentTarget.clientWidth, event.timeStamp] as const
  }
  const letGo = (event: PointerEvent<HTMLDivElement>) => { if (slide.held) onChange(levels[slide.drop(event.timeStamp)]) }

  return (
    <div className="rs">
      <div className="rs-heading"><span>Reasoning</span><small key={near}>{reasoningLevels[near].description}</small></div>
      <div
        ref={track} className="rs-track"
        role="slider" tabIndex={0} aria-label="Reasoning" aria-valuemin={0} aria-valuemax={levels.length - 1} aria-valuenow={near} aria-valuetext={reasoningLevels[near].label}
        onPointerDown={(event) => { if (event.button === 0) { event.currentTarget.setPointerCapture(event.pointerId); slide.grab(...finger(event)) } }}
        onPointerMove={(event) => slide.drag(...finger(event))}
        onPointerUp={letGo} onPointerCancel={letGo}
        onKeyDown={(event) => {
          const now = Math.round(slide.to * 2)
          const next = ({ ArrowRight: now + 1, ArrowUp: now + 1, ArrowLeft: now - 1, ArrowDown: now - 1, Home: 0, End: levels.length - 1 } as Record<string, number | undefined>)[event.key]
          if (next === undefined) return
          event.preventDefault()
          choose(next)
        }}
      >
        <span ref={logo} className="rs-logo" aria-hidden="true">
          <svg ref={face} viewBox={AI_LOGO_BOX}>
            {!dark && <path d={AI_LOGO_BUBBLE} fill="#800000" stroke="#800000" strokeWidth="4.6" strokeLinejoin="round" />}
            <path d={AI_LOGO_BUBBLE} fill="#FFF8F0" stroke="#FFF8F0" strokeWidth="1.2" strokeLinejoin="round" />
            <path ref={eyes} d={AI_LOGO_EYES} fill="#800000" />
          </svg>
        </span>
      </div>
      <div className="rs-labels">
        {reasoningLevels.map((level, index) => (
          <button key={level.value} type="button" tabIndex={-1} className={near === index ? 'active' : undefined} style={{ left: `calc(${SLIDER_EDGE}px + (100% - ${SLIDER_EDGE * 2}px) * ${index / 2})` }} onClick={() => choose(index)}>{level.label}</button>
        ))}
      </div>
    </div>
  )
}
