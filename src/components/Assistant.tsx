import { useEffect } from 'react'
import deskDark from '../assets/shots/chat-desk-dark.webp'
import deskLight from '../assets/shots/chat-desk-light.webp'
import phoneDark from '../assets/shots/chat-phone-dark.webp'
import phoneLight from '../assets/shots/chat-phone-light.webp'
import { links } from '../content'
import { Themed } from './Screens'

export function Assistant() {
  useEffect(() => {
    // Switching themes should never show an empty frame.
    const timer = setTimeout(() => { for (const src of [deskLight, deskDark, phoneLight, phoneDark]) new Image().src = src }, 4000)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="chapter">
      <div className="chapter-words">
        <h3>An AI chatbot on the web and the phone</h3>
        <p>InternTrack has its own assistant, built on Gemini, in the website and in the phone app. It answers from what the signed-in person is allowed to see, in English, Tagalog or Bisaya. When a request is unclear, like “close at 5”, it asks which time you meant. On the website it also waits for you to confirm before it changes anything.</p>
        <p>You can try it without an account: <a href={links.interntrack}>open InternTrack</a> and tap the chat button. Visitors get 10 messages.</p>
      </div>
      <figure className="screens flip">
        <div className="screens-stage">
          <div className="window">
            <div className="window-pages">
              <div data-on>
                <Themed light={deskLight} dark={deskDark} width={2000} height={1250}
                  alt="The InternTrack website with the AI chat open: asked for Bea Villanueva’s attendance report this week, it offers PDF, Word, Excel or a summary in the chat." />
              </div>
            </div>
          </div>
          <div className="handset"><div>
            <Themed light={phoneLight} dark={phoneDark} width={786} height={1704}
              alt="The AI chat in the InternTrack phone app: asked to close attendance at 5, it asks whether 5:00 PM or 5:00 AM was meant." />
          </div></div>
        </div>
        <div className="screens-foot">
          <figcaption>Website: a report as PDF, Word or Excel. Phone app: it asks AM or PM before closing attendance. Real screens, invented people.</figcaption>
        </div>
      </figure>
      <dl className="does">
        <div><dt>For interns</dt><dd>Ask about your hours, supervisor and company. Polish with AI tidies the wording of a daily log. On the website, it also drafts today’s accomplishment report for you to check and send.</dd></div>
        <div><dt>For supervisors</dt><dd>Open or close attendance, now or at a set time, on the website and the phone. On the website, also assign tasks and make attendance and performance reports.</dd></div>
        <div><dt>For everyone</dt><dd>Attach photos and files, get current answers from Google Search with the sources shown, and choose how long it thinks.</dd></div>
      </dl>
    </div>
  )
}
