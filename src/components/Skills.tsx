import { useRef, type PointerEvent } from 'react'
import { skills, type Project } from '../content'
import { Mono } from './ui'

const label: Record<Project, string> = { interntrack: 'InternTrack', tankful: 'Tankful' }

const groups = [
  { title: 'UX/UI design for web and apps', note: 'The work I like best.', list: skills.filter((skill) => skill.design) },
  { title: 'Development', note: '', list: skills.filter((skill) => !skill.design) },
]

export function Skills() {
  const glide = useRef<HTMLSpanElement>(null)
  // One pane of glass slides behind whichever row is being read.
  const over = (event: PointerEvent<HTMLLIElement>) => {
    const row = event.currentTarget, pane = glide.current
    if (!pane || event.pointerType === 'touch') return
    pane.style.setProperty('--y', `${row.offsetTop}px`)
    pane.style.setProperty('--h', `${row.offsetHeight}px`)
    pane.dataset.on = ''
  }
  return (
    <section id="skills" className="part">
      <h2>Skills, and where to check them</h2>
      <div className="skills" onPointerLeave={() => { delete glide.current?.dataset.on }}>
        <span className="glide" ref={glide} aria-hidden="true" />
        {groups.map((group) => (
          <div className="skill-group" key={group.title}>
            <h3>{group.title}{group.note && <small>{group.note}</small>}</h3>
            <ul>
              {group.list.map((skill) => (
                <li key={skill.name} onPointerEnter={over}>
                  <Mono name={skill.icon} size={30} />
                  <h4>{skill.name}</h4>
                  <p>{skill.proof}</p>
                  <span className="where">{skill.where.map((place) => <a key={place} href={`./${place}/`}>{label[place]}</a>)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="ai">
        <h3>How I work with AI</h3>
        <p>I use Claude Code and Codex every day, and they write much of the code. I decide what gets built, test it on my own phones, and send it back until it works. What ships is on me.</p>
      </div>
    </section>
  )
}
