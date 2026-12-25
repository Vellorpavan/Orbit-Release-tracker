import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Texture, Raycaster, Vector3 } from 'three'
import { makeScene, frameEdition } from '../src/edition.js'
import { sample, clashes, releaseBrief, selectRows, duplicate, checklist } from '../src/model.js'

const now = new Date(2026, 11, 25, 11, 30).getTime()
const all = sample(now)
const [film, song] = all

test('Upcoming reminders and missed deadlines share one attention queue', () => {
  const late = { ...film, date: '2026-12-24' }
  const rows = selectRows([late, ...all], now, { period: 'Needs attention' })
  assert.deepEqual(rows, [film, song, late])
  assert.deepEqual(selectRows(rows, now, { period: 'Needs attention', platform: 'Vimeo' }), [
    film,
    late,
  ])
})
test('Collision warnings require another unreleased title, a common platform, date and time', () => {
  const same = { ...song, date: film.date, time: film.time }
  assert.deepEqual(clashes(film, [film, same]), [same])
  for (const edit of [
    { platforms: ['Spotify'] },
    { date: song.date },
    { time: song.time },
    { status: 'Released' },
  ])
    assert.deepEqual(clashes(film, [{ ...same, ...edit }]), [])
})
test('Duplicating a title preserves creative information while resetting release state', () => {
  const draft = duplicate(film, now)
  assert.notEqual(draft.id, film.id)
  assert.equal(draft.date, '2026-12-26')
  assert.equal(draft.status, 'Draft')
  assert.equal(draft.cover, film.cover)
  assert.deepEqual(draft.platforms, film.platforms)
  assert.equal(draft.done.some(Boolean), false)
})
test('Release brief includes the time zone and only open tasks', () => {
  const brief = releaseBrief(film, 'Asia/Kolkata')
  for (const s of [film.title, film.artist, film.notes, 'Asia/Kolkata', checklist.at(-1)])
    assert.ok(brief.includes(s))
  assert.ok(!brief.includes(checklist[0]))
  assert.match(releaseBrief({ ...film, done: checklist.map(() => true) }), /checklist complete/i)
})

for (const record of [film, song]) {
  test(record.type + ' has valid 3D geometry and separates from the sleeve', () => {
    // Test real Three.js geometry and ray intersections, independent of the GPU renderer.
    const { scene, camera, disc, sleeve, pose, dispose } = makeScene(
      null,
      record,
      () => new Texture(),
    )
    const controls = Object.fromEntries(
      ['angle', 'flip', 'x', 'y', 'slide'].map((k) => [k, { get: () => (k === 'slide' ? 1 : 0) }]),
    )
    pose(controls)
    scene.updateMatrixWorld(true)
    const a = new Box3().setFromObject(sleeve),
      b = new Box3().setFromObject(disc)
    assert.ok(a.max.x < 0.1 && b.min.x > 0)
    assert.ok(b.max.x - b.min.x > 1.85)
    assert.ok(b.max.z > b.min.z)
    const center = new Vector3()
    disc.getWorldPosition(center)
    const direction = disc.getWorldDirection(new Vector3()).negate()
    const origin = center.clone().addScaledVector(direction, -2)
    const hits = new Raycaster(origin, direction).intersectObjects(disc.children)
    assert.equal(hits.length, 0, 'Spindle hole is open')
    scene.traverse((o) => {
      if (o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    })
    for (const [w, h, d] of [
      [760, 408, 274],
      [300, 213, 115],
      [560, 299, 201],
    ]) {
      frameEdition(camera, w, h, d)
      for (const bounds of [a, b]) {
        for (const corner of [bounds.min, bounds.max]) {
          const p = corner.clone().project(camera)
          assert.ok(
            Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1,
            'Scene fits within the viewport',
          )
        }
      }
    }
    controls.flip.get = () => 180
    pose(controls)
    scene.updateMatrixWorld(true)
    assert.ok(sleeve.getWorldDirection(new Vector3()).z < -0.95)
    dispose()
  })
}
