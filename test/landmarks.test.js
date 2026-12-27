import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../lib/three.module.min.js'
import { landmark } from '../landmarks.js'

function model(kind) {
  const group = landmark(kind)
  group.updateMatrixWorld(true)
  assert.ok(group.isGroup)
  const bounds = new T.Box3().setFromObject(group)
  assert.ok(bounds.max.y > 2)
  assert.ok(bounds.min.y > -1)
  assert.ok(group.children.length < 50)
  function top(x, z) {
    const ray = new T.Raycaster(new T.Vector3(x, 100, z), new T.Vector3(0, -1, 0))
    return ray.intersectObject(group, true)[0]?.point.y ?? 0
  }
  return { bounds, top, blocks: group.userData.blocks, group }
}

test('the depot workshop faces the yard and leaves the player bay clear', () => {
  const { top, blocks } = model('yard')
  assert.ok(top(0, -16) > 5)
  assert.equal(top(0, 0), 0)
  assert.equal(blocks.length, 1)
})
test('the Main Street church rises above the shops and the road has no overhead geometry', () => {
  const { top, blocks, bounds } = model('village')
  assert.ok(top(50, -18) > 24)
  assert.ok(top(-55, -20) > 8)
  assert.equal(top(0, 0), 0)
  assert.equal(blocks.length, 11)
  assert.ok(bounds.max.z < -9)
})
test('08/26 is clear through its whole centreline with transverse taxiways out to the apron', () => {
  const group = landmark('airport')
  group.updateMatrixWorld(true)
  function elevation(x, z) {
    return (
      new T.Raycaster(new T.Vector3(x, 120, z), new T.Vector3(0, -1, 0)).intersectObject(group, true)[0]
        ?.point.y ?? 0
    )
  }
  for (let x = -218; x < 219; x += 9) {
    for (const z of [0, 11, -11]) {
      const y = elevation(x, z)
      assert.ok(y > 0.04 && y < 0.08)
    }
  }
  assert.ok(elevation(72, -30) > 0.04)
  assert.ok(elevation(-72, -30) > 0.04)
})
test('the terminal and tower stand north of a clear parking apron', () => {
  const { top, blocks } = model('airport')
  assert.ok(top(41, -84) > 21)
  assert.ok(top(-11, -90) > 8)
  assert.ok(top(0, -55) < 0.08)
  assert.equal(blocks.length, 4)
  for (const b of blocks) assert.ok(b.z + b.d / 2 < -70)
})
test('Fr O’Hara Park has two sets of posts, covered seating and a clear drainage strip', () => {
  const { top, blocks } = model('gaa')
  assert.ok(top(0, -47) > 6)
  assert.ok(top(-68, -3.25) > 12)
  assert.ok(top(68, 3.25) > 12)
  assert.ok(top(0, -38) < 0.08)
  assert.ok(blocks.every((b) => Math.abs(b.z + 38) > b.d / 2 + 1.5))
})
test('Croke Park has three roofed sides, an open Hill 16, and grass ready for resurfacing', () => {
  const { top, blocks, group } = model('croke')
  assert.equal(blocks.length, 8)
  for (const [x, z] of [
    [0, -60],
    [0, 60],
    [90, 0],
  ])
    assert.ok(top(x, z) > 26)
  assert.ok(top(-90, 0) < 14)
  assert.ok(top(0, 0) < 0.08)
  const triangles = group.children.reduce((sum, m) => sum + (m.geometry.index.count * m.count) / 3, 0)
  assert.ok(triangles < 80000)
})
test('the modern basilica and stone church are separate silhouettes in Knock', () => {
  const { top, blocks, bounds } = model('knock')
  assert.ok(top(-12, -44) > 29)
  assert.ok(top(32, -30) > 25)
  assert.equal(blocks.length, 2)
  assert.ok(bounds.max.z < -11)
  assert.ok(top(-12, -15) < 0.1)
})
test('the Custom House dome rises over a quayside with clear roadway', () => {
  const { top, blocks, bounds } = model('dublin')
  assert.ok(top(0, -37) > 40)
  assert.ok(top(82, -24) > 12)
  assert.equal(top(0, 0), 0)
  assert.equal(blocks.length, 9)
  assert.ok(bounds.max.z < -11)
})
test('a truck can enter the stadium and approach the airport apron from the car park', () => {
  const aa = model('airport')
  const cp = model('croke')
  for (let z = -146; z <= -58; z += 2) assert.ok(aa.top(-53, z) < 0.1, 'apron service corridor at z ' + z)
  for (let x = -118; x < -40; x += 2) assert.ok(cp.top(x, -40) < 0.1, 'Hill 16 access at x ' + x)
})
