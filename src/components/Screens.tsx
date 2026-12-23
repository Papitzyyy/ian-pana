import { useEffect, useRef, useState } from 'react'
import homeDark from '../assets/shots/supervisor-home-dark.webp'
import homeLight from '../assets/shots/supervisor-home-light.webp'
import phoneDark from '../assets/shots/intern-home-dark.webp'
import phoneLight from '../assets/shots/intern-home-light.webp'
import tasksDark from '../assets/shots/supervisor-tasks-dark.webp'
import tasksLight from '../assets/shots/supervisor-tasks-light.webp'
import { reducedMotion } from '../lib/spring'
import { Segmented } from './ui'

type View = 'home' | 'tasks'
const pages: Record<View, { light: string; dark: string; alt: string }> = {
  home: { light: homeLight, dark: homeDark, alt: 'The supervisor’s home page: the time gate is open, four things wait for review, and a live list shows who timed in and who was late.' },
  tasks: { light: tasksLight, dark: tasksDark, alt: 'The supervisor’s tasks page: one task is open with its four interns, and Bea Villanueva’s work is ready to approve or send back.' },
}

/** One picture for each theme. The page fetches the other set once it has nothing else to do. */
export function Themed({ light, dark, alt, width, height }: { light: string; dark: string; alt: string; width: number; height: number }) {
  return <>
    <img className="only-light" src={light} alt={alt} width={width} height={height} loading="lazy" decoding="sync" draggable={false} />
    <img className="only-dark" src={dark} alt={alt} width={width} height={height} loading="lazy" decoding="sync" draggable={false} />
  </>
}

export function Screens() {
  const [view, setView] = useState<View>('home')
  const layers = useRef<Partial<Record<View, HTMLDivElement | null>>>({})
  useEffect(() => {
    // Switching themes should never show an empty frame.
    const fetchRest = () => { for (const src of [homeLight, homeDark, phoneLight, phoneDark, tasksLight, tasksDark]) new Image().src = src }
    const timer = setTimeout(fetchRest, 4000)
    return () => clearTimeout(timer)
  }, [])
  const show = (next: View) => {
    if (next === view) return
    setView(next)
    // The new page spreads out of the control that asked for it.
    const layer = layers.current[next]
    if (!layer || reducedMotion()) return
    layer.animate({ clipPath: ['circle(0% at 50% 104%)', 'circle(125% at 50% 104%)'] }, { duration: 720, easing: 'cubic-bezier(.45, 0, .15, 1)' })
  }
  return (
    <figure className="screens">
      <div className="screens-stage">
        <div className="window">
          <div className="window-pages">
            {(Object.keys(pages) as View[]).map((key) => (
              <div key={key} ref={(node) => { layers.current[key] = node }} data-on={key === view || undefined} aria-hidden={key !== view}>
                <Themed {...pages[key]} width={2000} height={1250} />
              </div>
            ))}
          </div>
        </div>
        <div className="handset"><div><Themed light={phoneLight} dark={phoneDark} alt="The intern’s home page on a phone: 326 of 486 hours done, on duty since 7:54 AM, with a Time out button." width={786} height={1704} /></div></div>
      </div>
      <div className="screens-foot">
        <Segmented label="Page on the big screen" value={view} onChange={show} options={[{ value: 'home', label: 'Supervisor home' }, { value: 'tasks', label: 'Tasks' }]} />
        <figcaption>Real screens, invented people.</figcaption>
      </div>
    </figure>
  )
}
