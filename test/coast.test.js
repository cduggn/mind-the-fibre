import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../lib/three.module.min.js'
import { coast } from '../coast.js'

const scene = new T.Scene()
const update = coast(scene)
scene.updateMatrixWorld(true)
function top(name, x, z) {
  const ray = new T.Raycaster(new T.Vector3(x, 100, z), new T.Vector3(0, -1, 0))
  return ray.intersectObject(scene.getObjectByName(name), true)[0]?.point.y
}
test('the strand joins the ground, stays level through the walking limit, and slopes into the bay', () => {
  for (const z of [-1690, 230, 310, 422, 2310]) {
    for (const x of [-1475.001, -1481, -1483.99]) assert.ok(Math.abs(top('Strand', x, z)) < 0.001)
    assert.ok(top('Strand', -1504, z) < -1.4)
  }
})
test('the island rises from open water offshore', () => {
  assert.ok(top('Headlands', -1574, 290) > 9)
  assert.equal(top('Headlands', -1518, 305), undefined)
})
test('the tower rises above its island and flashes on the coast, then culls inland', () => {
  const g = { active: 'foot', actors: { foot: { x: -1456 } }, time: 0 }
  update(g, 1)
  const beacon = scene.getObjectByName('Lantern')
  const flash = beacon.material.opacity
  assert.ok(top('West light', -1573, 290) > 36)
  g.time = 1.5
  update(g, 1)
  assert.ok(beacon.material.opacity < flash * 0.5)
  g.actors.foot.x = 2150
  update(g, 1)
  assert.equal(scene.getObjectByName('Atlantic').visible, false)
})
test('the sea lies below the walking area and the cliffs stay beyond the shore boundary', () => {
  const water = scene.getObjectByName('Atlantic swell')
  const bounds = new T.Box3().setFromObject(scene.getObjectByName('Atlantic'))
  assert.ok(bounds.max.x <= -1475)
  const sea = new T.Box3().setFromObject(water)
  assert.ok(sea.max.y < -1.35 && sea.max.x <= -1484)
  assert.ok(sea.min.z <= -1690 && sea.max.z >= 2310)
})
