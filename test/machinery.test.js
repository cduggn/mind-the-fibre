import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../lib/three.module.min.js'
import { makeVehicle } from '../machinery.js'
const bounds = (node) => {
  node.updateWorldMatrix(true, true)
  return new T.Box3().setFromObject(node, true)
}
test('The three crawler sizes sit on the ground, with distinct footprints', () => {
  let last = 0
  for (let i = 0; i < 3; i++) {
    const { root } = makeVehicle('digger', i)
    const box = bounds(root.getObjectByName('Chassis'))
    assert.ok(Math.abs(box.min.y) < 0.01)
    assert.ok(box.max.x > last + 0.1)
    last = box.max.x
    assert.ok(box.max.z > 1 && box.min.z < -1.2)
  }
})
test('The outside glazing never obscures the digger operator’s sightline', () => {
  const { root, eye, update } = makeVehicle('digger')
  update({ inside: true })
  const controls = bounds(root.getObjectByName('Cab controls'))
  assert.ok(controls.min.x < eye.x && controls.max.x > eye.x)
  assert.ok(root.getObjectByName('Monitor').visible)
  assert.ok(!root.getObjectByName('Tinted glass').visible)
  const ray = new T.Raycaster(eye, new T.Vector3(0, -0.25, -1).normalize())
  root.updateMatrixWorld(true)
  assert.equal(ray.intersectObject(root.getObjectByName('Safety cage')).length, 0)
  update({ inside: false })
  assert.ok(root.getObjectByName('Tinted glass').visible)
})
test('Hydraulics position the coupler above the actual work target across the full dig envelope', () => {
  const { root, update } = makeVehicle('digger')
  for (const reach of [0, 0.5, 1])
    for (const lift of [0, 0.5, 1]) {
      update({ reach, lift, inside: true })
      const at = root.getObjectByName('Coupler').getWorldPosition(new T.Vector3())
      assert.ok(Math.abs(at.z + 2.05 + reach * 2.15) < 0.0001)
      assert.ok(Math.abs(at.y - 0.51 - 2.14 * lift) < 0.0001)
      assert.ok(Math.abs(at.x - 0.44) < 0.001)
      root.traverse((obj) => {
        if (obj.name.endsWith(' shaft')) assert.ok(obj.scale.y > 0.2)
      })
    }
})
test('Each tool reaches ground level; changing bucket width or loading changes the visible assembly', () => {
  const { root, update } = makeVehicle('digger')
  const names = ['bucket', 'ditch', 'flail', 'blade', 'grab', 'grader']
  const widths = {}
  for (const tool of names) {
    update({ tool, lift: 0, reach: 0.7 })
    const part = root.getObjectByName(tool),
      box = bounds(part)
    assert.ok(Math.abs(box.min.y) < 0.035, tool + ' ' + box.min.y)
    assert.deepEqual(
      names.filter((n) => root.getObjectByName(n).visible),
      [tool],
    )
    widths[tool] = box.max.x - box.min.x
  }
  assert.ok(widths.ditch < widths.bucket && widths.bucket < widths.grader)
  update({ load: true, curl: 1 })
  assert.ok(root.getObjectByName('Load').visible)
})
test('The pickup has a right-hand driving position, rolling axles and an upgraded body', () => {
  const truck = makeVehicle('pickup')
  assert.ok(truck.eye.x > 0)
  truck.update({ inside: true, time: 0 })
  truck.update({ inside: true, time: 0.04, speed: 5 })
  assert.ok(truck.root.getObjectByName('Axle').rotation.x < 0)
  assert.ok(!truck.root.getObjectByName('Tinted glass').visible)
  assert.ok(bounds(makeVehicle('pickup', 1).root).max.y > bounds(truck.root).max.y + 0.1)
})
test('The trailer can fit the 2.7t crawler between its upright ramps and drawbar', () => {
  const { root } = makeVehicle('trailer')
  const box = bounds(root)
  const machine = bounds(makeVehicle('digger').root.getObjectByName('Chassis'))
  assert.ok(box.min.z < -3.32 && box.max.z > 2.1)
  assert.ok(machine.min.x > -1.05 && machine.max.x < 1.05 && machine.max.z < 2.09)
  assert.equal(root.children.filter((child) => child.name === 'Axle').length, 2)
  assert.ok(box.min.y > -0.005 && box.min.y < 0.01)
})
test('The supporters’ bus and farm tractor each have a visible road from driver height', () => {
  for (const kind of ['bus', 'tractor']) {
    const { root, eye, update } = makeVehicle(kind)
    assert.ok(eye.y > 2)
    update({ inside: true })
    root.updateMatrixWorld(true)
    const ray = new T.Raycaster(eye, new T.Vector3(0, -0.17, -1).normalize())
    root.traverseVisible((obj) => {
      if (obj.isMesh) assert.equal(ray.intersectObject(obj).length, 0, obj.name)
    })
  }
})
test('The survey plane has a rotating prop, visible instruments and enough wingspan to read from altitude', () => {
  const { root, update } = makeVehicle('plane')
  update({ inside: true, time: 1, speed: 30 })
  assert.ok(root.getObjectByName('Cockpit instruments').visible)
  assert.ok(root.getObjectByName('Propeller').rotation.z > 6)
  const box = bounds(root)
  assert.ok(box.max.x - box.min.x > 10)
  assert.ok(Math.abs(box.min.y) < 0.01)
})
test('The waiting airliner can land on all wheels and both engines clear the tarmac', () => {
  const { root } = makeVehicle('jet')
  const box = bounds(root)
  assert.ok(box.max.x > 16 && box.min.x < -16)
  assert.ok(box.min.z < -16 && box.max.z > 17)
  assert.ok(Math.abs(box.min.y) < 0.01)
  assert.ok(box.max.y > 10)
})
test('The pilot can see the instrument faces, and all moving assemblies batch into bounded draw counts', () => {
  for (const kind of ['digger', 'pickup', 'bus', 'tractor', 'plane', 'trailer', 'jet']) {
    const { root, update, eye } = makeVehicle(kind)
    update({ inside: true })
    root.updateMatrixWorld(true)
    let meshes = 0
    root.traverseVisible((obj) => {
      if (obj.isMesh) meshes++
    })
    assert.ok(meshes <= 16, kind + ' ' + meshes)
    if (kind === 'plane') {
      const ray = new T.Raycaster(eye, new T.Vector3(0, -0.3, -0.6).normalize())
      const hits = ray.intersectObject(root, true).filter((hit) => hit.object.visible)
      assert.equal(hits[0].object.name, 'Cockpit instruments')
    }
  }
})
test('the 99 van has a rooftop cone and the driver can see out', () => {
  const { root, eye } = makeVehicle('ice')
  const cone = bounds(root.getObjectByName('The 99 counter'))
  assert.ok(cone.max.y > 3.7 && eye.y > 1 && eye.y < 1.78)
  const ray = new T.Raycaster(eye, new T.Vector3(0, 0, -1))
  assert.equal(ray.intersectObject(root.getObjectByName('The 99 counter')).length, 0)
})
