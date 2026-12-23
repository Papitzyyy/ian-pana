import type { CSSProperties, ReactNode } from 'react'
import antigravity from '../assets/antigravity.webp'
import claude from '../assets/claude.webp'
import codex from '../assets/codex.webp'
import internMark from '../assets/interntrack-mark.webp'
import phoneDark from '../assets/shots/intern-home-dark.webp'
import phoneLight from '../assets/shots/intern-home-light.webp'
import deskDark from '../assets/shots/supervisor-home-dark.webp'
import deskLight from '../assets/shots/supervisor-home-light.webp'
import tankful from '../assets/tankful.svg'
import { Themed } from './Screens'
import { Arrow, Mono } from './ui'

type Card = { id: string; kind: string; title: string; text: string; tags: string[]; href?: string; note?: string; art: ReactNode }

const rings = [
  { name: 'Claude', icon: claude, left: 72 },
  { name: 'Codex', icon: codex, left: 41 },
  { name: 'Antigravity', icon: antigravity, left: 88 },
]

const cards: Card[] = [
  {
    id: 'tankful', kind: 'Desktop widget · open source', title: 'Tankful', href: './tankful/',
    text: 'A small widget that shows how much of your Claude, Codex and Antigravity limits is left, and when each one resets.',
    tags: ['UX/UI design', 'Windows', 'Azure', 'GitHub releases'],
    art: (
      <div className="art-tankful">
        <img className="art-logo" src={tankful} alt="" width={256} height={256} loading="lazy" />
        <div className="art-rings">
          {rings.map((ring) => (
            <span key={ring.name} style={{ '--left': ring.left } as CSSProperties}>
              <img src={ring.icon} alt="" width={64} height={64} loading="lazy" /><b>{ring.left}%</b>
            </span>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 'interntrack', kind: 'Web and phone app · capstone', title: 'InternTrack', href: './interntrack/',
    text: 'Interns time in with a selfie and a location check, hand in tasks and log their day. It has its own AI chat, which you can try on its page.',
    tags: ['TypeScript', 'React', 'React Native', 'Expo', 'Supabase', 'Gemini'],
    art: (
      <div className="art-interntrack">
        <div className="art-desk"><Themed light={deskLight} dark={deskDark} alt="" width={2000} height={1250} /></div>
        <div className="art-phone"><Themed light={phoneLight} dark={phoneDark} alt="" width={786} height={1704} /></div>
        <img className="art-mark" src={internMark} alt="" width={256} height={256} loading="lazy" />
      </div>
    ),
  },
  {
    id: 'gym', kind: 'Desktop app · for a real gym', title: 'Gym management system',
    text: 'Memberships, payments, attendance by QR code, and sales of items like whey protein, creatine and water. My second-year object-oriented programming project.',
    tags: ['Python', 'Tkinter'], note: 'Runs locally. The gym’s screens are private.',
    art: (
      <div className="art-gym">
        {['wallet', 'clock', 'clipboard', 'database'].map((name) => <span key={name}><Mono name={name} size={34} /></span>)}
      </div>
    ),
  },
]

export function Work() {
  const total = String(cards.length).padStart(2, '0')
  return (
    <section id="work" className="part work">
      <h2>Selected work</h2>
      <ol className="cards">
        {cards.map((card, index) => {
          const number = String(index + 1).padStart(2, '0')
          const inside = <>
            <div className="card-art" aria-hidden="true">{card.art}</div>
            <div className="card-words">
              <p className="card-meta"><span>{card.kind}</span><span>{number} / {total}</span></p>
              <h3>{card.title}</h3>
              <p className="card-text">{card.text}</p>
              <ul className="tags">{card.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
              {card.href ? <span className="card-go">View project <Arrow /></span> : <span className="card-note">{card.note}</span>}
            </div>
          </>
          return (
            <li key={card.id} id={card.id}>
              <p className="card-label">{number} // Selected project</p>
              {card.href ? <a className="card glass" href={card.href}>{inside}</a> : <div className="card glass">{inside}</div>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
