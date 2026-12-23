import { useRef } from 'react'
import { Saved, type JiggiconHandle } from 'jiggicons-react'
import logo from '../assets/tankful.svg'
import { installCommand, links } from '../content'
import { jiggle } from '../lib/spring'
import { Back } from './Back'
import { TankfulWidget } from './TankfulWidget'
import { Mono, Press, copyText } from './ui'

const basics = [
  { icon: 'wallet', title: 'Your AI has limits', text: 'Claude, Codex and Antigravity let you use them only so much in a 5-hour window, and so much in a week. When a limit runs out, you wait until it resets.' },
  { icon: 'clock', title: 'One ring per app', text: 'Tankful sits at the top of your screen as a thin strip, with one ring for each app. The fuller the ring, the more you have left.' },
  { icon: 'compass', title: 'When it comes back', text: 'Each ring counts down to its reset. Compare shows every app’s 5-hour and weekly limits side by side, and which one resets next.' },
  { icon: 'lock', title: 'Nothing leaves your computer', text: 'There is no login in Tankful. It asks each app on your own computer, the way you would, and keeps only percentages and reset times.' },
]

const keys = [
  ['D', 'change the look: smooth line, segmented, minimal or slim lines'],
  ['C', 'compare every app'],
  ['R', 'refresh now'],
  ['T', 'light or dark'],
]

export function Tankful() {
  const icon = useRef<JiggiconHandle>(null)
  return (
    <section id="tankful" className="part">
      <Back />
      <header className="part-head">
        <span className="app-icon"><img src={logo} alt="" width={256} height={256} loading="lazy" /></span>
        <h1 className="h2">Tankful</h1>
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

      <div className="chapter basics" id="basics">
        <div className="chapter-words">
          <h2 className="h3">What it does, in plain words</h2>
        </div>
        <ul>{basics.map((item) => <li key={item.title} className="glass"><Mono name={item.icon} size={30} /><h3>{item.title}</h3><p>{item.text}</p></li>)}</ul>
        <p className="basics-note">It checks Codex every 90 seconds, Antigravity every 2 minutes and Claude every 3 minutes. A reading older than 5 minutes is marked as old.</p>
      </div>

      <div className="chapter steps" id="install">
        <div className="chapter-words">
          <h2 className="h3">Set it up in three steps</h2>
          <p>For Windows 10 and 11.</p>
        </div>
        <ol>
          <li>
            <h3>Install it</h3>
            <p>Paste this into PowerShell, or download the installer from tankful.tech. Windows may say it protected your PC, because the app isn’t signed yet: choose More info, then Run anyway.</p>
            <button type="button" className="install" onClick={(event) => { jiggle(event.currentTarget, 0.4); icon.current?.play(); void copyText(installCommand, 'Command copied') }}>
              <code>{installCommand}</code><Saved ref={icon} size={20} variant="duotone" animate="none" /><span className="sr">Copy the command</span>
            </button>
          </li>
          <li>
            <h3>Sign in to your apps once</h3>
            <p>Claude Code, Codex or Antigravity, on the same computer. Each works on its own, and apps you don’t have are hidden.</p>
          </li>
          <li>
            <h3>Hover the strip</h3>
            <p>Move the mouse to the top of the screen to open it, and away to tuck it back. Pin it to keep it open.</p>
            <dl className="keys">{keys.map(([key, text]) => <div key={key}><dt><kbd>{key}</kbd></dt><dd>{text}</dd></div>)}</dl>
          </li>
        </ol>
      </div>

      <div className="made solo">
        <div className="made-words">
          <h2 className="h3">From an AI draft to something people can install</h2>
          <p>Codex wrote the code from my designs and instructions: C# for the Windows widget and Swift for a Mac version. I tested it, sent it back until it worked, and put the website on Azure. Getting it onto other people’s computers took 12 releases.</p>
        </div>
      </div>
    </section>
  )
}
