import mark from '../assets/interntrack-mark.webp'
import { built, links } from '../content'
import { Assistant } from './Assistant'
import { Back } from './Back'
import { Playground } from './Playground'
import { RowSecurity } from './RowSecurity'
import { Screens } from './Screens'
import { TimeClock } from './TimeClock'
import { Mono, Press } from './ui'

export function InternTrack() {
  return (
    <section id="interntrack" className="part">
      <Back />
      <header className="part-head">
        <span className="app-icon"><img src={mark} alt="" width={256} height={256} loading="lazy" /></span>
        <h1 className="h2">InternTrack</h1>
        <p className="lead">Interns time in with a selfie and a location check, hand in tasks and log their day. Supervisors and coordinators follow along, live. It runs on the web, iPhone and Android.</p>
        <div className="part-side">
          <p>Three of us did the research at Eastern Visayas State University. I did the development: every commit is mine, 189 so far. An earlier version ran on PHP and MySQL, and I replaced it with TypeScript on Supabase.</p>
          <Press href={links.interntrack}>Open InternTrack</Press>
        </div>
      </header>

      <Screens />

      <Playground />

      <Assistant />

      <div className="chapter">
        <div className="chapter-words">
          <h3>Try to cheat the time clock</h3>
          <p>Interns time in from their own phone, so the server has to doubt everything the phone says. Drag the pin, change the time, fake the GPS, skip the selfie. It checks in the same order as the live app and answers in the same words.</p>
        </div>
        <TimeClock />
      </div>

      <RowSecurity />

      <div className="built">
        <h3>How it is built</h3>
        <dl>
          {built.map((item) => <div key={item.title}><dt><Mono name={item.icon} />{item.title}</dt><dd>{item.text}</dd></div>)}
        </dl>
      </div>
    </section>
  )
}
