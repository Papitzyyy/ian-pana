import { useEffect, useState } from 'react'
import { Mail, Saved } from 'jiggicons-react'
import { me } from '../content'
import { useHome } from '../lib/page'
import { Press, copyText } from './ui'

function useLocalTime(timeZone: string) {
  const [time, setTime] = useState('')
  useEffect(() => {
    const read = () => setTime(new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date()))
    read()
    const timer = setInterval(read, 10_000)
    return () => clearInterval(timer)
  }, [timeZone])
  return time
}

export function Contact() {
  const home = useHome()
  const time = useLocalTime(me.timeZone)
  return (
    <section id="contact" className="part contact"><div className="contact-words">
      <h2>I’m looking for remote work</h2>
      <p className="lead">I’m in the Philippines (UTC+8){time && <>, where it is <b>{time}</b></>}.</p>
      <div className="actions">
        {me.email && <Press tone="red" icon={Mail} href={`mailto:${me.email}`}>{me.email}</Press>}
        {me.email && <Press icon={Saved} onClick={() => void copyText(me.email, 'Email copied')}>Copy email</Press>}
        <Press tone={me.email ? 'clear' : 'red'} mono="terminal" href={me.github}>{me.githubLabel}</Press>
        <Press mono="camera" href={me.instagram}>{me.instagramLabel}</Press>
      </div>
      {import.meta.env.DEV && !me.email && <p className="todo">Only you see this: add your email in src/content.ts.</p>}
      <footer>
        <p>© 2026 {me.name}. <a href={`${home}licenses.txt`}>Licenses</a></p>
      </footer>
    </div></section>
  )
}
