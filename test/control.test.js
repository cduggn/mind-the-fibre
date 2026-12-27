import test from 'node:test'
import assert from 'node:assert/strict'
import { jobs, places, point, airport } from '../sites.js'
test('the towns, pitch and airport have distinct ground positions on one map', () => {
  assert.ok(places.knock.z > places.aghamore.z && places.aghamore.z > places.airport.z)
  assert.ok(places.airport.z > places.gaa.z && places.gaa.z > places.town.z)
  assert.ok(places.knock.x < places.aghamore.x)
  assert.ok(airport(-220, 0).z > airport(220, 0).z)
  for (const j of jobs) assert.ok(Number.isFinite(point(j, 0).x))
})
import { start, initialSave, name } from '../sim.js'
test('a fresh save can deploy to every contract with a fitted implement', () => {
  const s = initialSave()
  assert.equal(jobs.length, 10)
  for (const j of jobs) {
    const g = start(s, j)
    assert.equal(g.tool, j.tool)
    assert.equal(g.active, 'digger')
    assert.match(name(g), /2.7 t/)
    assert.ok(g.actors.pickup && g.actors.trailer)
  }
})
import { buy, stock, hire, finish } from '../sim.js'
test('a hired tool comes out of the invoice once, purchased tools eliminate hire', () => {
  const s = initialSave(),
    j = jobs.find((j) => j.id === 'hedge'),
    g = start(s, j)
  finish(g)
  finish(g)
  assert.equal(s.cash, 1850 + 2100 - 188)
  const flail = stock.find((a) => a.id === 'flail')
  assert.ok(buy(s, flail))
  assert.ok(!buy(s, flail))
  assert.equal(hire(start(s, j)), 0)
  assert.ok(!buy(s, stock[1]))
})
import { tick, tip, ready, target } from '../sim.js'
function step(g, keys = {}, n = 60) {
  for (let i = 0; i < n; i++) tick(g, keys, 1 / 60)
}
test('aim, tool and time under load all matter', () => {
  const g = start(initialSave(), jobs[0])
  assert.ok(ready(g))
  g.tool = 'ditch'
  step(g, { work: true }, 120)
  assert.equal(g.done, 0)
  g.tool = 'bucket'
  step(g, { extend: -1 })
  step(g, { work: true }, 120)
  assert.equal(g.done, 0)
  step(g, { extend: 1 }, 72)
  step(g, { work: true }, 10)
  assert.equal(g.done, 0)
  step(g, { work: true }, 120)
  assert.equal(g.done, 1)
  assert.ok(!ready(g))
})
test('line-up assist can finish all ten jobs with the starter plant', () => {
  for (const j of jobs) {
    const g = start(initialSave(), j)
    step(g, { assist: true, work: true }, 4200)
    assert.equal(g.phase, 'paid', j.id + ' ' + g.done)
    assert.equal(g.done, j.n)
    assert.ok(g.save.cash > 1850)
  }
})
import { enter, driver } from '../sim.js'
test('Ray walks to the pickup, drives it and leaves the digger where it was', () => {
  const g = start(initialSave())
  const before = { ...driver(g) }
  enter(g)
  assert.equal(g.active, 'foot')
  step(g, { drive: -1 }, 63)
  step(g)
  enter(g)
  assert.equal(g.active, 'pickup')
  step(g, { drive: 1 }, 100)
  assert.ok(driver(g).z < before.z - 10)
  assert.deepEqual(g.actors.digger, before)
})
import { loadTrailer, hitch } from '../sim.js'
import { distance } from '../sites.js'
test('the hitch turns, the load follows and heavy plant needs a tow upgrade', () => {
  const g = start(initialSave())
  enter(g, 'pickup')
  loadTrailer(g)
  step(g, { drive: 1, turn: 0.3 })
  assert.ok(distance(g.actors.digger, g.actors.trailer) < 0.1)
  assert.ok(Math.abs(driver(g).yaw - g.actors.trailer.yaw) > 0.02)
  step(g, {}, 90)
  loadTrailer(g)
  assert.ok(distance(g.actors.digger, g.actors.trailer) > 3)
  const h = start({ ...initialSave(), dig: 2, tow: 1, truck: 1 })
  enter(h, 'pickup')
  loadTrailer(h)
  assert.equal(h.loaded, false)
  enter(h, 'tractor')
  hitch(h)
  loadTrailer(h)
  assert.equal(h.loaded, true)
})
import { flyFromKnock, below, survey } from '../sim.js'
test('the Cub rolls, leaves Knock, spots the apron, banks and cannot eject Ray', () => {
  const g = start(initialSave())
  flyFromKnock(g)
  step(g, { drive: 1 }, 60)
  assert.equal(driver(g).y, 0)
  step(g, { drive: 1 }, 110)
  assert.ok(driver(g).y > 8)
  assert.ok(below(g))
  survey(g)
  survey(g)
  assert.equal(g.save.seen.length, 1)
  enter(g)
  assert.equal(g.active, 'plane')
  step(g, { turn: 1 })
  assert.ok(driver(g).bank > 0.5)
})
import { passenger } from '../sim.js'
test('the waiting passenger jet circles, touches down on 08 and stops before the payslip', () => {
  const g = start(
    initialSave(),
    jobs.find((j) => j.id === 'snow'),
  )
  const a = passenger(g)
  step(g, {}, 200)
  assert.ok(distance(a, passenger(g)) > 50)
  for (let i = 0; i < 3000 && g.phase === 'play'; i++) step(g, { work: true, drive: 1 }, 1)
  assert.equal(g.phase, 'landing')
  assert.equal(g.save.cash, 1850)
  assert.ok(passenger(g).y > 20)
  step(g, {}, 380)
  assert.equal(passenger(g).y, 0)
  assert.ok(passenger(g).speed > 30)
  step(g, {}, 360)
  assert.equal(passenger(g).speed, 0)
  assert.equal(g.phase, 'paid')
})
import { restore } from '../sim.js'
test('a reload keeps the best job, new bucket and upgraded fleet, but rejects a corrupt balance', () => {
  const old = { ...initialSave(), cash: 45000 }
  for (const a of stock) buy(old, a)
  old.best.clear = 1650
  const restored = restore(JSON.parse(JSON.stringify(old)))
  assert.equal(restored.dig, 2)
  assert.equal(restored.tow, 1)
  assert.equal(restored.truck, 1)
  assert.equal(restored.owned.length, 6)
  assert.equal(restored.best.clear, 1650)
  assert.equal(restore({ cash: -5 }).cash, 1850)
})
test('the first grab needs a separate drop before any credit', () => {
  const g = start(
    initialSave(),
    jobs.find((j) => j.id === 'storm'),
  )
  step(g, { work: true }, 120)
  assert.ok(g.carrying)
  assert.equal(g.done, 0)
  assert.ok(!ready(g))
  step(g, { assist: true, work: true }, 145)
  assert.equal(g.done, 1)
})
import { special } from '../sim.js'
test('the 99 van survives reload and three blasts in the coach switch grounds', () => {
  const s = initialSave()
  assert.ok(!start(s).actors.ice)
  s.finds.push('99')
  const g = start(restore(s))
  enter(g, 'ice')
  const p = { ...driver(g) }
  step(g, { drive: 1 }, 85)
  assert.ok(distance(driver(g), p) > 10)
  enter(g, 'bus')
  special(g)
  special(g)
  assert.ok(distance(driver(g), places.croke) > 1000)
  special(g)
  assert.ok(distance(driver(g), places.croke) < 200)
  for (let i = 0; i < 3; i++) special(g)
  assert.ok(distance(driver(g), places.gaa) < 125)
})
test('every job pays once across all three digger sizes, including the tight return passes', () => {
  for (const dig of [0, 1, 2])
    for (const j of jobs) {
      const g = start({ ...initialSave(), dig }, j)
      for (let f = 0; f < 7200 && g.phase !== 'paid'; f++) tick(g, { assist: true, work: true }, 1 / 60)
      assert.equal(g.phase, 'paid', j.id + ' level ' + dig)
      assert.equal(g.done, j.n)
      const cash = 1850 + j.fee - hire(g)
      finish(g)
      assert.equal(g.save.cash, cash)
    }
})
