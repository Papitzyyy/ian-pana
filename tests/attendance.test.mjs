// The time clock on the page follows InternTrack's rules. These tests hold it to them.
import assert from 'node:assert/strict'
import test from 'node:test'
import { ACCURACY, ORDER, RADIUS, clock, hours, lastOnTime, timeIn } from '../src/lib/attendance.ts'

const at = (hour, minute = 0) => hour * 60 + minute
const good = { minute: at(8, 5), fake: false, selfie: true, distance: 20 }
const states = (verdict) => verdict.checks.map((check) => check.state)

test('times are written the way people say them', () => {
  assert.equal(clock(at(0)), '12:00 AM')
  assert.equal(clock(at(8, 5)), '8:05 AM')
  assert.equal(clock(at(12)), '12:00 PM')
  assert.equal(clock(at(17, 30)), '5:30 PM')
})

test('the clock is closed before 8, at lunch and from 5 PM', () => {
  assert.equal(hours(at(7, 59)).open, false)
  assert.equal(hours(at(8)).open, true)
  assert.equal(hours(at(11, 59)).open, true)
  assert.equal(hours(at(12)).open, false)
  assert.equal(hours(at(12, 59)).open, false)
  assert.equal(hours(at(13)).open, true)
  assert.equal(hours(at(16, 59)).open, true)
  assert.equal(hours(at(17)).open, false)
})

test('8:14 is on time and 8:15 is one minute late', () => {
  assert.equal(lastOnTime('AM'), at(8, 14))
  assert.equal(timeIn({ ...good, minute: at(8, 14) }).late, 0)
  const late = timeIn({ ...good, minute: at(8, 15) })
  assert.equal(late.late, 1)
  assert.equal(late.saved, true)
  assert.deepEqual(states(late), ['pass', 'pass', 'pass', 'pass', 'warn'])
  assert.match(late.message, /Late: 1 min \(on time until 8:14 AM\)/)
})

test('the afternoon has its own start', () => {
  assert.equal(timeIn({ ...good, minute: at(13, 14) }).late, 0)
  assert.equal(timeIn({ ...good, minute: at(13, 20) }).late, 6)
})

test('a fake GPS is refused before the selfie and the place are looked at', () => {
  const verdict = timeIn({ minute: at(9), fake: true, selfie: false, distance: 900 })
  assert.equal(verdict.status, 403)
  assert.deepEqual(states(verdict), ['pass', 'fail', 'skipped', 'skipped', 'skipped'])
  assert.match(verdict.push.title, /used a fake GPS location/)
})

test('closing time is checked before anything else', () => {
  const verdict = timeIn({ minute: at(17), fake: true, selfie: false, distance: 900 })
  assert.equal(verdict.checks[0].state, 'fail')
  assert.equal(verdict.push, null)
})

test('no selfie, no time-in', () => {
  const verdict = timeIn({ ...good, selfie: false })
  assert.equal(verdict.status, 400)
  assert.equal(verdict.saved, false)
})

test('the fence is 60 meters, with a careful answer right at its edge', () => {
  assert.equal(timeIn({ ...good, distance: RADIUS }).saved, true)
  assert.equal(timeIn({ ...good, distance: RADIUS + ACCURACY }).status, 409)
  const far = timeIn({ ...good, distance: RADIUS + ACCURACY + 1 })
  assert.equal(far.status, 403)
  assert.match(far.message, /You are 70 meters from the company/)
})

test('every answer lists the same five checks in the same order', () => {
  for (const attempt of [good, { ...good, fake: true }, { ...good, minute: at(12) }, { ...good, distance: 90 }]) {
    assert.deepEqual(timeIn(attempt).checks.map((check) => check.id), ORDER)
  }
})
