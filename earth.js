import * as T from './lib/three.module.min.js'
import { driver, groundAt } from './sim.js'
import { distance } from './sites.js'

// Cut through every layer of the original lawn, road or pitch using a local top-down mask.
export function earth(scene) {
  const mask = document.createElement('canvas')
  mask.width = mask.height = 1024
  const ink = mask.getContext('2d')
  const atlas = new T.CanvasTexture(mask)
  atlas.flipY = false
  atlas.generateMipmaps = false
  atlas.minFilter = T.LinearFilter
  const centre = new T.Vector2()

  const patched = new WeakSet()
  function cut(object) {
    object.traverse((o) => {
      const m = o.material
      if (!o.isMesh || !m?.isMeshStandardMaterial || patched.has(m)) return
      patched.add(m)
      const prev = m.onBeforeCompile
      m.onBeforeCompile = function (shader, webgl) {
        prev.call(this, shader, webgl)
        shader.uniforms.holes = { value: atlas }
        shader.uniforms.midpoint = { value: centre }
        shader.vertexShader =
          'varying vec3 fieldPos;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            `
     vec4 coord=vec4(transformed,1.);
     #ifdef USE_INSTANCING
     coord=instanceMatrix*coord;
     #endif
     fieldPos=(modelMatrix*coord).xyz;
     #include <project_vertex>
    `,
          )
        shader.fragmentShader =
          'varying vec3 fieldPos;uniform sampler2D holes;uniform vec2 midpoint;\n' +
          shader.fragmentShader.replace(
            '#include <clipping_planes_fragment>',
            `
     #include <clipping_planes_fragment>
     if(fieldPos.x < -1475.)discard;
     vec2 groundUV=(fieldPos.xz-midpoint)/128.+.5;
     if(abs(fieldPos.y)<.15 && max(abs(groundUV.x-.5),abs(groundUV.y-.5))<.5 && texture2D(holes,groundUV).a>.51)discard;
    `,
          )
      }
      m.customProgramCacheKey = () => prev.toString() + 'earth'
    })
  }
  cut(scene)
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
    flatShading: true,
  })
  const grain = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < grain.length; i += 4) {
    const b = 135 + Math.floor(Math.random() * 120)
    grain.set([b, b, b, 255], i)
  }
  material.map = new T.DataTexture(grain, 256, 256)
  material.map.wrapS = material.map.wrapT = T.RepeatWrapping
  material.map.generateMipmaps = true
  material.map.minFilter = T.LinearMipmapLinearFilter
  material.map.needsUpdate = true
  const soil = new T.Mesh(new T.BufferGeometry(), material)
  soil.receiveShadow = true
  soil.visible = false
  scene.add(soil)
  let last, version
  function refresh(g) {
    const a = driver(g)
    if (
      last === g &&
      g.revision === version &&
      (!g.cuts.length || Math.hypot(a.x - centre.x, a.z - centre.y) < 26)
    )
      return
    last = g
    version = g.revision
    centre.set(a.x, a.z)
    ink.clearRect(0, 0, 1024, 1024)
    const points = [],
      colours = [],
      indices = []
    for (const p of g.cuts) {
      if (distance(p, a) > 60) continue
      const hole = p.level < 0
      const r = p.radius,
        y = Math.max(-1.6, Math.min(1.7, p.level * 0.4))
      if (hole) {
        ink.beginPath()
        ink.arc(512 + (p.x - a.x) * 8, 512 + (p.z - a.z) * 8, r * 7.7, 0, Math.PI * 2)
        ink.fill()
      }
      const rings = hole
        ? [
            [1.24, -0.05, 0x443423],
            [1, 0.155, 0x816341],
            [0.91, 0.158, 0x503825],
            [0.89, y * 0.4, 0x664029],
            [0.69, y * 0.97, 0x39251a],
            [0, y, 0x211813],
          ]
        : [
            [1.25, -0.04, 0x3c291f],
            [1, 0.14, 0x67452d],
            [0.69, y * 0.86, 0x815635],
            [0.33, y + 0.13, 0x694125],
            [0, y + 0.15, 0x886141],
          ]
      const n = 61
      for (const [j, [size, height, tint]] of rings.entries()) {
        for (let i = 0; i < n; i++) {
          const angle = (i * 2 * Math.PI) / n
          const noise = Math.sin(i * 12.23 + j * 53.1 + p.x) * Math.cos(i * 44 + p.z)
          const radius = (size + size * noise * (hole ? 0.058 : 0.138)) * r
          const idx = points.length / 3,
            next = idx + (i === n - 1 ? 1 - n : 1)
          points.push(
            p.x + radius * Math.cos(angle),
            height + noise * 0.083 * size,
            p.z + radius * Math.sin(angle),
          )
          colours.push(...new T.Color(tint).multiplyScalar(1 + noise * 0.42).toArray())
          if (j) indices.push(idx - n, idx, next - n, next - n, idx, next)
        }
      }
    }
    atlas.needsUpdate = true
    soil.visible = points.length > 0
    soil.geometry.dispose()
    const geo = (soil.geometry = new T.BufferGeometry())
    const uv = []
    for (let i = 0; i < points.length; i += 3)
      uv.push(points[i] + points[i + 1] * 0.83, points[i + 2] + points[i + 1] * 0.79)
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
  }
  return { cut, refresh }
}

// Keep a short trail of paired wheel or track impressions without adding per-print draw calls.
export function treadMarks(scene) {
  const count = 480
  const marks = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ color: 0x26180d, transparent: true, opacity: 0.32, depthWrite: false }),
    count,
  )
  marks.frustumCulled = false
  marks.count = 0
  scene.add(marks)
  const step = new T.Object3D()
  let last,
    vehicle,
    game,
    index = 0
  return (g) => {
    const a = driver(g)
    if (game !== g) {
      marks.count = 0
      index = 0
      game = g
      last = null
    }
    if (g.active === 'foot' || g.active === 'plane' || g.phase === 'landing') return
    if (vehicle !== g.active || !last || distance(a, last) > 4) {
      last = { ...a }
      vehicle = g.active
      return
    }
    const tracked = vehicle === 'digger',
      stride = tracked ? 0.24 : 0.36
    if (distance(last, a) < stride) return
    const c = Math.cos(a.yaw),
      s = Math.sin(a.yaw),
      size = tracked ? [1, 1.28, 1.68][g.save.dig] : 1
    for (const side of [-1, 1]) {
      const x = side * (tracked ? 0.65 * size : 0.78)
      const p = { x: a.x + x * c, z: a.z - x * s }
      if (groundAt(g, p)) continue
      step.position.set(p.x, 0.092, p.z)
      step.rotation.set(-Math.PI / 2, a.yaw, 0, 'YXZ')
      step.scale.set(tracked ? 0.34 * size : 0.221, tracked ? 0.14 : 0.314, 1)
      step.updateMatrix()
      marks.setMatrixAt(index, step.matrix)
      marks.count = Math.max(marks.count, index + 1)
      index = (index + 1) % count
    }
    marks.instanceMatrix.needsUpdate = true
    last = { ...a }
  }
}
