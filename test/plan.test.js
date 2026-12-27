import { test } from 'node:test'
import assert from 'node:assert/strict'
import { places, offset } from '../sites.js'
import { landmark } from '../landmarks.js'
import { footprints } from '../plan.js'

test('switching to overhead preserves the location and extent of every destructible building', () => {
  const map = footprints().filter((b) => b.id)
  const ids = []
  for (const p of Object.values(places)) {
    if (!p.model) continue
    for (const b of landmark(p.model).userData.blocks) {
      if (!b.id) continue
      ids.push(b.id)
      const area = map.find((t) => t.id === b.id)
      const xy = offset(p, b.x, b.z, p.yaw)
      assert.ok(area && Math.hypot(area.x - xy.x, area.z - xy.z) < 0.01, b.id)
      assert.deepEqual([area.w, area.d], [b.w, b.d])
    }
  }
  assert.equal(map.length, ids.length)
})
