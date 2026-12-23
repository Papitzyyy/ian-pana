import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { tastie } from 'tastie'
import { ACCURACY, ORDER, RADIUS, clock, timeIn, type CheckId, type CheckState, type Verdict } from '../lib/attendance'
import { jiggle, reducedMotion } from '../lib/spring'
import { Press, Switch } from './ui'

// The map is drawn in meters, with the company at 0, 0.
const VIEW = { x: -122, y: -92, width: 244, height: 184 }
const HOME = { x: -76, y: 48 }
const OPENS = 7 * 60 + 30, ENDS = 17 * 60 + 30

const names: Record<CheckId, string> = {
  hours: 'Working hours',
  gps: 'Real GPS',
  selfie: 'Selfie',
  boundary: `Inside ${RADIUS} meters`,
  late: 'On time',
}

const Mark = ({ state }: { state: CheckState | 'waiting' }) => (
  <svg className="mark" viewBox="0 0 20 20" width="20" height="20" data-state={state} aria-hidden="true">
    <circle cx="10" cy="10" r="9" />
    {state === 'pass' && <path d="M6 10.4l2.7 2.7L14 7.6" />}
    {state === 'fail' && <path d="M7 7l6 6M13 7l-6 6" />}
    {state === 'warn' && <path d="M10 5.6v5.2M10 14v.1" />}
  </svg>
)
const said: Record<CheckState | 'waiting', string> = { pass: 'passed', fail: 'refused', warn: 'late, but accepted', skipped: 'not reached', waiting: 'waiting' }

export function TimeClock() {
  const [place, setPlace] = useState(HOME)
  const [minute, setMinute] = useState(8 * 60 + 5)
  const [fake, setFake] = useState(false)
  const [selfie, setSelfie] = useState(true)
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [reached, setReached] = useState(0)
  const [held, setHeld] = useState(false)
  const map = useRef<SVGSVGElement>(null), tear = useRef<SVGGElement>(null), reply = useRef<HTMLDivElement>(null)
  const grip = useRef({ x: 0, y: 0 })
  const distance = Math.hypot(place.x, place.y)
  const inside = distance <= RADIUS

  // Each check lights up in turn, the way the server works through them.
  const last = verdict ? verdict.checks.findIndex((check) => check.state === 'fail') + 1 || verdict.checks.length : 0
  const done = Boolean(verdict) && reached >= last
  useEffect(() => {
    if (!verdict || done) return
    const timer = setTimeout(() => setReached((n) => n + 1), reducedMotion() ? 0 : 210)
    return () => clearTimeout(timer)
  }, [verdict, reached, done])
  useEffect(() => {
    if (!verdict || !done) return
    jiggle(reply.current, 0.4)
    if (!verdict.saved && verdict.checks[3].state === 'fail') jiggle(tear.current, 3)
    if (verdict.push) tastie.info({ title: 'Supervisor’s phone', message: `${verdict.push.title}. ${verdict.push.body}`, icon: 'bell', duration: 5200 })
  }, [verdict, done])

  const change = (update: () => void) => { update(); setVerdict(null); setReached(0) }
  const go = () => {
    setReached(0)
    setVerdict(timeIn({ minute, fake, selfie, distance }))
  }

  const toMap = (event: PointerEvent) => {
    const matrix = map.current!.getScreenCTM()!.inverse()
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix)
  }
  const keep = (x: number, y: number) => ({
    x: Math.max(VIEW.x + 9, Math.min(VIEW.x + VIEW.width - 9, x)),
    y: Math.max(VIEW.y + 20, Math.min(VIEW.y + VIEW.height - 6, y)),
  })
  const grab = (event: PointerEvent<SVGGElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    const at = toMap(event)
    grip.current = { x: at.x - place.x, y: at.y - place.y }
    setHeld(true)
  }
  const drag = (event: PointerEvent<SVGGElement>) => {
    if (!held) return
    const at = toMap(event)
    change(() => setPlace(keep(at.x - grip.current.x, at.y - grip.current.y)))
  }
  const drop = () => { setHeld(false); jiggle(tear.current, 2) }
  const nudge = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 15 : 5
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key]
    if (!by) return
    event.preventDefault()
    change(() => setPlace(keep(place.x + by[0], place.y + by[1])))
  }

  const result = done ? (verdict!.saved ? 'saved' : 'refused') : undefined
  const edge = { x: (place.x / (distance || 1)) * RADIUS, y: (place.y / (distance || 1)) * RADIUS }
  return (
    <div className="slab clock" data-result={result}>
      <div className="map" data-dry>
        <svg ref={map} viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} preserveAspectRatio="xMidYMid slice" role="group" aria-label="Map of the company and your phone">
          <rect className="land" x={VIEW.x} y={VIEW.y} width={VIEW.width} height={VIEW.height} />
          <path className="bay" d="M52 -92C58 -70 84 -66 92 -48S96 -14 122 -8V-92Z" />
          <path className="shore" d="M52 -92C58 -70 84 -66 92 -48S96 -14 122 -8" />
          <path className="park" d="M-122 -92h62l-12 40-50 12Z" />
          <g className="roads"><path d="M-122 24L122 34" /><path d="M-46 -92L-30 92" /><path d="M48 92L38 28L66 -44" /><path d="M-122 74L-32 78" /></g>
          <g className="blocks">
            <path d="M-108 -30h44l3 36h-47Z" /><path d="M-26 -82h50l-6 26h-42Z" /><path d="M-22 42l48 2 5 34h-48Z" /><path d="M54 40l58 3v38H60Z" /><path d="M60 0l42 6 8 18-46-2Z" />
            <path d="M-112 34h20v24h-20Z" /><path d="M-112 84h64v12h-64Z" />
          </g>
          <g className="home"><path d="M-88 34h24v18h-24Z" /><text x="-76" y="61">Home</text></g>
          <circle className="fence" r={RADIUS} />
          <circle className="ring" r={RADIUS} /><circle className="ring late" r={RADIUS} />
          <g className="company"><path d="M-17-17L14-14 17 13-16 16Z" /><path className="roof" d="M-17-17L14-14 6-.5-7-1Z" /><path className="roof shade" d="M14-14L17 13 6-.5Z" /><path className="roof sun" d="M-17-17L-7-1-16 16Z" /><text x="0" y="-23">Harborline Studio</text></g>
          {!inside && <line className="reach" x1={edge.x} y1={edge.y} x2={place.x} y2={place.y} />}
          <g
            className="pin" data-held={held || undefined} data-fake={fake || undefined} style={{ transform: `translate(${place.x}px, ${place.y}px)` }}
            role="application" tabIndex={0} aria-label={`Your phone, ${Math.round(distance)} meters from the company. Move it with the arrow keys.`}
            onPointerDown={grab} onPointerMove={drag} onPointerUp={drop} onPointerCancel={() => setHeld(false)} onKeyDown={nudge}
          >
            <circle className="accuracy" r={ACCURACY} />
            <g className="tear" ref={tear}><ellipse className="under" cx="0" cy=".8" rx="3.4" ry="1.3" /><path d="M0 0C-1.6-3.4-7.6-7-7.6-12.7a7.6 7.6 0 1 1 15.2 0C7.6-7 1.6-3.4 0 0Z" /><circle className="eye" cy="-12.8" r="2.7" /><path className="shine" d="M-4.9-13.4a5 5 0 0 1 3.4-4.3" /></g>
          </g>
        </svg>
        <p className="distance" aria-hidden="true"><b>{Math.round(distance)} m</b> from the company</p>
      </div>

      <div className="clock-side">
        <label className="time" data-dry style={{ '--at': (minute - OPENS) / (ENDS - OPENS) } as CSSProperties}>
          <span>Time <output>{clock(minute)}</output></span>
          <span className="starry"><i /><i /></span>
          <input
            type="range" min={OPENS} max={ENDS} step={1} value={minute} aria-valuetext={clock(minute)}
            onChange={(event) => { const next = event.currentTarget.valueAsNumber; change(() => setMinute(next)) }}
          />
        </label>
        <Switch label="Fake GPS app" hint="Tells the phone it is somewhere else" checked={fake} onChange={(next) => change(() => setFake(next))} />
        <Switch label="Take the selfie" checked={selfie} onChange={(next) => change(() => setSelfie(next))} />
        <Press tone="red" onClick={go} disabled={Boolean(verdict) && !done} className="wide">Time in</Press>

        <ul className="checks">
          {ORDER.map((id, i) => {
            const check = verdict?.checks[i]
            const state = check && i < reached ? check.state : done && check ? 'skipped' : 'waiting'
            return <li key={id} data-state={state}><Mark state={state} /><span>{names[id]}</span><span className="sr">: {said[state]}</span></li>
          })}
        </ul>
        <div className="reply" ref={reply} role="status" data-state={result ?? 'waiting'}>
          {done ? <><b>{verdict!.status}</b><p>{verdict!.message}</p></> : <p className="quiet">{verdict ? 'Checking…' : 'The server’s answer shows here.'}</p>}
        </div>
      </div>
    </div>
  )
}
