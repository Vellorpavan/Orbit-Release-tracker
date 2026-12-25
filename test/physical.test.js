import assert from 'node:assert/strict'
import test from 'node:test'
import { mediumFor, angleChange, pointerAngle, coast } from '../src/physical.js'
import { types } from '../src/model.js'

test('Every release type uses the matching physical medium', () => {
  assert.deepEqual(types.map(mediumFor), ['reel', 'vinyl', 'reel', 'vinyl', 'vinyl', 'reel'])
})
test('A drag crossing the angular seam keeps the direction and distance', () => {
  assert.equal(angleChange(178, -177), 5)
  assert.equal(angleChange(-177, 178), -5)
  assert.equal(angleChange(90, 0), -90)
})
test('Pointer position accounts for perspective-scaled bounds and ignores the spindle', () => {
  const bounds = { left: 10, top: 20, width: 200, height: 100 }
  assert.equal(pointerAngle(110, 70, bounds), null)
  assert.equal(pointerAngle(210, 70, bounds), 0)
  assert.equal(pointerAngle(110, 20, bounds), -90)
  assert.equal(pointerAngle(210, 120, bounds), 45)
})
test('Spin slows to a stop in both directions with a bounded speed and time', () => {
  assert.deepEqual(coast(0), { degrees: 0, duration: 0 })
  assert.equal(coast(380).degrees, 190)
  assert.equal(coast(-380).degrees, -190)
  assert.ok(coast(1e6).duration < 2)
  assert.ok(Math.abs(coast(-1e6).degrees) < 850)
})
