import { useRef } from 'react'
import { Saved, type JiggiconHandle } from 'jiggicons-react'
import logo from '../assets/tankful.svg'
import { installCommand, links } from '../content'
import { jiggle } from '../lib/spring'
import { TankfulWidget } from './TankfulWidget'
import { Press, copyText } from './ui'

export function Tankful() {
  const icon = useRef<JiggiconHandle>(null)
  return (
    <section id="tankful" className="part">
      <header className="part-head">
        <span className="app-icon"><img src={logo} alt="" width={256} height={256} loading="lazy" /></span>
        <h2>Tankful</h2>
        <p className="lead">A small widget that shows how much of your Claude, Codex and Antigravity limits is left, and when each one resets. Free, open source, and under 1 MB.</p>
        <div className="part-side">
          <p>This is the widget itself, running on sample numbers. The real one sits on the edge of a Windows screen.</p>
          <div className="actions">
            <Press href={links.tankful}>tankful.tech</Press>
            <Press mono="terminal" href={links.tankfulCode}>Code</Press>
          </div>
        </div>
      </header>

      <figure>
        <TankfulWidget />
        <figcaption><span className="for-mouse">Hover</span><span className="for-touch">Tap</span> it, drag it to a side, or send prompts until a limit runs out.</figcaption>
      </figure>

      <div className="made">
        <div className="made-words">
          <h3>From an AI draft to something people can install</h3>
          <p>Codex wrote the first version. Getting it onto other people’s computers took 12 releases.</p>
        </div>
        <div className="made-install">
          <p>Install it on Windows from PowerShell:</p>
          <button type="button" className="install" onClick={(event) => { jiggle(event.currentTarget, 0.4); icon.current?.play(); void copyText(installCommand, 'Command copied') }}>
            <code>{installCommand}</code><Saved ref={icon} size={20} variant="duotone" animate="none" /><span className="sr">Copy the command</span>
          </button>
        </div>
      </div>
    </section>
  )
}
