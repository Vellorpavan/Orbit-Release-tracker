export const types = ['Short film', 'Single', 'Music video', 'EP', 'Album', 'Film']
export const stages = ['Draft', 'In production', 'In review', 'Scheduled', 'Released']
export const channels = ['YouTube', 'Spotify', 'Apple Music', 'Vimeo', 'Instagram']
export const covers = [
  '/horizon.webp',
  ...Array.from({ length: 9 }, (_, i) => '/cover-' + i + '.webp'),
]
export const checklist = [
  'Approve final master',
  'Confirm artwork and thumbnail',
  'Check credits and metadata',
  'Schedule distribution',
  'Prepare launch post',
]
export const pad = (n) => String(n).padStart(2, '0')
export const dayKey = (d) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
export function plusDays(d, days) {
  const date = new Date(d)
  date.setDate(date.getDate() + days)
  return dayKey(date)
}
export const stamp = (r) => new Date(r.date + 'T' + r.time).getTime()
export const dateText = (date) =>
  new Date(date + 'T12:00').toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
export const timeText = (time) =>
  new Date('2026-01-01T' + time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
export const tasksDone = (r) => r.done.filter(Boolean).length
export const upcoming = (r, now) => stamp(r) >= now && r.status !== 'Released'
export const overdue = (r, now) => stamp(r) < now && r.status !== 'Released'
export function needsReminder(r, now) {
  const soon = upcoming(r, now) && stamp(r) - now <= 7 * 24 * 60 * 60 * 1000
  return overdue(r, now) || (soon && tasksDone(r) < checklist.length)
}
export function remaining(r, now) {
  if (r.status === 'Released') return 'Released'
  if (overdue(r, now)) return 'Past due'
  const sec = Math.floor((stamp(r) - now) / 1000)
  return (
    Math.floor(sec / 86400) +
    'd ' +
    pad(Math.floor(sec / 3600) % 24) +
    'h ' +
    pad(Math.floor(sec / 60) % 60) +
    'm ' +
    pad(sec % 60) +
    's'
  )
}
export function emptyRelease(date) {
  return {
    id: crypto.randomUUID(),
    title: '',
    artist: '',
    date,
    time: '18:00',
    type: types[0],
    cover: covers[0],
    status: stages[0],
    platforms: [],
    notes: '',
    done: checklist.map(() => false),
  }
}
export function sample(now = Date.now()) {
  return [
    [
      'The Last Horizon',
      'Mira Sen',
      0,
      3,
      3,
      [0, 3],
      4,
      '18:00',
      'Premiere the festival cut. Share the director’s note with the launch post.',
    ],
    [
      'Midnight Tides',
      'Arlo Hayes',
      1,
      5,
      2,
      [1, 2, 0],
      3,
      '20:00',
      'Check the final streaming master on headphones.',
    ],
    ['Afterglow', 'Nova Ellis', 2, 8, 1, [0, 4], 2, '19:30', 'Deliver a portrait cut for social.'],
    ['Soft Bloom', 'June & The Wild', 3, 11, 3, [1, 2], 5, '10:00', ''],
    ['Into the Quiet', 'Ren Ito', 0, 14, 1, [0, 3], 2, '16:30', ''],
    ['Glass Garden', 'Iris Vale', 4, 21, 0, [1, 2, 0], 0, '12:00', ''],
    ['Night Drive', 'Theo Park', 2, -2, 4, [0, 4], 5, '21:00', ''],
    ['Concrete Skies', 'Studio North', 0, -6, 4, [0, 3], 5, '17:00', ''],
    ['Solstice', 'Asha Roy', 1, -9, 4, [1, 2, 0], 5, '18:00', ''],
    ['Metamorphosis', 'Echo Lane', 3, -16, 4, [1, 2], 5, '09:00', ''],
  ].map(([title, artist, type, delta, status, platforms, n, time, notes], i) => ({
    id: 'sample-' + i,
    title,
    artist,
    type: types[type],
    date: plusDays(now, delta),
    status: stages[status],
    platforms: platforms.map((p) => channels[p]),
    done: checklist.map((_, j) => j < n),
    time,
    notes,
    cover: covers[i],
  }))
}
export function matches(r, q) {
  return [r.title, r.artist, r.type, r.status, ...r.platforms]
    .join(' ')
    .toLowerCase()
    .includes(q.toLowerCase().trim())
}
export function selectRows(
  data,
  now,
  { period = 'All', type = '', status = '', platform = '', sort = 'Next first' } = {},
) {
  const rows = data.filter(
    (r) =>
      (!type || r.type === type) &&
      (!status || r.status === status) &&
      (!platform || r.platforms.includes(platform)) &&
      (period === 'Needs attention'
        ? needsReminder(r, now)
        : period === 'All' || (period === 'Upcoming') === upcoming(r, now)),
  )
  return rows.sort((a, b) => {
    if (sort === 'Title') return a.title.localeCompare(b.title)
    if (sort === 'Newest first') return stamp(b) - stamp(a)
    if (sort === 'Oldest first') return stamp(a) - stamp(b)
    const x = upcoming(a, now),
      y = upcoming(b, now)
    return x !== y ? Number(y) - Number(x) : x ? stamp(a) - stamp(b) : stamp(b) - stamp(a)
  })
}
export function calendarDays(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const offset = (first.getDay() + 6) % 7
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) =>
    plusDays(first, i - offset),
  )
}
export function calendarFile(r) {
  const utc = (t) =>
    new Date(t)
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '')
  const esc = (t) =>
    t
      .replaceAll('\\', '\\\\')
      .replace(/\r\n?|\n/g, '\\n')
      .replace(/[,;]/g, (c) => '\\' + c)
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Orbit//Releases//EN',
    'BEGIN:VEVENT',
    'UID:' + r.id + '@orbit.local',
    'DTSTAMP:' + utc(Date.now()),
    'DTSTART:' + utc(stamp(r)),
    'DTEND:' + utc(stamp(r) + 1800000),
    'SUMMARY:' + esc(r.title + ' — ' + r.artist),
    'DESCRIPTION:' + esc([r.type, ...r.platforms, r.notes].filter(Boolean).join('\n')),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(foldLine)
    .join('\r\n')
}

export function clashes(item, all) {
  if (item.status === 'Released') return []
  return all.filter(
    (r) =>
      r.id !== item.id &&
      r.status !== 'Released' &&
      r.date === item.date &&
      r.time === item.time &&
      r.platforms.some((p) => item.platforms.includes(p)),
  )
}
export function releaseBrief(r, zone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const left = checklist.filter((_, i) => !r.done[i])
  return [
    r.title + ' — ' + r.artist,
    r.type + ' · ' + r.status,
    dateText(r.date) + ' at ' + timeText(r.time) + ' (' + zone + ')',
    r.platforms.length ? r.platforms.join(', ') : 'No platforms selected',
    '',
    left.length ? 'Still to do' : 'Launch checklist complete',
    ...left.map((t) => '• ' + t),
    ...(r.notes.trim() ? ['', r.notes.trim()] : []),
  ].join('\n')
}
export function duplicate(r, now = Date.now()) {
  return {
    ...emptyRelease(plusDays(now, 1)),
    title: r.title.slice(0, 63) + ' (copy)',
    artist: r.artist,
    cover: r.cover,
    type: r.type,
    platforms: [...r.platforms],
    time: r.time,
    notes: r.notes,
  }
}

export function validTime(date, time) {
  if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(date) || !/^\d\d:\d\d$/.test(time)) return false
  const local = new Date(date + 'T' + time)
  return dayKey(local) === date && pad(local.getHours()) + ':' + pad(local.getMinutes()) === time
}

// RFC 5545 allows up to 75 octets per line. Keep multibyte characters intact.
export function foldLine(text) {
  const encoder = new TextEncoder()
  let out = '',
    used = 0
  for (const c of text) {
    const bytes = encoder.encode(c).length
    if (used + bytes > 75) {
      out += '\r\n '
      used = 1
    }
    used += bytes
    out += c
  }
  return out
}

export function isWorkspace(data) {
  if (!Array.isArray(data)) return false
  const seen = new Set()
  return data.every((r) => {
    if (!r || typeof r.id !== 'string' || seen.has(r.id) || !/^[-a-zA-Z0-9_]+$/.test(r.id))
      return false
    seen.add(r.id)
    return (
      ['title', 'artist', 'date', 'time', 'notes', 'cover'].every(
        (k) => typeof r[k] === 'string',
      ) &&
      Number.isFinite(stamp(r)) &&
      types.includes(r.type) &&
      stages.includes(r.status) &&
      Array.isArray(r.platforms) &&
      r.platforms.every((p) => channels.includes(p)) &&
      Array.isArray(r.done) &&
      r.done.length === checklist.length &&
      r.done.every((x) => typeof x === 'boolean') &&
      (covers.includes(r.cover) || /^data:image\/(?:webp|png|jpeg);base64,/.test(r.cover))
    )
  })
}
