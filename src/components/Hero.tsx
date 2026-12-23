import { useEffect, useRef, useState } from 'react'
import { Message, Rocket } from 'jiggicons-react'
import { intro, me } from '../content'
import { pourLetters } from '../lib/pool'
import { Press } from './ui'

export function Hero() {
  const section = useRef<HTMLElement>(null), title = useRef<HTMLHeadingElement>(null)
  const glass = useRef<HTMLCanvasElement>(null), words = useRef<HTMLDivElement>(null)
  const [cast, setCast] = useState<boolean | null>(null)
  useEffect(() => {
    let gone = false
    void pourLetters({ section: section.current!, title: title.current!, canvas: glass.current!, words: words.current! })
      .then((ok) => { if (!gone) setCast(ok) })
    return () => { gone = true }
  }, [])
  return (
    <section id="home" className="hero" ref={section} data-cast={cast || undefined} data-plain={cast === false || undefined}>
      <div className="hero-name">
        <canvas className="hero-glass" ref={glass} aria-hidden="true" />
        <h1 ref={title}>{me.name}</h1>
      </div>
      <div className="hero-words" ref={words}>
        <p><b>{intro[0]}</b> {intro[1]}</p>
        <div className="actions">
          <Press tone="red" icon={Rocket} href="#tankful">See my work</Press>
          <Press icon={Message} href="#contact">Contact</Press>
        </div>
      </div>
    </section>
  )
}
