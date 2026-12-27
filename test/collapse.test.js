import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../lib/three.module.min.js'
import { landmark, updateDamage } from '../landmarks.js'

test('the stand, clubhouse and workshop have their own contact areas', () => {
  const structures = ['gaa', 'yard'].flatMap((kind) => landmark(kind).userData.blocks).filter((b) => b.id)
  assert.deepEqual(
    structures.map((b) => b.id),
    ['gaa-stand', 'gaa-clubhouse', 'yard-shed'],
  )
  const [stand, clubhouse] = structures
  assert.ok(stand.label.includes('Sarsfields'))
  assert.ok(Math.abs(stand.z + 38) > stand.d / 2 + 4)
  assert.ok(stand.x + stand.w / 2 < clubhouse.x - clubhouse.w / 2)
})
function top(root, x, z) {
  root.updateMatrixWorld(true)
  return (
    new T.Raycaster(new T.Vector3(x, 80, z), new T.Vector3(0, -1, 0)).intersectObject(root, true)[0]?.point
      .y ?? 0
  )
}
test('a Main Street shop, airport shed, quayside house and Dublin terrace can fall independently', () => {
  const keys = new Set()
  for (const kind of ['gaa', 'yard', 'village', 'airport', 'croke', 'dublin']) {
    const root = landmark(kind)
    const blocks = root.userData.blocks.filter((b) => b.id)
    for (const b of blocks) {
      assert.ok(b.label)
      assert.ok(!keys.has(b.id))
      keys.add(b.id)
    }
    const [target, next] = blocks
    const untouched = next && top(root, next.x, next.z)
    assert.ok(top(root, target.x, target.z) > 3, kind)
    updateDamage(root, { [target.id]: 0 }, 5)
    assert.ok(top(root, target.x, target.z) < 2, kind)
    if (next) assert.equal(top(root, next.x, next.z), untouched)
  }
  assert.equal(keys.size, 27)
})
test('the stand drops progressively, leaves the goals alone, and resets on the next visit', () => {
  const root = landmark('gaa')
  const original = top(root, 0, -47)
  const post = top(root, -68, -3.25)
  const damage = { 'gaa-stand': 5 }
  updateDamage(root, damage, 5)
  assert.equal(top(root, 0, -47), original)
  updateDamage(root, damage, 5.75)
  const midway = top(root, 0, -47)
  assert.ok(midway > 1 && midway < original - 1)
  updateDamage(root, damage, 9)
  assert.ok(top(root, 0, -47) < 2)
  assert.equal(top(root, -68, -3.25), post)
  updateDamage(root, {}, 0)
  assert.equal(top(root, 0, -47), original)
})
test('the rubble bed stays low and resets cleanly after repeated visits', () => {
  const root = landmark('gaa')
  const original = root.children.length
  for (let run = 0; run < 3; run++) {
    updateDamage(root, { 'gaa-stand': 0 }, 6)
    const profile = Array.from({ length: 42 }, (_, i) => top(root, i - 21, -47))
    assert.ok(Math.max(...profile) > 0.3)
    assert.ok(Math.min(...profile) > 0.12)
    assert.ok(Math.max(...profile) < 1.6)
    assert.ok(top(root, 0, -38) < 0.1)
    updateDamage(root, {}, 0)
    assert.equal(root.children.length, original)
  }
})
test('a cloud rises over the stand and clears after the roof comes down', () => {
  const root = landmark('gaa')
  const damage = { 'gaa-stand': 1 }
  updateDamage(root, damage, 1.3)
  const cloud = root.children.find((c) => c.isPoints)
  assert.ok(cloud.material.opacity > 0)
  const firstY = cloud.scale.y
  updateDamage(root, damage, 2.4)
  assert.ok(cloud.scale.y > firstY)
  updateDamage(root, damage, 4.4)
  assert.equal(cloud.parent, null)
})
