// InternTrack's time-in rules, carried over from its server for the demo: the same order, the same
// limits and the same words. The live version also checks the account, the supervisor's gate and the
// age of the GPS reading before it gets here.

export const RADIUS = 60
export const ACCURACY = 9
const OPEN = { AM: 8 * 60, PM: 13 * 60 }
const NOON = 12 * 60
const FIVE = 17 * 60
const GRACE = 15

export const clock = (minutes: number) => {
  const hour = Math.floor(minutes / 60)
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`
}

/** The last on-time minute: 8:14 for an 8:00 start. */
export const lastOnTime = (session: 'AM' | 'PM') => OPEN[session] + GRACE - 1

export function hours(minute: number): { open: boolean; session: 'AM' | 'PM'; message: string } {
  if (minute >= FIVE) return { open: false, session: 'PM', message: 'The afternoon work session has ended. Attendance closes at 5 PM.' }
  if (minute >= NOON && minute < OPEN.PM) return { open: false, session: 'AM', message: `Lunch break. Time-in resumes at ${clock(OPEN.PM)}.` }
  if (minute < OPEN.AM) return { open: false, session: 'AM', message: `AM time-in opens at ${clock(OPEN.AM)}.` }
  return { open: true, session: minute < NOON ? 'AM' : 'PM', message: '' }
}

export type Attempt = { minute: number; fake: boolean; selfie: boolean; distance: number }
export type CheckId = 'hours' | 'gps' | 'selfie' | 'boundary' | 'late'
export type CheckState = 'pass' | 'fail' | 'warn' | 'skipped'
export type Verdict = {
  checks: Array<{ id: CheckId; state: CheckState }>
  status: number
  message: string
  saved: boolean
  session: 'AM' | 'PM'
  late: number
  /** What the supervisor's phone shows, when it shows something. */
  push: { title: string; body: string } | null
}

export const ORDER: CheckId[] = ['hours', 'gps', 'selfie', 'boundary', 'late']

export const FAKE_GPS = 'Your phone says this location comes from a fake-GPS app. Turn that app off (on Android: Developer options › Select mock location app › None), then try again. Your supervisor is told when a fake location is used.'

export function timeIn({ minute, fake, selfie, distance }: Attempt, name = 'Andrea Lim', company = 'Harborline Studio'): Verdict {
  const { open, session, message } = hours(minute)
  const stop = (id: CheckId, status: number, reply: string, push: Verdict['push'] = null): Verdict => ({
    checks: ORDER.map((check) => ({ id: check, state: check === id ? 'fail' : ORDER.indexOf(check) < ORDER.indexOf(id) ? 'pass' : 'skipped' })),
    status, message: reply, saved: false, session, late: 0, push,
  })
  if (!open) return stop('hours', 409, message)
  if (fake) {
    return stop('gps', 403, FAKE_GPS, {
      title: `${name} used a fake GPS location`,
      body: `${session} Time-in blocked at ${clock(minute)}: the phone reported its location as coming from a fake-GPS app · ${company}`,
    })
  }
  if (!selfie) return stop('selfie', 400, 'An attendance selfie is required for time-in and time-out.')
  if (distance > RADIUS) {
    return Math.abs(distance - RADIUS) <= ACCURACY
      ? stop('boundary', 409, 'Your GPS accuracy overlaps the company boundary. Wait for a better location fix and try again.')
      : stop('boundary', 403, `You are ${Math.round(distance)} meters from the company. Move within the ${RADIUS}-meter geofence.`)
  }
  const late = Math.max(0, minute - lastOnTime(session))
  return {
    checks: ORDER.map((check) => ({ id: check, state: check === 'late' && late ? 'warn' : 'pass' })),
    status: 200, saved: true, session, late,
    message: `${session} time-in recorded.${late ? ` Late: ${late} min (on time until ${clock(lastOnTime(session))}). Your supervisor and coordinator were told.` : ''}`,
    push: { title: `${name} timed in${late ? ' late' : ''}`, body: `${session} session at ${clock(minute)}${late ? ` · late by ${late} min` : ''} · ${company}` },
  }
}
