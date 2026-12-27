import * as T from '../lib/three.module.min.js'
import { makeRay } from '../player.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
test('Ray is an adult at game scale with both boots on the ground', () => {
  const { root } = makeRay()
  const bounds = new T.Box3().setFromObject(root, true)
  assert.ok(bounds.max.y > 1.79 && bounds.max.y < 1.88, bounds.max.y)
  assert.ok(Math.abs(bounds.min.y) < 0.019, bounds.min.y)
  let tris = 0,
    draws = 0
  root.traverse((o) => {
    if (o.isMesh) {
      tris += o.geometry.index.count / 3
      draws++
    }
  })
  assert.ok(tris < 35000 && draws < 45, tris + ' / ' + draws)
})
test('Walking keeps a sole planted while sprinting adds an airborne phase', () => {
  const { root, update } = makeRay()
  const boots = []
  root.traverse((o) => {
    if (o.name === 'Boot') boots.push(o)
  })
  assert.equal(boots.length, 2)
  function stride(speed) {
    const traces = []
    for (let i = 0; i < 60; i++) {
      update({ time: i / 60, speed, step: (i * speed) / 60 })
      root.updateMatrixWorld(true)
      traces.push(boots.map((b) => new T.Box3().setFromObject(b, true).min.y))
    }
    return traces
  }
  const walk = stride(1.55)
  assert.ok(walk.every((feet) => Math.abs(Math.min(...feet)) < 0.015))
  for (let i = 0; i < 2; i++) assert.ok(walk.some((feet) => feet[i] > 0.05))
  for (const speed of [5.8, -5.8]) {
    const running = stride(speed)
    assert.ok(running.some((feet) => Math.min(...feet) > 0.045))
    assert.ok(running.some((feet) => Math.min(...feet) < 0.005))
    assert.ok(running.every((feet) => Math.min(...feet) > -0.01))
  }
})
test('Ray looks around when idle, crouches over work and draws both legs up on jumping', () => {
  const { root, update } = makeRay()
  const head = root.getObjectByName('Head')
  const height = () => head.getWorldPosition(new T.Vector3()).y
  const standing = height()
  update({ time: 2 })
  assert.ok(Math.abs(head.rotation.y) > 0.07)
  update({ time: 3, inspect: true })
  assert.ok(height() < standing - 0.3)
  update({ time: 4, air: true })
  assert.ok(new T.Box3().setFromObject(root, true).min.y > 0.1)
  update({ time: 5 })
  assert.ok(Math.abs(height() - standing) < 0.01)
})
