import * as T from './lib/three.module.min.js'
import { point, distance, jobs } from './sites.js'
import { ready, target, tip, driver } from './sim.js'
import { batch } from './land.js'

function cone(put, x, y) {
  put(0x302c2c, x, y + 0.05, 0, 0.62, 0.105, 0.62)
  put(0xf4540f, x, y + 0.47, 0, 0.25, 0.87, 0.25, 0, 'cone')
  put(0xfef5dc, x, y + 0.48, 0, 0.153, 0.17, 0.153)
}
function section(job, i, done, rand) {
  const p = point(job, i)
  const root = new T.Group()
  root.position.set(p.x, 0.097, p.z)
  root.rotation.y = job.yaw
  const { put, build } = batch(root)
  const id = job.id,
    d = job.step
  const dirt = 0x5c402c
  function rubble(n, w, h, color, base = 0) {
    for (let k = 0; k < n; k++) {
      const x = (rand() - 0.5) * w
      const r = (0.2 + rand() * 0.45) * h
      put(color, x + base, r * 0.12, (rand() - 0.5) * d, r * 1.5, r, r * 1.7, rand() * 3, 'crown')
    }
  }
  if (id === 'clear' || id === 'hedge') {
    put(dirt, 0, 0, 0, 1.9, 0.05, d + 0.02)
    const h = done ? 0.13 : id === 'clear' ? 0.83 : 1.55
    if (!done) {
      for (let k = 0; k < 36; k++) {
        const x = rand() * 1.84 - 0.92,
          z = (rand() - 0.5) * d
        const ht = (0.45 + rand() * 0.58) * h
        put(0x5b4831, x, 0.37 * ht, z, 0.038, 0.82 * ht, 0.038, rand() * 5, 'box', rand() * 0.42)
        put(
          [0x45621f, 0x80982e, 0x324821, 0x5f7923][k % 4],
          x,
          0.67 * ht,
          z,
          0.29,
          0.45 * ht,
          0.34,
          rand() * 4,
          'crown',
        )
        if (k % 2 === 0) put(0xb9c75f, x, ht, z, 0.02, 0.22, 0.11, rand() * 3, 'box', 0.47)
      }
    } else if (id === 'hedge') put(0x62823a, 0, 0.24, 0, 1.3, 0.51, d)
    else rubble(15, 1.8, 0.16, 0x926942)
  } else if (id === 'drain' || id === 'shelter') {
    const len = id === 'shelter' ? 0.72 : d
    if (done) {
      put(0x291e1a, 0, 0, 0, 0.52, 0.06, len)
      for (const s of [-1, 1]) put(0x63442b, s * 0.27, 0.035, 0, 0.1, 0.1, len)
      rubble(19, 0.56, 0.47, dirt, 0.65)
      if (id === 'shelter') put(0x657077, 0, 0.83, 0, 0.12, 1.61, 0.12)
    } else put(0xffdf8f, 0, 0.015, 0, 0.105, 0.035, len * 0.86)
  } else if (id === 'apron' || id === 'extend' || id === 'pitch') {
    const grass = id === 'pitch'
    const color = grass ? (i % 2 ? 0x70ba48 : 0x5da83b) : id === 'apron' ? 0xa2a39b : 0x36393f
    put(done ? color : grass ? 0x7b512c : id === 'extend' ? 0x665342 : 0x797265, 0, 0, 0, 4, 0.09, d + 0.01)
    if (!done) rubble(47, 3.8, grass ? 0.23 : 0.64, id === 'apron' ? 0x8e8881 : dirt)
    if (done && grass) put(0xfeffda, 1.49, 0.051, 0, 0.09, 0.014, d)
  } else if (id === 'storm') {
    if (!done)
      for (let k = 0; k < 4; k++) {
        const z = (rand() - 0.5) * 1.6
        put(0x644428, 0, 0.25 + k * 0.11, z, 3.5, 0.34, 0.43, rand() * 0.52 - 0.26)
        put(0x42581b, -1.47, 0.54, z, 0.94, 0.71, 0.67, rand() * 4, 'crown')
      }
    else for (let j = 0; j < 3; j++) put(0x5d452e, 3.6, 0.19 + j * 0.32, 0, 0.41, 0.33, 2.4)
  } else if (id === 'snow') {
    if (!done) {
      put(0xe5f0ff, 0, 0, 0, 6, 0.22, d)
      rubble(42, 5.3, 0.78, 0xeaffff)
    }
    for (const s of [-1, 1]) rubble(23, 1.1, done ? 1.18 : 0.53, 0xe5edff, 3.81 * s)
  } else if (id === 'cones') cone(put, done ? 3.3 : 0, 0)
  else if (id === 'protest') {
    const x = done ? 3.3 : 0
    put(0xff611f, x, 0.18, 0, 0.59, 0.36, 2.84)
    put(0xff591e, x, 0.53, 0, 0.36, 0.83, 2.76)
    for (const z of [-0.9, 0, 0.9]) put(0xfaf2d8, x, 0.67, z, 0.39, 0.39, 0.44)
  }
  if (!done) {
    for (const s of [-1, 1]) {
      const x = (id === 'snow' ? 3 : id === 'pitch' ? 2.15 : 1.24) * s
      put(0xe2bf71, x, 0.21, -d * 0.4, 0.043, 0.43, 0.045)
      put(0xff5d1d, x, 0.42, -d * 0.4, 0.06, 0.12, 0.06)
    }
  }
  build()
  return root
}
export function works(scene, g, random) {
  const group = new T.Group()
  scene.add(group)
  const load = new T.Group()
  const { put, build } = batch(load)
  if (g.job?.id === 'cones') cone(put, 0, -0.3)
  else if (g.job?.id === 'protest') {
    put(0xf9692c, 0, 0, 0, 0.4, 0.7, 2.7)
    for (const z of [-0.9, 0, 0.9]) put(0xfff5df, 0, 0.1, z, 0.46, 0.39, 0.42)
  } else put(0x795133, 0, 0, 0, 3.2, 0.39, 0.38)
  build()
  group.add(load)
  const previews = []
  if (!g.job)
    for (const job of jobs) {
      if (job.id === 'snow') continue
      const preview = new T.Group()
      for (let i = 0; i < job.n; i++) preview.add(section(job, i, job.id in g.save.best, random))
      group.add(preview)
      previews.push({ preview, job })
    }
  const rows = []
  if (g.job)
    for (let i = 0; i < g.job.n; i++) {
      const before = section(g.job, i, false, random),
        after = section(g.job, i, true, random)
      group.add(before, after)
      rows.push({ before, after })
    }
  const ring = new T.Mesh(
    new T.RingGeometry(0.87, 0.916, 64),
    new T.MeshBasicMaterial({ color: 0xffc526, side: T.DoubleSide, transparent: true, opacity: 0.93 }),
  )
  ring.rotation.x = -Math.PI / 2
  group.add(ring)
  const hint = new T.Mesh(new T.ConeGeometry(0.15, 0.26, 6), ring.material)
  hint.rotation.z = Math.PI
  group.add(hint)
  const dust = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.05, 0),
    new T.MeshStandardMaterial({ color: g.job?.id === 'snow' ? 0xf7fbff : 0x835e39 }),
    48,
  )
  const o = new T.Object3D()
  group.add(dust)
  return {
    group,
    update() {
      for (const { preview, job } of previews) preview.visible = distance(job.origin, driver(g)) < 420
      rows.forEach(({ before, after }, i) => {
        before.visible = i >= g.done && !(i === g.done && g.carrying)
        after.visible = i < g.done
        before.scale.y = i === g.done ? Math.max(0.05, 1 - g.progress) : 1
      })
      load.visible = !!g.carrying
      if (load.visible) {
        const t = tip(g)
        load.position.set(t.x, 0.39 + 2 * g.lift, t.z)
        load.rotation.y = g.job.yaw
      }
      const p = target(g)
      hint.visible = ring.visible = !!p
      if (p) {
        ring.material.color.set(ready(g) ? 0x6fff93 : 0xffc526)
        ring.position.set(p.x, 0.22, p.z)
        hint.position.set(p.x, 1.53 + Math.sin(g.time * 4) * 0.1, p.z)
      }
      dust.visible = g.progress > 0 || g.stroke > 0.27 || g.time - g.scatter < 0.46
      if (dust.visible) {
        const t = tip(g)
        for (let j = 0; j < 48; j++) {
          const f = (j / 48 + g.time * 1.8) % 1
          o.position.set(
            t.x + Math.sin(j * 25) * f * 1.7,
            0.07 + Math.sin(f * Math.PI) * 0.74,
            t.z + Math.cos(j * 11) * f,
          )
          o.rotation.x = f * 14
          o.updateMatrix()
          dust.setMatrixAt(j, o.matrix)
        }
        dust.instanceMatrix.needsUpdate = true
        dust.frustumCulled = false
      }
    },
    dispose() {
      scene.remove(group)
      group.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.dispose()
          o.dispose?.()
        }
      })
    },
  }
}
