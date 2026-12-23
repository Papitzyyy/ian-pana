// Tankful's own widget, rebuilt for this page from the playground on tankful.tech (MIT, same author):
// the same colours, the same four displays, the same hover, pin and drag to an edge.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import antigravity from '../assets/antigravity.webp'
import claude from '../assets/claude.webp'
import codex from '../assets/codex.webp'
import { jiggle, reducedMotion } from '../lib/spring'

type Plan = { name: string; plan?: string; image: string; colour: string; rainbow?: boolean; five: number; week: number; fiveReset: number; weekReset: number; cost: number }
const START: Plan[] = [
  { name: 'Claude', image: claude, colour: 'var(--claude)', five: 28, week: 16, fiveReset: 172 * 60, weekReset: (5 * 24 + 14) * 3600, cost: 9 },
  { name: 'Codex', plan: 'Plus', image: codex, colour: 'var(--codex)', five: 64, week: 41, fiveReset: 47 * 60, weekReset: 52 * 3600, cost: 12 },
  { name: 'Antigravity', image: antigravity, colour: '#328aff', rainbow: true, five: 0, week: 6, fiveReset: 300 * 60, weekReset: 150 * 3600, cost: 8 },
]
const DISPLAYS = ['Smooth line', 'Segmented', 'Minimal', 'Slim lines']
const PROMPTS = ['Fix the login bug', 'Write tests for the time clock', 'Explain this error', 'Tidy up the API', 'Make the button jiggle']

type Place = { edge: 'top' | 'left' | 'right' | 'none'; x: number; y: number }
type Line = { key: number; text: string; mine?: boolean; warn?: boolean }

const until = (seconds: number) => {
  const d = Math.floor(seconds / 86400), h = Math.floor((seconds % 86400) / 3600), m = Math.floor((seconds % 3600) / 60)
  return d ? `${d}d ${h}h` : `${h}h ${m}m`
}
const Glyph = ({ d, fill }: { d: string; fill?: boolean }) => <svg viewBox="0 0 24 24" className={fill ? 'filled' : undefined} aria-hidden="true"><path d={d} /></svg>

function Ring({ plan, value, image }: { plan: Plan; value: number; image?: boolean }) {
  return <span className={plan.rainbow ? 'ring rainbow' : 'ring'} style={{ '--v': value, '--col': plan.colour } as CSSProperties}>{image && <img src={plan.image} alt="" loading="lazy" />}</span>
}

export function TankfulWidget() {
  const [plans, setPlans] = useState(START)
  const [selected, setSelected] = useState(0)
  const [left, setLeft] = useState(true)
  const [display, setDisplay] = useState(2)
  const [open, setOpen] = useState(true)
  const [pinned, setPinned] = useState(false)
  const [compare, setCompare] = useState(false)
  const [light, setLight] = useState(false)
  const [place, setPlace] = useState<Place>({ edge: 'top', x: 0, y: 0 })
  const [zone, setZone] = useState<Place['edge'] | null>(null)
  const [moving, setMoving] = useState(false)
  const [lines, setLines] = useState<Line[]>([{ key: 0, text: 'Pick an app to send it a prompt.' }])
  const [width, setWidth] = useState(1100)
  const desk = useRef<HTMLDivElement>(null), widget = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null)
  const shell = useRef<HTMLDivElement>(null), spread = useRef<HTMLDivElement>(null)
  const leaving = useRef(0), dragged = useRef(false), lineKey = useRef(0)

  const shown = (used: number) => (left ? 100 - used : used)
  const plan = plans[selected]
  const side = place.edge === 'left' || place.edge === 'right'
  const scale = Math.min(1, (width - (side ? 96 : 16)) / 430)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(desk.current!)
    const timer = setInterval(() => setPlans((all) => all.map((item) => ({
      ...item,
      ...(item.fiveReset > 30 ? { fiveReset: item.fiveReset - 30 } : { fiveReset: 300 * 60, five: 0 }),
      weekReset: Math.max(0, item.weekReset - 30),
    }))), 30_000)
    return () => { observer.disconnect(); clearInterval(timer); clearTimeout(leaving.current) }
  }, [])

  const show = () => { clearTimeout(leaving.current); if (!moving) setOpen(true) }
  const hide = useCallback((after = 350) => {
    clearTimeout(leaving.current)
    leaving.current = window.setTimeout(() => setOpen(false), after)
  }, [])
  const leave = (event: PointerEvent) => { if (event.pointerType === 'mouse' && !pinned) hide() }
  const pick = (index: number) => { setSelected(index); setCompare(false) }
  const say = (text: string, extra: Partial<Line> = {}) => setLines((all) => [...all.slice(-3), { key: ++lineKey.current, text, ...extra }])

  const send = (index: number) => {
    const item = plans[index]
    pick(index)
    if (item.five >= 100) { say(`You’ve hit your ${item.name} limit. Resets in ${until(item.fiveReset)}.`, { warn: true }); return }
    const five = Math.min(100, item.five + item.cost)
    say(PROMPTS[lineKey.current % PROMPTS.length], { mine: true })
    setPlans((all) => all.map((one, i) => (i === index ? { ...one, five, week: Math.min(100, one.week + Math.ceil(one.cost / 3)) } : one)))
    setTimeout(() => say(five >= 100 ? `${item.name}: that was your last one for now.` : five >= 85 ? `${item.name}: done. Careful, you’re almost out.` : `${item.name}: done.`, { warn: five >= 85 }), 420)
    jiggle(shell.current, 0.35)
  }

  // The other theme spreads through the widget from its button, like the real app.
  const switchLight = (button: HTMLElement) => {
    const box = shell.current!.getBoundingClientRect(), at = button.getBoundingClientRect()
    const x = (at.left + at.width / 2 - box.left) / scale, y = (at.top + at.height / 2 - box.top) / scale
    if (reducedMotion()) { setLight(!light); return }
    const paint = spread.current!
    paint.style.background = light ? 'linear-gradient(180deg, #191a20, #07080a 42%, #111217)' : 'linear-gradient(180deg, #fff, #e8ebf3 42%, #f9f9fc)'
    paint.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(640px at ${x}px ${y}px)`] }, { duration: 560, easing: 'cubic-bezier(.6, 0, .2, 1)' }).finished.then(() => setLight(!light), () => {})
  }

  // Drag it anywhere. Near an edge it takes that edge's layout.
  const startDrag = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !event.isPrimary || (event.target as Element).closest('button:not(.pv)')) return
    const area = desk.current!.getBoundingClientRect()
    const piece = (side ? strip.current : widget.current)!
    const box = piece.getBoundingClientRect()
    const from = { x: event.clientX, y: event.clientY }
    let started = false, near: Place['edge'] | null = null
    dragged.current = false
    clearTimeout(leaving.current)
    const clamp = (value: number, high: number) => Math.max(0, Math.min(high, value))
    const move = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== event.pointerId) return
      const dx = next.clientX - from.x, dy = next.clientY - from.y
      if (!started) {
        if (Math.hypot(dx, dy) < 5) return
        started = true
        dragged.current = true
        setMoving(true)
        if (!pinned || side) setOpen(false)
      }
      const x = clamp(box.left - area.left + dx, area.width - box.width), y = clamp(box.top - area.top + dy, area.height - box.height)
      piece.style.translate = `${x - (box.left - area.left)}px ${y - (box.top - area.top)}px`
      const px = next.clientX - area.left, py = next.clientY - area.top
      near = px < 64 ? 'left' : px > area.width - 64 ? 'right' : py < 56 ? 'top' : null
      setZone(near)
    }
    const end = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== event.pointerId) return
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', end)
      removeEventListener('pointercancel', end)
      setZone(null)
      setMoving(false)
      piece.style.translate = ''
      if (!started) return
      setTimeout(() => { dragged.current = false }, 0)
      if (next.type === 'pointercancel') return
      const px = next.clientX - area.left, py = next.clientY - area.top
      if (near === 'left' || near === 'right') setPlace({ edge: near, x: 0, y: clamp(py - 70, area.height - 170) })
      else if (near === 'top') setPlace({ edge: 'top', x: 0, y: 0 })
      else {
        const centre = side ? px : box.left - area.left + (next.clientX - from.x) + box.width / 2
        const top = side ? py - 24 : box.top - area.top + (next.clientY - from.y)
        const half = 215 * scale
        setPlace({ edge: 'none', x: Math.max(half, Math.min(area.width - half, centre)), y: clamp(top, area.height - 330 * scale) })
      }
      if (pinned) setOpen(true)
    }
    addEventListener('pointermove', move)
    addEventListener('pointerup', end)
    addEventListener('pointercancel', end)
  }

  const pills = plans.map((item, i) => (
    <button
      key={item.name} type="button" className="pv" data-sel={(i === selected && !compare) || undefined}
      aria-label={`${item.name}, ${shown(item.five)}% ${left ? 'left' : 'used'}`} aria-pressed={i === selected}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') { show(); pick(i) } }}
      onClick={() => {
        if (dragged.current) return
        clearTimeout(leaving.current)
        // The same app again closes the panel; another app opens it there.
        const same = i === selected && open && pinned
        pick(i)
        setPinned(!same)
        setOpen(!same)
      }}
    ><Ring plan={item} value={shown(item.five)} image /><span>{shown(item.five)}%</span></button>
  ))

  const limits = [{ name: '5 hours', long: '5-hour window', used: plan.five, reset: plan.fiveReset }, { name: 'Weekly', long: 'Weekly limit', used: plan.week, reset: plan.weekReset }]
  const soonest = plans.flatMap((item) => [{ name: item.name, kind: '5-hour limit', at: item.fiveReset }, { name: item.name, kind: 'weekly limit', at: item.weekReset }]).sort((a, b) => a.at - b.at)[0]
  const look: CSSProperties = side
    ? { top: `min(${place.y}px, calc(100% - ${Math.round(330 * scale)}px))`, [place.edge]: width < 700 ? 72 : 126, transform: `scale(${scale})`, transformOrigin: `top ${place.edge}` }
    : place.edge === 'none'
      ? { left: place.x, top: place.y, transform: `translateX(-50%) scale(${scale})`, transformOrigin: 'top center' }
      : { left: '50%', top: 14, transform: `translateX(-50%) scale(${scale})`, transformOrigin: 'top center' }

  return (
    <div className="desk slab" ref={desk} data-moving={moving || undefined} data-dry onDragStart={(event) => event.preventDefault()}>
      <span className="zone" data-edge={zone ?? undefined} />
      {side && (
        <div className={light ? 'tk-strip tk-look light' : 'tk-strip tk-look'} ref={strip} data-edge={place.edge} data-small={width < 700 || undefined} style={{ top: place.y }} onPointerDown={startDrag} onPointerLeave={leave}>{pills}</div>
      )}
      <div
        className={`tk tk-look ${light ? 'light' : ''}`} ref={widget} style={look}
        data-open={open || undefined} data-side={side || undefined} data-compare={compare || undefined}
        onPointerEnter={(event) => { if (event.pointerType === 'mouse') show() }} onPointerLeave={leave}
        onKeyDown={(event) => { if (event.key === 'Escape') { setPinned(false); setOpen(false) } }}
      >
        <div className="tk-shell" ref={shell}>
          <div className="tk-spread" ref={spread} />
          <div className="tk-top" onPointerDown={startDrag}>
            <button type="button" className="ib" aria-label="Keep it open" aria-pressed={pinned} onClick={() => { setPinned(!pinned); setOpen(true) }}><Glyph d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7" /></button>
            <div className="tk-pills">{!side && pills}</div>
            <button type="button" className="ib" aria-label="Light or dark" onClick={(event) => switchLight(event.currentTarget)}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg></button>
          </div>
          <div className="tk-body" inert={!open}><div>
            <div className="tk-sheet">
              {compare ? (
                <div className="tk-compare">
                  <p className="tk-name">All apps</p>
                  <div className="tk-row tk-hd"><span>App</span><span>5 hours</span><span>Weekly</span></div>
                  {plans.map((item) => <div className="tk-row" key={item.name}><span><img src={item.image} alt="" loading="lazy" />{item.name}</span>{[item.five, item.week].map((used, i) => <span key={i} className="tk-mini" style={{ '--v': shown(used), '--col': item.colour } as CSSProperties}><i><b className={item.rainbow ? 'rainbow' : undefined} /></i>{shown(used)}%</span>)}</div>)}
                  <p className="tk-next"><span>Next reset</span><span>{soonest.name}, {soonest.kind} in {until(soonest.at)}</span></p>
                </div>
              ) : <>
                <div className="tk-head">
                  <p className="tk-name"><img src={plan.image} alt="" loading="lazy" />{plan.name}{plan.plan && <small>{plan.plan}</small>}</p>
                  <button type="button" className="ib" aria-label={`Display style: ${DISPLAYS[display]}. Next is ${DISPLAYS[(display + 1) % 4]}`} onClick={() => setDisplay((display + 1) % 4)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg></button>
                  <div className="tk-seg"><button type="button" aria-pressed={left} onClick={() => setLeft(true)}>Remaining</button><button type="button" aria-pressed={!left} onClick={() => setLeft(false)}>Used</button></div>
                </div>
                <div className="tk-detail" data-display={display} style={{ '--col': plan.colour } as CSSProperties}>
                  {limits.map((limit) => {
                    const value = shown(limit.used), style = { '--v': value } as CSSProperties
                    const fill = <b className={plan.rainbow ? 'rainbow' : undefined} style={style} />
                    if (display === 2) return <div className="lim" key={limit.name}><Ring plan={plan} value={value} /><b>{limit.name}</b><span>Resets in {until(limit.reset)}</span><strong>{value}%</strong></div>
                    if (display === 3) return <div className="slim" key={limit.name}><b>{limit.name}</b><i className="rail">{fill}</i><strong>{value}%</strong><span>Resets in {until(limit.reset)}</span></div>
                    return (
                      <div className="col" key={limit.name}>
                        <span>{limit.long}</span><strong>{value}<small>%</small></strong>
                        {display === 0 ? <i className="rail thick">{fill}</i> : <i className="segs">{Array.from({ length: 20 }, (_, n) => <u key={n} data-lit={n < Math.round(value / 5) || undefined} style={plan.rainbow && n < Math.round(value / 5) ? { background: `hsl(${215 - n * 11} 80% 60%)` } : undefined} />)}</i>}
                        <span>Resets in {until(limit.reset)}</span>
                      </div>
                    )
                  })}
                </div>
              </>}
            </div>
            <div className="tk-foot">
              <button type="button" className="tk-cmp" aria-pressed={compare} onClick={() => setCompare(!compare)}><Glyph d="M6 20V11M12 20V5M18 20v-6" />Compare</button>
              <span className="tk-live"><i />Updated just now</span>
            </div>
          </div></div>
          <div className="tk-grip" onPointerDown={startDrag} />
        </div>
      </div>

      <div className="terminal">
        <ul aria-live="polite">{lines.map((line) => <li key={line.key} data-mine={line.mine || undefined} data-warn={line.warn || undefined}>{line.text}</li>)}</ul>
        <div className="terminal-send">
          {plans.map((item, i) => <button key={item.name} type="button" className="chip" onClick={(event) => { jiggle(event.currentTarget, 0.8); send(i) }}><img src={item.image} alt="" loading="lazy" data-codex={item.name === 'Codex' || undefined} /><span className="sr">Send a prompt to </span>{item.name}</button>)}
        </div>
      </div>
    </div>
  )
}
