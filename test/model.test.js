import test from 'node:test'
import assert from 'node:assert/strict'
import {
  sample,
  dayKey,
  plusDays,
  calendarDays,
  stamp,
  remaining,
  upcoming,
  overdue,
  needsReminder,
  matches,
  selectRows,
  calendarFile,
} from '../src/model.js'

const now = new Date(2026, 11, 25, 11, 30).getTime()
const data = sample(now)
const [first, second] = data

test('The default view puts the nearest launch first and then past work in reverse order', () => {
  assert.equal(selectRows([...data].reverse(), now)[0].id, first.id)
  assert.equal(selectRows(data, now, { period: 'Upcoming' }).length, 6)
  const past = selectRows(data, now, { period: 'Past' })
  assert.equal(past.length, 4)
  assert.ok(stamp(past[0]) > stamp(past[1]))
})
test('Type, platform, stage and period filters intersect', () => {
  const filters = { type: 'Single', platform: 'Spotify', status: 'In review', period: 'Upcoming' }
  assert.deepEqual(selectRows(data, now, filters), [second])
  assert.deepEqual(selectRows(data, now, { ...filters, period: 'Past' }), [])
})
test('Search normalizes whitespace and case across credits and distribution', () => {
  assert.ok(matches(second, ' arLO '))
  assert.ok(matches(second, 'apple music'))
  assert.equal(matches(first, 'spotify'), false)
})
test('Release times use the local date even across years', () => {
  assert.equal(dayKey(new Date(now)), '2026-12-25')
  assert.equal(plusDays(now, 7), '2027-01-01')
  assert.equal(new Date(stamp(first)).getHours(), 18)
  assert.equal(remaining(first, stamp(first) - 90061000), '1d 01h 01m 01s')
})
test('An overdue launch remains unfinished until marked released', () => {
  const at = stamp(first)
  assert.ok(upcoming(first, at))
  assert.ok(overdue(first, at + 1))
  assert.equal(remaining(first, at + 1), 'Past due')
  const live = { ...first, status: 'Released' }
  assert.ok(!overdue(live, at + 1) && !upcoming(live, at - 1))
  assert.equal(remaining(live, at + 1), 'Released')
})
test('Reminders cover incomplete upcoming releases and missed deadlines', () => {
  assert.equal(data.filter((r) => needsReminder(r, now)).length, 2)
  const ready = { ...first, done: first.done.map(() => true) }
  assert.equal(needsReminder(ready, now), false)
  assert.equal(needsReminder(ready, stamp(first) + 1), true)
  assert.equal(needsReminder(first, stamp(first) - 604800001), false)
})
test('Calendar includes leap day and full Monday to Sunday weeks', () => {
  for (let month = 0; month < 12; month++) {
    const days = calendarDays(new Date(2028, month, 14))
    assert.equal(days.length % 7, 0)
    assert.equal(new Set(days).size, days.length)
    assert.equal(new Date(days[0] + 'T12:00').getDay(), 1)
    if (month === 1) assert.ok(days.includes('2028-02-29'))
  }
})
test('Calendar export preserves the instant and escapes text', () => {
  const file = calendarFile({ ...first, title: 'Moon, Sun', notes: 'Line 1\nLine 2' })
  assert.ok(file.startsWith('BEGIN:VCALENDAR\r\n'))
  assert.ok(file.includes('SUMMARY:Moon\\, Sun'))
  assert.ok(file.includes('Line 1\\nLine 2'))
  assert.ok(
    file.includes(
      'DTSTART:' + new Date(stamp(first)).toISOString().replace(/[-:]/g, '').replace('.000Z', 'Z'),
    ),
  )
  assert.ok(file.endsWith('END:VCALENDAR\r\n'))
})
