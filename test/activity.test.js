import { makeVehicle } from '../machinery.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../lib/three.module.min.js'
import { activity, rival } from '../activity.js'
import { places, distance } from '../sites.js'
function setup(origin) {
  const scene = new T.Scene()
  const tick = activity(scene)
  const g = { active: 'foot', actors: { foot: { ...origin } }, time: 0 }
  const run = (t) => {
    g.time = t
    tick(g)
  }
  run(0)
  return { scene, g, run, pitch: scene.getObjectByName('Football') }
}
function position(mesh, i) {
  const matrix = new T.Matrix4()
  mesh.getMatrixAt(i, matrix)
  return new T.Vector3().setFromMatrixPosition(matrix)
}
test('Both GAA grounds have two complete moving teams and distant play goes to sleep', () => {
  const { g, run, pitch } = setup(places.gaa)
  for (const site of [places.gaa, places.croke]) {
    g.actors.foot = { ...site }
    run(0)
    assert.ok(pitch.visible)
    assert.equal(distance(pitch.position, site), 0)
    const shirts = pitch.getObjectByName('Jerseys')
    assert.equal(shirts.count, 30)
    const first = Array.from({ length: 30 }, (_, i) => position(shirts, i))
    run(2)
    for (const [i, p] of first.entries()) {
      assert.ok(Math.abs(p.x) < 68 && Math.abs(p.z) < 41)
      assert.ok(position(shirts, i).distanceTo(p) > 1)
    }
  }
  g.actors.foot = { ...places.knock }
  run(3)
  assert.ok(!pitch.visible)
})
test('The boots land and lift independently and the two kits remain distinct', () => {
  const { run, pitch } = setup(places.gaa)
  const shirts = pitch.getObjectByName('Jerseys')
  const colour = (i) => {
    const c = new T.Color()
    shirts.getColorAt(i, c)
    return c.getHex()
  }
  assert.notEqual(colour(1), colour(16))
  const feet = pitch.getObjectByName('Heads, hands and boots')
  let step = false
  for (let i = 0; i < 20; i++) {
    run(i / 20)
    const left = position(feet, 8),
      right = position(feet, 10)
    assert.ok(Math.min(left.y, right.y) > 0.05)
    if (Math.abs(left.y - right.y) > 0.15) step = true
  }
  assert.ok(step)
  for (const m of pitch.children.filter((m) => m.isInstancedMesh)) {
    assert.equal(m.count, m.instanceMatrix.count)
    assert.ok(m.instanceMatrix.array.every(Number.isFinite))
  }
})
test('The ball travels up the wing between two passing hands, rising between catches', () => {
  const { run, pitch } = setup(places.gaa)
  const ball = pitch.getObjectByName('Football in play')
  const a = ball.position.clone()
  assert.ok(a.y < 1.6 && a.z < -26)
  run(2.03)
  assert.ok(ball.position.y > 5)
  run(2.96)
  assert.ok(ball.position.y < 1.6 && ball.position.distanceTo(a) > 20)
})
test('Players leave a clear radius around working machinery even if Ray drives onto the pitch', () => {
  const { g, run, pitch } = setup(places.gaa)
  const shirts = pitch.getObjectByName('Jerseys')
  const start = position(shirts, 8).add(pitch.position)
  g.actors.digger = start
  g.active = 'digger'
  for (let i = 0; i < 100; i++) {
    run(i * 0.1)
    for (let j = 0; j < 30; j++) assert.ok(distance(position(shirts, j).add(pitch.position), start) > 7.9)
  }
})
test('Pat works the back site in his own colours, then disappears beyond the village', () => {
  const { run, g, scene } = setup({ x: 77, z: 19 })
  const lot = scene.getObjectByName('Pat Pending')
  assert.ok(lot.visible && distance(lot.position, rival) < 0.1)
  const chassis = lot.getObjectByName('Engine cover')
  const normal = makeVehicle('digger', 1).root.getObjectByName('Engine cover')
  assert.notDeepEqual(chassis.geometry.attributes.color.array, normal.geometry.attributes.color.array)
  function tooth() {
    return lot.getObjectByName('Dipper').localToWorld(new T.Vector3(0, 0, -1.7))
  }
  const start = tooth()
  run(2.4)
  assert.ok(tooth().distanceTo(start) > 1)
  g.actors.foot = { ...places.knock }
  run(3)
  assert.ok(!lot.visible)
})
