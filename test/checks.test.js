import test from 'node:test'
import assert from 'node:assert/strict'
import {
  sample,
  isWorkspace,
  calendarFile,
  validTime,
  foldLine,
  selectRows,
  plusDays,
} from '../src/model.js'
import { getContext, createEdition } from '../src/edition.js'
import { probe } from '../src/probe.js'
import { PerspectiveCamera } from 'three'

test('JSON roundtrip accepts saved artwork and an intentionally empty studio', () => {
  const records = sample()
  records[0].cover = 'data:image/webp;base64,AA=='
  assert.equal(isWorkspace(JSON.parse(JSON.stringify(records))), true)
  assert.equal(isWorkspace([]), true)
})

test('Unrecognized data, incomplete tasks and duplicate IDs are kept out of the live workspace', () => {
  const [r] = sample()
  for (const bad of [
    null,
    {},
    [null],
    [r, r],
    [{ ...r, cover: 'https://example.org/1' }],
    [{ ...r, date: 'invalid' }],
    [{ ...r, done: [true] }],
    [{ ...r, platforms: null }],
  ]) {
    assert.equal(isWorkspace(bad), false)
  }
})
test('Impossible dates, rolled-over times and DST gaps are rejected', () => {
  assert(validTime('2028-02-29', '23:59'))
  for (const [d, t] of [
    ['2026-02-29', '10:30'],
    ['2026-01-01', '24:00'],
    ['', '00:00'],
    ['2026-03-04', ''],
  ])
    assert(!validTime(d, t))
  if (Intl.DateTimeFormat().resolvedOptions().timeZone === 'America/Los_Angeles')
    assert(!validTime('2026-03-08', '02:30'))
})
test('Calendar file folds UTF-8 safely and preserves long multilingual notes', () => {
  const line = 'அலை 🌒'.repeat(30)
  const folded = foldLine(line)
  assert.equal(folded.replaceAll('\r\n ', ''), line)
  const text = calendarFile({ ...sample()[0], notes: line + '\r\nNext\rtime' })
  for (const row of text.split('\r\n')) assert(Buffer.byteLength(row) <= 75)
  assert(text.replaceAll('\r\n ', '').includes(line + '\\nNext\\ntime'))
})
test('Agenda shortcuts and release ordering work over New Year', () => {
  const now = +new Date('2026-12-28T12:00')
  assert.equal(plusDays(now, 7), '2027-01-04')
  const items = sample(now)
  const first = selectRows(items, now, { sort: 'Oldest first' })
  assert.deepEqual(selectRows(items, now, { sort: 'Newest first' }), first.reverse())
  assert.equal(selectRows(items, now, { sort: 'Title' })[0].title, 'Afterglow')
})
test('Renderer retries without antialiasing when multisampling is unavailable', () => {
  const calls = []
  const gl = {}
  assert.equal(
    getContext({
      getContext: (name, opts) => {
        calls.push([name, opts.antialias])
        return opts.antialias ? null : gl
      },
    }),
    gl,
  )
  assert.deepEqual(calls, [
    ['webgl2', true],
    ['webgl2', false],
  ])
})
test('Missing WebGL 2 leaves control with the interactive fallback', () => {
  assert.equal(createEdition({ getContext: () => null }), null)
})
test('The graphics check fails on empty canvases, static frames and GL errors', () => {
  const scene = { camera: new PerspectiveCamera(22, 1, 0.1, 40), pose() {} }
  const renderer = { render() {} }
  const gl = {
    NO_ERROR: 0,
    getError: () => 0,
    readPixels(...args) {
      args.at(-1).fill(0)
    },
  }
  const read = () => probe(scene, renderer, gl, 120, 78, 47)
  assert(!read().passed)
  gl.readPixels = (...args) => args.at(-1).fill(255)
  assert(!read().passed)
  gl.getError = () => 1282
  assert.throws(read, /Frame failed/)
})
