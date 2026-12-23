import { useEffect, useRef, useState, type FormEvent } from 'react'
import deskDark from '../assets/shots/supervisor-home-dark.webp'
import deskLight from '../assets/shots/supervisor-home-light.webp'
import { AiLogo } from '../lib/aiLogo'
import { useTheme } from '../lib/theme'
import { ReasoningSlider, type Reasoning } from './ReasoningSlider'
import { Themed } from './Screens'
import { Segmented } from './ui'

// A demo of InternTrack's AI chat. Every reply is written here, in the words the real app uses for the same
// request. Nothing is sent anywhere, so it costs nothing and needs no account.

type Device = 'web' | 'phone'
type Posting = 'ask' | 'preview' | 'auto'
type Gate = { open: boolean; at?: string }
type Choice = { label: string; say: string }
type Card =
  | { type: 'confirm'; gate: Gate; state: 'waiting' | 'done' | 'cancelled' }
  | { type: 'output'; state: 'choose' | 'confirm' | 'generating' | 'done'; picked?: string }
type Message = { id: number; from: 'me' | 'ai'; text: string; choices?: Choice[]; other?: string; card?: Card; thinking?: Reasoning }

const postings: Array<{ value: Posting; label: string; hint: string }> = [
  { value: 'ask', label: 'Ask me first', hint: 'The AI shows it and waits for your OK' },
  { value: 'preview', label: 'Preview only', hint: 'The AI only shows a draft, never posts' },
  { value: 'auto', label: 'Post right away', hint: 'The AI posts without asking' },
]
const outputs = ['PDF Document (.pdf)', 'Word Document (.docx)', 'Excel Spreadsheet (.xlsx)']
const summaryChoice = 'View Summary in Chat'
// How long each level "thinks" before it answers, so the difference can be felt.
const wait: Record<Reasoning, number> = { low: 550, medium: 1300, high: 2300 }

const suggestions: Record<Device, string[]> = {
  phone: ['Close attendance at 5', 'Close attendance now', 'What can you do?'],
  web: ['Close attendance at 5 PM', 'Andrea’s attendance report', 'What can you do?'],
}

const greeting: Record<Device, string> = {
  phone: 'Hi Elena! I can open or close attendance for Harborline Studio. Try a suggestion below.',
  web: 'Hi Elena! Ask me about your interns, their attendance, or a report.',
}

const about: Record<Device, Record<Reasoning, string>> = {
  phone: {
    low: 'I can open or close your company’s attendance gate, now or at a set time.',
    medium: 'On the phone I can open or close your attendance gate, now or at a set time, and answer questions about your interns from what your account can see. In English, Tagalog or Bisaya.',
    high: 'On the phone I can open or close your attendance gate, now or at a set time, and answer questions about your interns from what your account can see. In English, Tagalog or Bisaya.\n\nIf a time is unclear, like “close at 5”, I ask whether you mean AM or PM before I change anything. Try it below.',
  },
  web: {
    low: 'I can open or close attendance, make reports, and assign tasks.',
    medium: 'On the website I can:\n• open or close attendance, now or at a set time\n• make attendance, analytics or performance reports as PDF, Word or Excel\n• assign tasks to your interns\nI answer from what your account can see, in English, Tagalog or Bisaya.',
    high: 'On the website I can:\n• open or close attendance, now or at a set time\n• make attendance, analytics or performance reports as PDF, Word or Excel\n• assign tasks to your interns\nI answer from what your account can see, in English, Tagalog or Bisaya.\n\nBefore I change anything, I follow your Posting setting: ask first, preview only, or post right away. Ask me to close attendance at 5 PM, then switch the setting and ask again to see the difference.',
  },
}

/** Today in Manila, as numbers. */
function manilaNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((part) => [part.type, part.value]))
  return { year: +parts.year, month: +parts.month, day: +parts.day, minutes: +parts.hour * 60 + +parts.minute }
}
const shortDate = (date: Date) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }).format(date)

/** "Dec 23, 2026, 5:00 PM": today, or tomorrow when that time has passed. */
function scheduleDate(at: string) {
  const now = manilaNow()
  const [, hour, minute, half] = at.match(/(\d+):(\d+) (AM|PM)/)!
  const minutes = ((+hour % 12) + (half === 'PM' ? 12 : 0)) * 60 + +minute
  const day = new Date(Date.UTC(now.year, now.month - 1, now.day + (minutes <= now.minutes ? 1 : 0)))
  return `${shortDate(day)}, ${at}`
}

/** "Dec 21, 2026 to Dec 27, 2026": this week, Monday to Sunday. */
function thisWeek() {
  const now = manilaNow()
  const today = new Date(Date.UTC(now.year, now.month - 1, now.day))
  const monday = new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * 86_400_000)
  return `${shortDate(monday)} to ${shortDate(new Date(monday.getTime() + 6 * 86_400_000))}`
}

type Meaning =
  | { kind: 'about' }
  | { kind: 'report' }
  | { kind: 'gate'; gate: Gate }
  | { kind: 'ampm'; open: boolean; time: string }
  | { kind: 'unknown' }

function understand(said: string): Meaning {
  const text = said.toLowerCase()
  if (/what can you do|help|feature/.test(text)) return { kind: 'about' }
  if (/report/.test(text)) return { kind: 'report' }
  if (/\b(close|open|shut)\b/.test(text)) {
    const open = /\bopen\b/.test(text) && !/\b(close|shut)\b/.test(text)
    const time = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?(?!\d)/)
    if (!time || /\bnow\b|right away|immediately/.test(text)) return { kind: 'gate', gate: { open } }
    let hour = +time[1]
    const minute = (time[2] ?? '00').padStart(2, '0')
    if (hour > 23 || +minute > 59) return { kind: 'unknown' }
    let half = time[3]?.startsWith('p') ? 'PM' : time[3]?.startsWith('a') ? 'AM' : ''
    if (!half && hour > 12) { half = 'PM'; hour -= 12 }
    if (!half && hour === 0) { half = 'AM'; hour = 12 }
    if (!half) return { kind: 'ampm', open, time: `${hour}:${minute}` }
    return { kind: 'gate', gate: { open, at: `${hour}:${minute} ${half}` } }
  }
  return { kind: 'unknown' }
}

const verb = (gate: Gate) => (gate.open ? 'open' : 'close')

function Chat({ device }: { device: Device }) {
  const theme = useTheme()
  const [messages, setMessages] = useState<Message[]>([{ id: 0, from: 'ai', text: greeting[device] }])
  const [reasoning, setReasoning] = useState<Reasoning>('low')
  const [posting, setPosting] = useState<Posting>('ask')
  const [gate, setGate] = useState<{ closed: boolean; next?: Gate }>({ closed: false })
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useState(true)
  const list = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const timers = useRef<number[]>([])
  const next = useRef(1)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  // Only the chat scrolls, never the page around it.
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }) }, [messages])

  const later = (ms: number, run: () => void) => { timers.current.push(window.setTimeout(run, ms)) }
  const add = (message: Omit<Message, 'id'>) => {
    const id = next.current++
    setMessages((all) => [...all, { ...message, id }])
    return id
  }
  const change = (id: number, update: Partial<Message>) => setMessages((all) => all.map((message) => (message.id === id ? { ...message, ...update } : message)))

  /** The gate status in the header follows what the AI really did. */
  const apply = (done: Gate) => setGate((now) => (done.at ? { ...now, next: done } : { closed: !done.open }))

  const doGate = (wanted: Gate, id: number) => {
    if (device === 'phone') {
      // The phone app acts straight away once the time is clear.
      change(id, { text: wanted.at ? `Your company attendance gate is scheduled to ${verb(wanted)} at ${scheduleDate(wanted.at)} (Manila time).` : `Your company attendance gate is now ${wanted.open ? 'open' : 'closed'}.`, thinking: undefined })
      apply(wanted)
      return
    }
    if (posting === 'preview') {
      change(id, { text: wanted.at ? `Preview: your company attendance gate will ${verb(wanted)} at ${wanted.at}. No change was made.` : `Preview: ${verb(wanted)} your company attendance gate. No change was made.`, thinking: undefined })
    } else if (posting === 'ask') {
      change(id, { text: wanted.at ? `Ready to schedule your company attendance gate to ${verb(wanted)} at ${wanted.at}. Confirm below.` : `Ready to ${verb(wanted)} your company attendance gate. Confirm below.`, card: { type: 'confirm', gate: wanted, state: 'waiting' }, thinking: undefined })
    } else finish(wanted, id)
  }

  const finish = (wanted: Gate, id: number) => {
    if (wanted.at) {
      change(id, { text: `Your company attendance gate is scheduled to ${verb(wanted)} at ${wanted.at}.`, thinking: undefined })
      apply(wanted)
      return
    }
    change(id, { text: `${wanted.open ? 'Opening' : 'Closing'} your company attendance gate…`, thinking: undefined })
    later(900, () => { change(id, { text: `Your company attendance gate is now ${wanted.open ? 'open' : 'closed'}.` }); apply(wanted) })
  }

  const send = (said: string) => {
    const text = said.trim()
    if (!text || busy) return
    setDraft('')
    add({ from: 'me', text })
    setBusy(true)
    const id = add({ from: 'ai', text: '', thinking: reasoning })
    const meaning = understand(text)
    later(wait[reasoning], () => {
      setBusy(false)
      if (meaning.kind === 'about') change(id, { text: about[device][reasoning], thinking: undefined })
      else if (meaning.kind === 'ampm') {
        const word = meaning.open ? 'Open' : 'Close'
        change(id, {
          text: `I understood ${meaning.open ? 'open' : 'close'}, but "${meaning.time}" needs AM or PM. Which one did you mean?`,
          choices: ['PM', 'AM'].map((half) => ({ label: `${meaning.time} ${half}`, say: `${word} the attendance gate at ${meaning.time} ${half}` })),
          other: `${word} the attendance gate at `,
          thinking: undefined,
        })
      } else if (meaning.kind === 'gate') doGate(meaning.gate, id)
      else if (meaning.kind === 'report') {
        if (device === 'phone') change(id, { text: 'Reports are made on the website. On the phone I can open or close attendance, and answer questions.', thinking: undefined })
        else change(id, { text: `Choose an output for Andrea Lim’s attendance report (This week - ${thisWeek()}).`, card: { type: 'output', state: 'choose' }, thinking: undefined })
      } else change(id, { text: 'This demo only knows a few requests. Try one of the suggestions, or open InternTrack to ask anything.', thinking: undefined })
    })
  }

  const confirmGate = (message: Message) => {
    if (message.card?.type !== 'confirm' || message.card.state !== 'waiting') return
    const wanted = message.card.gate
    change(message.id, { card: { ...message.card, state: 'done' } })
    const id = add({ from: 'ai', text: '' })
    finish(wanted, id)
  }

  const pickOutput = (message: Message, picked: string) => {
    if (message.card?.type !== 'output' || message.card.state !== 'choose') return
    if (picked === summaryChoice) {
      change(message.id, { card: { type: 'output', state: 'done', picked } })
      add({ from: 'me', text: summaryChoice })
      add({ from: 'ai', text: 'Andrea Lim, this week so far:\n• 3 days on time, 1 late (8:21 AM)\n• 31 hours 40 minutes logged\n• 2 tasks handed in, 1 still open\n(Invented numbers for this demo.)' })
      return
    }
    change(message.id, { card: { type: 'output', state: 'confirm', picked } })
  }

  const generate = (message: Message) => {
    if (message.card?.type !== 'output' || message.card.state !== 'confirm') return
    const picked = message.card.picked
    change(message.id, { card: { type: 'output', state: 'generating', picked } })
    later(1200, () => {
      change(message.id, { card: { type: 'output', state: 'done', picked } })
      add({ from: 'ai', text: `In the real app, the ${picked?.split(' (')[0]} downloads here. This demo makes no file.` })
    })
  }

  const restart = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setBusy(false)
    setGate({ closed: false })
    setMessages([{ id: 0, from: 'ai', text: greeting[device] }])
  }

  const status = gate.next ? `${gate.next.open ? 'Opens' : 'Closes'} at ${gate.next.at}` : gate.closed ? 'Attendance closed' : 'Attendance open'
  const dark = theme === 'dark'

  return (
    <div className="pg-chat">
      <header className="pg-head">
        <AiLogo size={34} />
        <div>
          <b>InternTrack AI</b>
          <small><i data-shut={gate.closed || undefined} />{status}</small>
        </div>
        <button type="button" className="pg-icon" aria-expanded={settings} aria-label="Settings" onClick={() => setSettings(!settings)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
        </button>
        <button type="button" className="pg-icon" aria-label="Start over" onClick={restart}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4" /></svg>
        </button>
      </header>

      <div className="pg-settings" hidden={!settings}>
        {device === 'web' && (
          <div className="pg-posting">
            <div className="rs-heading"><span>Posting</span><small key={posting}>{postings.find((option) => option.value === posting)!.hint}</small></div>
            <Segmented label="Posting" value={posting} onChange={setPosting} options={postings} />
          </div>
        )}
        <ReasoningSlider value={reasoning} onChange={setReasoning} dark={dark} />
      </div>

      <div className="pg-list" ref={list} aria-live="polite">
        {messages.map((message, index) => (
          <div key={message.id} className={`pg-msg pg-${message.from}`}>
            {message.thinking
              ? <p className="pg-thinking"><span /><span /><span /> {message.thinking === 'high' ? 'Thinking longer…' : 'Thinking…'}</p>
              : message.text && <p>{message.text}</p>}
            {index === messages.length - 1 && message.choices && !busy && (
              <div className="pg-choices">
                {message.choices.map((choice) => <button key={choice.label} type="button" onClick={() => send(choice.say)}>{choice.label}</button>)}
                {message.other && <button type="button" onClick={() => { setDraft(message.other!); field.current?.focus() }}>Other time</button>}
              </div>
            )}
            {message.card?.type === 'confirm' && (
              <div className="pg-card">
                {message.card.state === 'waiting'
                  ? <div className="pg-card-row"><button type="button" className="pg-go" onClick={() => confirmGate(message)}>Confirm</button><button type="button" onClick={() => change(message.id, { card: { ...(message.card as Extract<Card, { type: 'confirm' }>), state: 'cancelled' } })}>Cancel</button></div>
                  : <small>{message.card.state === 'done' ? 'Confirmed' : 'Cancelled. Nothing was changed.'}</small>}
              </div>
            )}
            {message.card?.type === 'output' && (
              <div className="pg-card">
                <small className="pg-card-title">Choose report output</small>
                <div className="pg-outputs">
                  {[...outputs, summaryChoice].map((output) => (
                    <button key={output} type="button" aria-pressed={message.card?.type === 'output' && message.card.picked === output} disabled={message.card?.type === 'output' && message.card.state !== 'choose' && message.card.picked !== output} onClick={() => pickOutput(message, output)}>{output}</button>
                  ))}
                </div>
                {message.card.state !== 'choose' && message.card.picked !== summaryChoice && (
                  <div className="pg-generate">
                    <small>No file is created until you confirm.</small>
                    <button type="button" className="pg-go" disabled={message.card.state !== 'confirm'} onClick={() => generate(message)}>{message.card.state === 'generating' ? 'Generating…' : message.card.state === 'done' ? 'Done' : 'Confirm & Generate File'}</button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="pg-suggest">
        {suggestions[device].map((text) => <button key={text} type="button" disabled={busy} onClick={() => send(text)}>{text}</button>)}
      </div>
      <form className="pg-compose" onSubmit={(event: FormEvent) => { event.preventDefault(); send(draft) }}>
        <input ref={field} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask InternTrack AI…" aria-label="Message" enterKeyHint="send" />
        <button type="submit" className="pg-send" disabled={busy || !draft.trim()} aria-label="Send">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
        </button>
      </form>
      <p className="pg-note">Demo replies, written from the real app. Nothing is sent to an AI.</p>
    </div>
  )
}

const tips: Record<Device, string[]> = {
  phone: [
    'Slide Reasoning from Low to High, then ask “What can you do?” again. Higher levels think longer and say more.',
    'Type “close at 5”. The app asks AM or PM before it changes anything.',
    'Tap “Close attendance now” and watch the status under the name.',
  ],
  web: [
    'Leave Posting on “Ask me first” and ask to close attendance at 5 PM. Nothing changes until you confirm.',
    'Switch to “Preview only” or “Post right away” and ask again.',
    'Ask for Andrea’s attendance report and pick a file type. The website makes PDF, Word or Excel files.',
  ],
}

export function Playground() {
  const [device, setDevice] = useState<Device>('phone')
  return (
    <div className="chapter playground" id="playground">
      <div className="chapter-words">
        <h3>Playground: try the AI chat</h3>
        <p>The same chat runs on the website and in the phone app, with a few differences. Pick one and try it. The replies are written from what the real app says; nothing is sent to an AI, so you need no account.</p>
      </div>
      <div className="pg">
        <div className="pg-side">
          <Segmented label="Where to try it" value={device} onChange={setDevice} options={[{ value: 'phone', label: 'Phone app' }, { value: 'web', label: 'Website' }]} />
          <ol className="pg-tips">{tips[device].map((tip) => <li key={tip}>{tip}</li>)}</ol>
        </div>
        <div className="pg-stage">
          <div className="pg-phone" hidden={device !== 'phone'}><div className="pg-screen"><Chat device="phone" /></div></div>
          <div className="pg-web window" hidden={device !== 'web'}>
            <div className="pg-bar" aria-hidden="true"><i /><i /><i /><span>interntrackevsu.app</span></div>
            <div className="pg-desk">
              <div className="pg-back" aria-hidden="true"><Themed light={deskLight} dark={deskDark} alt="" width={2000} height={1250} /></div>
              <Chat device="web" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
