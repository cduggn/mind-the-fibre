import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  initialSave,
  start,
  enter,
  driver,
  tick,
  tip,
  finish,
  restore,
  dump,
  atCoast,
  inspect,
  review,
} from '../sim.js'
import { jobs, distance, places, penalty } from '../sites.js'
import { makeVehicle } from '../machinery.js'
import { Vector3 } from '../lib/three.module.min.js'
import { landmark } from '../landmarks.js'

function go(g, controls = {}, n = 70) {
  for (let f = 0; f < n; f++) tick(g, controls, 1 / 60)
}
test('stepping down from moving tracks stops the digger and leaves the driver free to walk', () => {
  const g = start(initialSave())
  go(g, { drive: 1 })
  enter(g)
  assert.equal(g.active, 'foot')
  assert.equal(g.actors.digger.speed, 0)
  const out = { ...driver(g) }
  go(g, { drive: -1, strafe: -1 }, 70)
  assert.ok(distance(out, driver(g)) > 4)
  enter(g)
  assert.equal(g.active, 'pickup')
})
test('a wall beside the cab leaves the other side open for the driver', () => {
  const g = start(initialSave())
  const { x, z } = driver(g)
  g.blocks = [{ x: x + 2, z, w: 2, d: 6 }]
  enter(g)
  assert.ok(driver(g).x < x)
})
test('the world tip follows the coupler on a slewed machine, even after the controls are released', () => {
  const g = start(initialSave()),
    rig = makeVehicle('digger')
  const p = { ...driver(g) }
  go(g, { swing: 1, extend: -1, lift: -1, curl: 1 }, 54)
  const angle = g.swing
  go(g)
  assert.deepEqual(driver(g), p)
  assert.ok(angle > 1 && g.lift === 0 && g.reach < 0.2 && g.curl > 0.9)
  rig.root.position.set(p.x, 0, p.z)
  rig.update(g)
  const actual = rig.root.getObjectByName('Coupler').getWorldPosition(new Vector3())
  assert.ok(distance(tip(g), actual) < 0.01)
  assert.equal(rig.root.getObjectByName('Chassis').rotation.y, 0)
})
test('the hole and pile stay in separate places after moving the cab and walking away', () => {
  const g = start(initialSave())
  const where = tip(g)
  go(g, { work: true })
  assert.equal(g.soil, 1)
  assert.equal(g.cuts[0].level, -1)
  go(g, { swing: 1 })
  dump(g)
  assert.equal(g.soil, 0)
  assert.equal(g.cuts.length, 2)
  assert.equal(g.cuts[1].level, 1)
  assert.ok(distance(where, g.cuts[1]) > 3)
  enter(g)
  assert.equal(g.cuts.length, 2)
})
test('manual cut on a contract makes a hole, not a payment, and can be refilled', () => {
  const g = start(initialSave(), jobs[1])
  go(g, { dig: true })
  assert.equal(g.done, 0)
  assert.equal(g.cuts.length, 1)
  dump(g)
  assert.equal(g.cuts.length, 0)
})
test('a collapsed stand is passable, charged once, and the next completed contract alone is unpaid', () => {
  const g = start(initialSave(), jobs[1])
  const b = landmark('gaa').userData.blocks.find((b) => b.id === 'gaa-stand')
  g.blocks = [{ ...b, x: b.x + places.gaa.x, z: b.z + places.gaa.z }]
  g.actors.digger.yaw = 0
  go(g, { drive: 1 }, 56)
  go(g, { dig: true }, 82)
  assert.ok(g.damage['gaa-stand'] > 0)
  assert.equal(g.save.cash, 1100)
  go(g, { drive: 1 }, 120)
  assert.ok(driver(g).z < 46)
  assert.equal(g.save.incidents, 1)
  finish(g)
  assert.equal(g.pay.pay, jobs[1].fee)
  const s = restore(JSON.parse(JSON.stringify(g.save)))
  const cash = s.cash
  s.seen.push('pitch')
  start(s, jobs[0])
  const unpaid = start(s, jobs[7])
  finish(unpaid)
  assert.equal(unpaid.pay.pay, 0)
  assert.equal(s.cash, cash)
  assert.equal(restore(s).best.pitch, 0)
  const next = start(s, jobs[0])
  finish(next)
  assert.equal(s.cash, cash + jobs[0].fee)
})
test('Moss follows Ray across the headland and Ray can jump, land and inspect', () => {
  const g = start(initialSave())
  atCoast(g)
  const p = { ...driver(g) }
  go(g, { drive: 1, run: true, jump: true }, 20)
  assert.ok(driver(g).y > 0.7)
  go(g, { drive: 1, run: true }, 75)
  assert.equal(driver(g).y, 0)
  assert.ok(distance(driver(g), p) > 10)
  go(g)
  assert.ok(distance(g.dog, driver(g)) < 2.8)
  inspect(g)
  assert.ok(g.inspectUntil > g.time)
})
test('after training, collecting and stacking four cones settles the balance without changing the ten-job record', () => {
  const s = restore({ owed: true, cash: 0 })
  const g = start(s, penalty)
  go(g, { work: true, assist: true }, 3200)
  assert.equal(g.phase, 'paid')
  assert.equal(g.done, 4)
  assert.equal(s.cash, 0)
  assert.deepEqual(s.best, {})
  assert.equal(s.owed, false)
})
test('a completed site stays available on foot, can only pay once and the cab can realign', () => {
  const g = start(initialSave(), jobs[1])
  go(g, { work: true, assist: true }, 2400)
  const old = g.save.cash
  review(g)
  assert.equal(g.active, 'foot')
  assert.equal(g.done, 9)
  assert.equal(g.phase, 'play')
  finish(g)
  assert.equal(g.save.cash, old)
  enter(g, 'digger')
  go(g, { swing: -1 })
  g.align = true
  go(g)
  assert.ok(Math.abs(g.swing) < 0.01)
})
