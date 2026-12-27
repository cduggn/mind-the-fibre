import * as T from './lib/three.module.min.js'

const slate = 0x384554,
  zinc = 0x98a6aa,
  white = 0xf6f2de,
  dark = 0x25313b
const glass = 0x44657b,
  brass = 0xf3b12b,
  red = 0xc13e32,
  grass = 0x599845
const half = Math.PI / 2
const axis = new T.Vector3(0, 1, 0)
const V = (x, y, z) => new T.Vector3(x, y, z)
const rotate = (x = 0, y = 0, z = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'))

function grain() {
  const size = 256
  const pixels = new Uint8Array(size * size * 4)
  let seed = 365
  for (let i = 0; i < size * size; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    const light = 186 + (seed >>> 26)
    pixels.set([light, light, light, 255], i * 4)
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipMapLinearFilter
  map.needsUpdate = true
  return map
}
const surfaces = new T.MeshStandardMaterial({ roughness: 0.83, map: grain() })
surfaces.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <uv_vertex>',
    `
    #include <uv_vertex>
    vec3 surface = (instanceMatrix * vec4(position,1.0)).xyz;
    vec3 plane = abs(normalize(mat3(instanceMatrix) * normal));
    if (plane.y > 0.6) vMapUv = surface.xz * 0.14;
    else if (plane.z > 0.6) vMapUv = surface.xy * 0.25;
    else vMapUv = surface.zy * 0.25;
  `,
  )
}
const markings = new T.MeshStandardMaterial({
  roughness: 0.88,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
})

// Keep each landmark batched by material. A collapse only rewrites the struck building's instance slots.
const buildings = new WeakMap()
const hidden = new T.Matrix4().makeScale(0.001, 0.001, 0.001).setPosition(0, -2, 0)
const falling = new T.Matrix4()

function fall(parts, elapsed) {
  for (const { mesh, i, transform } of parts) {
    const x = transform.elements[12],
      y = transform.elements[13],
      z = transform.elements[14]
    const t = Math.max(0, elapsed - 0.11 * Math.abs(Math.sin(x + z)))
    const drop = 4.9 * t * t
    let pose = transform
    if (t > 0) {
      // Pitch around the centre of each piece. Long roof beams separate from the seat rows.
      const angle = Math.min(1, drop / (y + 1)) * 0.38 * Math.cos(x + z)
      pose = falling
        .makeRotationX(angle)
        .multiply(transform)
        .setPosition(x, y - drop, z + t * angle)
    }
    const gone = elapsed > 3 || drop > y * 2 + 2
    if (i === undefined) {
      mesh.visible = !gone
      mesh.matrix.copy(pose)
      mesh.matrixWorldNeedsUpdate = true
    } else {
      mesh.setMatrixAt(i, gone ? hidden : pose)
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}

const concrete = new T.BoxGeometry()
function wreckage({ id, w, d, x, z }) {
  const count = Math.min(1150, Math.ceil(w * d * 0.7))
  const rubble = new T.InstancedMesh(concrete, surfaces, count + 1)
  rubble.name = id + ' rubble'
  rubble.castShadow = rubble.receiveShadow = true
  rubble.position.set(x, 0, z)
  const tint = id === 'gaa-stand' ? 0xe4772e : id.startsWith('croke-') ? 0x37678b : 0x9b5638
  const materials = [zinc, slate, 0xb7ab9e, 0x897e70, 0xb5b3a5, dark, tint]
  const stone = new T.Object3D()
  stone.scale.set(w, 0.15, d)
  stone.position.y = 0.08
  stone.updateMatrix()
  rubble.setMatrixAt(0, stone.matrix)
  rubble.setColorAt(0, new T.Color(0x736b60))
  for (let i = 1; i <= count; i++) {
    // Stable placement across repeat visits, without building any debris for intact sites.
    const u = ((i * 0.754877666) % 1) - 0.5,
      v = ((i * 0.569840296) % 1) - 0.5
    const radius = 0.32 + Math.abs(Math.sin(i * 37)) * 0.55
    const beam = i % 9 === 0
    stone.scale.set(beam ? 3.7 : radius, 0.17 + radius * 0.24, beam ? 0.18 : radius * 0.89)
    stone.rotation.set(Math.sin(i) * 0.46, i * 1.791, Math.cos(i) * 0.28)
    stone.position.set(u * w, 0.16 + radius * (0.37 - 0.58 * (u * u + v * v)), v * d)
    stone.updateMatrix()
    rubble.setMatrixAt(i, stone.matrix)
    rubble.setColorAt(i, new T.Color(materials[i % materials.length]))
  }
  return rubble
}

function dustSprite() {
  const pixels = new Uint8Array(32 * 32 * 4)
  for (let i = 0; i < 32 * 32; i++) {
    const radius = Math.hypot((i % 32) - 15.5, Math.floor(i / 32) - 15.5)
    pixels.set([255, 255, 255, 255 * Math.max(0, 1 - radius / 16) ** 2], i * 4)
  }
  const map = new T.DataTexture(pixels, 32, 32)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
const dustMap = dustSprite()

function dustCloud({ x, z, w, d }) {
  const positions = []
  const count = Math.min(440, Math.round(w * d * 0.42))
  for (let i = 0; i < count; i++) {
    positions.push(
      (((i * 0.754877666) % 1) - 0.5) * w,
      0.15 + ((i * 0.32378) % 1),
      (((i * 0.569840296) % 1) - 0.5) * d,
    )
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const puffs = new T.Points(
    geo,
    new T.PointsMaterial({ color: 0xc9b694, map: dustMap, transparent: true, depthWrite: false }),
  )
  puffs.position.set(x, 0.22, z)
  return puffs
}

export function updateDamage(root, damage, time) {
  for (const building of buildings.get(root)) {
    const hit = damage[building.block.id]
    const elapsed = hit === undefined ? 0 : Math.min(3.2, Math.max(0, time - hit))
    if (building.elapsed === elapsed) continue
    building.elapsed = elapsed
    fall(building.parts, elapsed)
    if (elapsed > 0 && elapsed < 3.2) {
      if (!building.dust) {
        building.dust = dustCloud(building.block)
        root.add(building.dust)
      }
      const { dust } = building
      dust.material.opacity = 0.6 * Math.sin((elapsed * Math.PI) / 3.2)
      dust.material.size = 3 + elapsed * 2
      dust.scale.set(1 + elapsed * 0.03, elapsed * 1.25, 1 + elapsed * 0.03)
    } else if (building.dust) {
      root.remove(building.dust)
      building.dust.geometry.dispose()
      building.dust.material.dispose()
      building.dust = null
    }
    if (elapsed > 0) {
      if (!building.rubble) {
        building.rubble = wreckage(building.block)
        root.add(building.rubble)
      }
      building.rubble.scale.y = Math.min(1, elapsed * 1.2)
    } else if (building.rubble) {
      root.remove(building.rubble)
      building.rubble.dispose()
      building.rubble = null
    }
  }
}

function build(kind) {
  const group = new T.Group()
  group.name = kind
  const blocks = (group.userData.blocks = [])
  const batches = new Map()
  const structures = []
  buildings.set(group, structures)
  let active
  let basis = new T.Matrix4()
  function place(x, z, angle, fn) {
    const parent = basis
    basis = parent.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x, 0, z))
    fn()
    basis = parent
  }
  function block(x, z, w, d) {
    const p = V(x, 0, z).applyMatrix4(basis)
    const sideways = Math.abs(basis.elements[0]) < 0.5
    const area = { x: p.x, z: p.z, w: sideways ? d : w, d: sideways ? w : d }
    blocks.push(area)
    return area
  }
  function building(id, label, x, z, w, d, fn) {
    const area = Object.assign(block(x, z, w, d), { id, label })
    active = { block: area, parts: [], elapsed: 0 }
    structures.push(active)
    fn()
    active = undefined
  }
  function part(shape, color, x, y, z, w, h, d, q = rotate()) {
    if (!batches.has(shape)) batches.set(shape, [])
    const transform = new T.Matrix4().compose(V(x, y, z), q, V(w, h, d)).premultiply(basis)
    batches.get(shape).push({ transform, color, active })
  }
  function box(color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    part('box', color, x, y, z, w, h, d, rotate(rx, ry, rz))
  }
  function slab(color, x, z, w, d, y = 0.055) {
    part('ground', color, x, y - 0.016, z, w, 0.032, d)
  }
  function stripe(x, z, w, d, color = white, y = 0.066) {
    part('marking', color, x, y, z, w, 0.005, d)
  }
  function cylinder(color, x, y, z, r, h) {
    part('round', color, x, y, z, r, h, r)
  }
  function rod(color, a, b, r = 0.075) {
    const from = V(...a),
      to = V(...b)
    const mid = from.clone().lerp(to, 0.5)
    const length = from.distanceTo(to)
    part(
      'pipe',
      color,
      mid.x,
      mid.y,
      mid.z,
      r,
      length,
      r,
      new T.Quaternion().setFromUnitVectors(axis, to.sub(from).normalize()),
    )
  }
  function sign(text, x, y, z, w, h, bg = dark, fg = '#fff4d8', rx = 0, ry = 0) {
    if (typeof document === 'undefined') return
    const canvas = document.createElement('canvas')
    canvas.width = Math.min(1024, Math.max(128, Math.ceil((w / h) * 112)))
    canvas.height = Math.min(512, Math.round((canvas.width * h) / w))
    const ctx = canvas.getContext('2d')
    const width = canvas.width,
      height = canvas.height
    ctx.fillStyle = '#' + bg.toString(16).padStart(6, '0')
    ctx.fillRect(0, 0, width, height)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold ' + Math.floor(height * 0.73) + 'px system-ui, sans-serif'
    ctx.fillStyle = fg
    ctx.fillText(text, width / 2, height * 0.52, width * 0.93)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
    mesh.name = text
    mesh.position.set(x, y, z)
    mesh.rotation.set(rx, ry, 0, 'YXZ')
    mesh.applyMatrix4(basis)
    if (active) {
      mesh.matrixAutoUpdate = false
      active.parts.push({ mesh, transform: mesh.matrix.clone() })
    }
    group.add(mesh)
  }
  function panes(x, y, z, w, h, n, frame = white) {
    box(frame, x, y, z, w + 0.14, h + 0.14, 0.12)
    box(glass, x, y, z + 0.055, w, h, 0.06)
    box(0x64879a, x, y + h * 0.27, z + 0.09, w, h * 0.34, 0.02)
    for (let i = 1; i < n; i++) box(frame, x - w / 2 + (w * i) / n, y, z + 0.115, 0.06, h, 0.045)
    box(frame, x, y + h * 0.11, z + 0.12, w, 0.055, 0.05)
    box(frame, x, y - h / 2 - 0.05, z + 0.1, w + 0.3, 0.1, 0.32)
  }
  function roof(x, eave, z, w, rise, d, color = slate) {
    const angle = Math.atan2(rise, d / 2)
    const length = Math.hypot(d / 2, rise)
    for (const s of [-1, 1])
      box(color, x, eave + rise / 2, z + (s * d) / 4, w + 0.45, 0.18, length + 0.18, s * angle)
    rod(color, [x - w / 2 - 0.25, eave + rise, z], [x + w / 2 + 0.25, eave + rise, z], 0.15)
    for (const s of [-1, 1]) {
      const px = x + s * (w / 2 - 0.06)
      for (let j = 0; j < 12; j++)
        box(color, px, eave + ((j + 0.5) * rise) / 12, z, 0.13, rise / 12, d * (1 - j / 12))
    }
  }
  function finish() {
    for (const [shape, items] of batches) {
      let geom
      switch (shape) {
        case 'pipe':
          geom = new T.CylinderGeometry(1, 1, 1, 6)
          break
        case 'round':
          geom = new T.CylinderGeometry(1, 1, 1, 16)
          break
        case 'point':
          geom = new T.ConeGeometry(1, 1, 8)
          break
        case 'dome':
          geom = new T.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, half)
          break
        case 'leaf':
          geom = new T.IcosahedronGeometry(1, 0)
          break
        default:
          geom = new T.BoxGeometry()
      }
      const material = shape === 'marking' ? markings : surfaces
      const mesh = new T.InstancedMesh(geom, material, items.length)
      mesh.name = kind + ' ' + shape
      for (const [i, { transform, color, active }] of items.entries()) {
        active?.parts.push({ mesh, i, transform })
        mesh.setMatrixAt(i, transform)
        mesh.setColorAt(i, new T.Color(color))
      }
      mesh.castShadow = shape !== 'ground' && shape !== 'marking'
      mesh.receiveShadow = true
      group.add(mesh)
    }
    return group
  }
  return { place, block, building, part, box, slab, stripe, cylinder, rod, sign, panes, roof, finish }
}

function yard({ building, box, slab, sign, panes, roof, rod }) {
  slab(0x9e9a88, 0, -18, 42, 19)
  building('yard-shed', 'Ray’s workshop', 0, -19, 40, 18, () => {
    box(0x4c645a, 0, 3, -19, 40, 6, 18)
    roof(0, 6, -19, 40, 2, 18, 0x546577)
    for (let i = -19.8; i < 20; i += 0.42) box(0x627a6d, i, 3, -9.96, 0.07, 6, 0.06)
    box(0xa6a598, 0, 0.68, -9.92, 40, 1.36, 0.18)
    for (const x of [-15, -5, 5]) {
      box(dark, x, 2.52, -9.78, 8.2, 5.04, 0.22)
      box(zinc, x, 2.4, -9.64, 7.8, 4.8, 0.12)
      for (let i = 0; i < 18; i++) box(0x738392, x, 0.24 + i * 0.26, -9.55, 7.8, 0.035, 0.075)
      panes(x, 3.54, -9.53, 7.3, 0.51, 8, dark)
      for (const s of [-1, 1]) {
        const px = x + s * 4.2
        rod(brass, [px, 0, -9.36], [px, 1.3, -9.36], 0.125)
        for (let j = 0; j < 2; j++) box(dark, px, 0.73 + j * 0.37, -9.36, 0.25, 0.13, 0.25)
      }
    }
    panes(13, 2, -9.79, 4.8, 1.7, 3)
    box(0x1e3e39, 17.4, 1.27, -9.72, 1.5, 2.54, 0.24)
    panes(17.4, 1.76, -9.62, 1, 0.92, 1, dark)
    sign('RAY’S  •  GROUNDWORKS', 14.7, 4.44, -9.68, 9.3, 1.7, dark, '#ffb416')
  })
}

const builders = { yard, village, airport, gaa, croke, knock, dublin }
export function landmark(kind) {
  const scene = build(kind)
  builders[kind](scene)
  return scene.finish()
}

function church({ block, box, rod, part, panes, roof }, x, z) {
  const stone = 0x938777,
    trim = 0xc6b9a2
  block(x, z - 10, 13, 20)
  box(stone, x, 4.4, z - 11, 13, 8.8, 18)
  roof(x, 8.8, z - 11, 13, 3.8, 18)
  box(stone, x, 8, z - 3, 5.6, 16, 6)
  for (const s of [-1, 1]) {
    for (const j of [0, 5]) {
      box(trim, x + s * 2.7, 8, z - 0.38 - j, 0.58, 16.3, 1.3)
      part('point', slate, x + s * 2.7, 17.1, z - 0.38 - j, 0.48, 2, 0.48)
    }
    panes(x + s * 4.6, 5, z - 1.89, 1.38, 4, 2, trim)
    box(trim, x + s * 6.23, 4.5, z - 2, 0.66, 9, 0.78)
  }
  for (const y of [4, 10.4, 15.4, 16]) box(trim, x, y, z - 3, 6, 0.25, 6.6)
  box(0x71412f, x, 1.65, z + 0.05, 2.4, 3.3, 0.19)
  panes(x, 7.36, z + 0.06, 1.5, 4, 2, trim)
  for (let j = 0; j < 2; j++) {
    const dx = x + (j - 0.5) * 1.6
    box(dark, dx, 12.99, z + 0.09, 1.12, 3, 0.18)
    for (let i = 0; i < 9; i++) box(0x564f45, dx, 11.76 + i * 0.3, z + 0.21, 1.11, 0.12, 0.17, 0.3)
  }
  part('point', slate, x, 21, z - 3, 3.4, 10, 3.4)
  rod(dark, [x, 25.9, z - 3], [x, 27.7, z - 3], 0.09)
  rod(dark, [x - 0.64, 27.1, z - 3], [x + 0.64, 27.1, z - 3], 0.085)
}
function village(s) {
  const { place, building, box, slab, sign, panes, roof, rod, part } = s
  const stores = [
    ['NÍ BHRIAIN   •   FLOWERS', 0xffedc4, 0x346655],
    ['DOYLE’S', 0xd3e0bb, 0x933b3a],
    ['MARKET  SQUARE   •   GROCER', 0xf3cb72, 0x294654],
    ['BYRNE   &   SONS', 0xf5dfc2, 0x345775],
    ['C.  BURKE', 0xc87355, 0x2d443a],
    ['THE  BELL', 0xb6c4ac, 0x68292d],
    ['FALLON’S   BAKERY', 0xffedbf, 0x6d5035],
    ['Main Street Motors', 0xadc4ca, 0x214260],
    ['O’DEA   •   CHEMIST', 0xf3cb92, 0x266552],
    ['M.  RYAN', 0xecdfd5, 0x773c35],
  ]
  slab(0xbdb9aa, 0, -13.6, 120, 4.3)
  box(0xa6a49b, 0, 0.08, -11.44, 120, 0.16, 0.28)
  for (let i = -60; i < 60; i += 2.2) box(0x8c8f89, i, 0.075, -13.58, 0.025, 0.04, 4)
  stores.forEach(([name, wall, front], i) =>
    place(-55 + i * 9.85, 0, 0, () => {
      const h = 7 + (i % 3) * 0.42
      const z = -15.3 - (i % 2) * 0.34
      building('shop-' + i, name.replace(/ +/g, ' '), 0, z - 5, 9.82, 10, () => {
        box(wall, 0, h / 2, z - 5, 9.82, h, 10)
        roof(0, h, z - 5, 9.45, 2.1, 10, i % 3 ? slate : 0x455361)
        box(0x9c5e40, 3.7, h + 2, z - 5, 1.1, 2.4, 1.18)
        box(0xcec0a3, 3.7, h + 3.2, z - 5, 1.25, 0.25, 1.3)
        for (const x of [3.39, 4.01]) box(0xad674a, x, h + 3.51, z - 5, 0.3, 0.44, 0.32)
        for (const x of [-3.15, 0, 3.15]) panes(x, h - 1.81, z + 0.045, 1.55, 2.04, 2)
        box(white, 0, h - 0.19, z + 0.05, 9.85, 0.21, 0.23)
        box(front, 0, 1.9, z + 0.08, 9.75, 3.75, 0.22)
        for (const x of [-2.64, 2.64]) panes(x, 1.65, z + 0.26, 3.34, 2, 3, front)
        box(dark, 0, 1.37, z + 0.21, 1.45, 2.74, 0.19)
        panes(0, 1.8, z + 0.29, 1, 1.39, 1, front)
        box(brass, 0.47, 1.17, z + 0.37, 0.08, 0.28, 0.1)
        for (const x of [-4.7, -0.85, 0.85, 4.7]) {
          box(front, x, 1.41, z + 0.31, 0.24, 2.82, 0.29)
          box(0x222b33, x, 0.27, z + 0.33, 0.34, 0.54, 0.35)
        }
        box(front, 0, 3.32, z + 0.33, 9.73, 1.04, 0.42)
        sign(name, 0, 3.34, z + 0.56, 9.21, 0.86, front)
        box(brass, 0, 2.85, z + 0.5, 9.8, 0.05, 0.22)
        box(front, 0, 3.89, z + 0.38, 9.85, 0.14, 0.53)
        if (i === 2 || i === 0 || i === 6) {
          for (let j = 0; j < 18; j++)
            box(j % 2 ? white : front, -4.25 + 0.5 * j, 2.55, z + 1, 0.5, 0.075, 1.37, 0.28)
          for (const x of [-2.56, 2.56]) {
            box(0x8c6a47, x, 0.34, z + 0.99, 2.87, 0.59, 0.63)
            for (let j = 0; j < 7; j++)
              part('leaf', i === 2 ? 0xc76124 : 0xa62e55, x - 1.2 + j * 0.4, 0.79, z + 0.94, 0.26, 0.23, 0.33)
          }
        }
      })
    }),
  )
  church(s, 50, -15)
  for (let i = -51; i < 55; i += 21) {
    rod(0x695343, [i, 0, -12.1], [i, 8.4, -12.1], 0.13)
    for (let j = 0; j < 4; j++) {
      const height = (k) => 8.25 - 0.8 * Math.sin((k * Math.PI) / 4)
      if (i + 21 < 60)
        rod(dark, [i + j * 5.25, height(j), -12.1], [i + (j + 1) * 5.25, height(j + 1), -12.1], 0.024)
    }
    rod(zinc, [i, 6.3, -12.1], [i, 6.84, -10.65], 0.055)
    box(white, i, 6.85, -10.5, 0.37, 0.14, 0.89)
    const x = i + 6
    box(0x887568, x, 0.3, -12.66, 1.29, 0.53, 1.29)
    rod(0x635244, [x, 0, -12.66], [x, 3.8, -12.66], 0.106)
    for (let j = 0; j < 5; j++)
      part(
        'leaf',
        j % 2 ? 0x759347 : 0x527e43,
        x + Math.sin(j * 2) * 0.71,
        3.33 + j * 0.28,
        -12.66 + Math.cos(j * 2) * 0.44,
        1,
        1.18,
        0.92,
      )
  }
  box(0x275845, 40, 1.26, -13, 1.45, 2.52, 1.5)
  panes(40, 1.2, -12.25, 1, 1.6, 3, white)
  sign('TELEFÓN', 40, 2.26, -12.19, 1.3, 0.38, 0xf6f7e9, '#28543c')
  box(white, 40, 2.56, -13, 1.6, 0.15, 1.65)
}

function runway(s) {
  const { place, box, slab, stripe, cylinder, sign } = s
  slab(0x535961, 0, 0, 440, 32)
  for (const x of [-72, 72]) {
    slab(0x62676c, x, -27.5, 18, 23)
    stripe(x, -27, 0.33, 24, brass)
    stripe(x, -27, 11, 0.4, brass)
    stripe(x, -29, 11, 0.4, brass)
    for (const dx of [-5, -3, -1, 1, 3, 5]) stripe(x + dx, -28, 1, 0.32, brass)
    for (const dir of [-1, 1]) {
      box(0xe6a525, x + dir * 11.4, 0.51, -22, 2.9, 0.85, 0.25)
      sign('A  08–26', x + dir * 11.4, 0.51, -21.86, 2.77, 0.68, 0x942e2a)
    }
  }
  for (const s of [-1, 1]) {
    stripe(0, s * 15.32, 438, 0.31)
    for (let i = -216; i <= 216; i += 12) {
      if (Math.abs(Math.abs(i) - 72) < 10 && s < 0) continue
      cylinder(dark, i, 0.15, s * 16.8, 0.14, 0.3)
      cylinder(white, i, 0.36, s * 16.8, 0.15, 0.13)
    }
    for (let i = -202; i <= 202; i += 5) {
      const offset = 2 + s * Math.sin(i) * 0.07
      stripe(i, s * offset, 4.92, 0.17, 0x4c5056, 0.06)
    }
    for (let k = 0; k < 8; k++) stripe(210 * s, (k - 3.5) * 3.46, 14, 1.58)
    for (let i = 0; i < 8; i++) stripe(219.5 * s, i * 4.2 - 14.7, 0.28, 0.43, i % 2 ? red : 0x50c85f)
    for (const z of [-8, 8]) {
      stripe(141 * s, z, 17, 3.8)
      for (let i = 0; i < 3; i++) stripe(166 * s, z + (i - 1) * 1.25, 8, 0.65)
    }
    place(192 * s, 0, s * half, () =>
      sign(s < 0 ? '08' : '26', 0, 0.072, 0, 15, 12, 0x535961, '#fdfcf2', -half),
    )
  }
  for (let i = -176; i <= 176; i += 16) stripe(i, 0, 8.5, 0.4)
  for (const end of [-1, 1])
    for (let i = 0; i < 36; i++) {
      const length = 3 + Math.abs(Math.sin(i * 42)) * 21
      const x = (74 + i * 2.7) * end
      const z = (1.87 + Math.cos(i) * 0.79) * (i % 2 ? -1 : 1)
      stripe(x, z, length, 0.09, 0x414951, 0.063)
    }
}

function flood({ rod, box }, x, z, h, stadium = false) {
  rod(zinc, [x, 0, z], [x, h, z], 0.17)
  const width = stadium ? 3.9 : 2
  box(dark, x, h, z, width, stadium ? 1.86 : 0.82, 0.38)
  for (const s of [-1, 1]) {
    const count = stadium ? 6 : 3
    for (let i = 0; i < count; i++) {
      const dx = x + (i - (count - 1) / 2) * 0.62
      box(white, dx, h + (stadium ? 0.46 : 0), z + s * 0.217, 0.51, 0.57, 0.11)
      if (stadium) box(white, dx, h - 0.43, z + s * 0.217, 0.51, 0.57, 0.11)
    }
  }
}

function terminal(s) {
  const { block, box, slab, panes, roof, rod, cylinder, sign } = s
  slab(0xb4b7b3, -7, -91, 130, 25)
  block(-9, -90.5, 74, 23)
  box(0xe6e2d9, -9, 3.8, -90.5, 74, 7.6, 23)
  box(white, -9, 7.45, -90.5, 74.9, 0.86, 23.5)
  box(zinc, -9, 7.89, -90.5, 74.85, 0.21, 23.4)
  for (let i = -43; i < 24; i += 4) box(0xe2dfd3, i, 8.05, -90.5, 1.3, 0.27, 20)
  for (let i = -42; i < 26; i += 8) {
    panes(i, 4.99, -78.95, 7.28, 1.74, 5, white)
    panes(i, 2, -78.95, 6.45, 2.38, 4, zinc)
    box(white, i - 3.95, 3.6, -78.62, 0.49, 7, 0.6)
    box(0x5c97b6, i, 3.45, -77.6, 8, 0.24, 3.6)
    rod(zinc, [i - 3.94, 0, -76.3], [i - 3.94, 3.55, -76.3], 0.09)
  }
  for (const x of [-35, -11, 13]) {
    box(0xf4efe7, x, 8.49, -90.5, 10, 1.3, 18)
    roof(x, 9.12, -90.5, 10.2, 0.9, 18, 0x939fa1)
  }
  box(white, -10, 7.12, -78.25, 36, 2.13, 0.37)
  sign('IRELAND WEST AIRPORT   KNOCK', -10, 7.14, -78.04, 34, 1.98, 0xf6f2de, '#225784')
  sign('Aerfort Iarthar Éireann', -9, 6.62, -102.1, 29, 1.71, 0xf6f2de, '#225784', 0, Math.PI)
  block(41, -84, 8, 8)
  box(white, 41, 7.7, -84, 6.1, 15.4, 6.1)
  for (const z of [-81, -87]) {
    box(0x7593a6, 41, 7.45, z, 1.75, 13.8, 0.21)
    for (let i = 0; i < 5; i++) box(white, 41, 1.4 + i * 2.7, z, 1.88, 0.55, 0.31)
  }
  cylinder(zinc, 41, 15.4, -84, 5.2, 0.54)
  cylinder(white, 41, 16.01, -84, 4.88, 0.77)
  cylinder(0x25445d, 41, 17.35, -84, 4.66, 2.18)
  for (let i = 0; i < 16; i++) {
    const a = (2 * Math.PI * i) / 16
    const px = 41 + Math.sin(a) * 4.7,
      pz = -84 + Math.cos(a) * 4.7
    rod(white, [px, 16.14, pz], [px, 18.55, pz], 0.088)
  }
  cylinder(white, 41, 18.68, -84, 5.1, 0.58)
  cylinder(zinc, 41, 19.07, -84, 4.15, 0.42)
  for (const x of [38.9, 41, 42.9]) {
    const h = x === 41 ? 24 : 21.7
    rod(white, [x, 19, -84], [x, h, -84], 0.077)
    cylinder(red, x, h, -84, 0.21, 0.33)
  }
  for (const x of [-72, 75]) {
    s.building(
      x > 0 ? 'airport-garage' : 'airport-hangar',
      x > 0 ? 'Fire station' : 'Hangar 01',
      x,
      -92,
      28,
      21,
      () => {
        box(zinc, x, 4.62, -92, 28, 9.24, 21)
        roof(x, 9.24, -92, 28, 2.3, 21)
        box(dark, x, 3.95, -81.4, 23.1, 7.9, 0.28)
        for (let n = 0; n < 8; n++) box(0xc8d3d9, x - 10.16 + n * 2.9, 3.82, -81, 2.82, 7.64, 0.12)
        panes(x, 5.3, -80.88, 22.94, 1.33, 16, zinc)
        sign(x > 0 ? 'RESCUE  •  FIRE' : 'HANGAR  01', x, 8.65, -81.46, 14, 1.01, x > 0 ? red : dark)
      },
    )
  }
}
function airport(s) {
  runway(s)
  terminal(s)
  const { place, slab, stripe, cylinder, rod, box } = s
  slab(0x9b9c9b, 0, -59, 188, 40)
  for (let i = -90; i < 91; i += 6) stripe(i, -59, 0.049, 40, 0x747a7d, 0.058)
  for (let i = -75; i < -39; i += 6) stripe(0, i, 188, 0.053, 0x747a7d, 0.058)
  stripe(0, -46, 144, 0.29, brass)
  stripe(0, -74, 182, 0.24, red)
  for (const x of [-56, -18, 20, 58]) {
    stripe(x, -57, 0.27, 22, brass)
    stripe(x, -68, 6.4, 0.28, brass)
    for (const z of [-52, -65]) {
      for (const dx of [-16, 16]) stripe(x + dx, z, 0.22, 10, white)
    }
  }
  for (const x of [-91, -51, -25, 27, 54, 91]) flood(s, x, -76, 14)
  slab(0x67696d, 0, -127, 170, 41)
  const fleet = [0xb32424, 0xcdcbc9, 0x1e415e, 0x212732, 0x9caab1, 0x30363c, 0x624536]
  for (let i = 0; i < 60; i++) {
    for (let j = 0; j < 4; j++) {
      const x = -79 + i * 2.65,
        z = -141 + j * 9.65
      stripe(x, z, 0.09, 5)
      if ((i * 3 + j) % 5 < 2 || Math.abs(x + 54) < 4) continue
      const color = fleet[(i * 3 + j * 4) % 7]
      box(color, x + 1.3, 0.57, z, 1.79, 1, 4.36)
      box(glass, x + 1.3, 1.21, z - 0.12, 1.55, 0.54, 2.52)
      box(color, x + 1.3, 1.51, z - 0.12, 1.62, 0.14, 2.39)
    }
  }
  for (const x of [-85, -44, 0, 44, 85]) flood(s, x, -126.5, 8)
  for (const x of [-111, 111]) {
    for (let z = -145; z <= -36; z += 3.5) rod(zinc, [x, 0, z], [x, 2.75, z], 0.05)
    for (let h = 0.37; h < 2.8; h += 0.49) rod(zinc, [x, h, -145], [x, h, -36], 0.021)
  }
  for (const x of [-151, 153]) {
    place(x, 29, 0, () => {
      cylinder(white, 0, 3.5, 0, 0.094, 7)
      for (let j = 0; j < 5; j++)
        rod(
          j % 2 ? white : 0xec5115,
          [j * 0.45, 6.6 - j * 0.13, 0],
          [(j + 1) * 0.45, 6.47 - j * 0.13, 0],
          0.45 - j * 0.063,
        )
    })
  }
}

function pitch(s) {
  const { place, box, slab, stripe, cylinder, rod, block } = s
  for (const side of [-1, 1]) {
    slab(0x498741, 0, side * 42.75, 147, 3.5)
    slab(0x498741, side * 70.75, 0, 5.5, 82)
  }
  for (let i = 0; i < 20; i++) slab(i % 2 ? 0x599744 : 0x529342, -64.6 + 6.8 * i, 0, 6.8, 82)
  for (const z of [-41, 41]) stripe(0, z, 136.2, 0.15)
  stripe(0, 0, 0.14, 10)
  for (const side of [-1, 1]) {
    for (const x of [68, 55, 48, 23, 3]) stripe(side * x, 0, 0.135, 82)
    for (const z of [-41, 41]) {
      cylinder(white, 68 * side, 0.74, z, 0.044, 1.48)
      box(0xeeb51a, 68 * side + 0.29, 1.39, z, 0.62, 0.34, 0.044)
    }
    for (const [w, d] of [
      [19, 13],
      [14, 4.5],
    ]) {
      for (const z of [-w / 2, w / 2]) stripe(side * (68 - d / 2), z, d, 0.14)
      stripe(side * (68 - d), 0, 0.14, w)
    }
    stripe(side * 57, 0, 0.3, 0.3)
    for (let i = 0; i < 22; i++) {
      const angle = (Math.PI * (i + 0.5)) / 22
      box(
        white,
        side * (48 - 13 * Math.sin(angle)),
        0.067,
        13 * Math.cos(angle),
        1.92,
        0.005,
        0.14,
        0,
        -side * angle,
      )
    }
    place(side * 68, 0, side > 0 ? -half : half, () => {
      for (const x of [-3.25, 3.25]) {
        block(x, 0, 0.21, 0.21)
        cylinder(white, x, 6.4, 0, 0.106, 12.8)
        cylinder(0x215b44, x, 0.72, 0, 0.19, 1.44)
        rod(zinc, [x, 2.52, 0], [x, 2.41, -1.47], 0.05)
        rod(zinc, [x, 2.41, -1.47], [x, 0.03, -2.16], 0.05)
        for (let i = 0; i < 12; i++) {
          const y = 0.1 + i * 0.196
          rod(white, [x, y, 0], [x, y, -2.18 + y * 0.29], 0.015)
        }
      }
      rod(white, [-3.25, 2.5, 0], [3.25, 2.5, 0], 0.115)
      for (let i = 0; i < 31; i++) {
        const x = -3.2 + i * 0.2133
        rod(white, [x, 2.41, -1.47], [x, 0.03, -2.16], 0.013)
      }
      for (let i = 0; i < 12; i++) {
        const y = 0.1 + i * 0.196
        rod(white, [-3.25, y, -2.18 + y * 0.29], [3.25, y, -2.18 + y * 0.29], 0.013)
      }
    })
  }
}
function gaa(s) {
  const { building, box, slab, sign, rod, panes } = s
  pitch(s)
  slab(0x958d77, 0, -48, 59, 9, 0.045)
  building('gaa-stand', 'Sarsfields stand', 0, -48.3, 52, 9.3, () => {
    box(0xb4b8af, 0, 2.96, -52.7, 52, 5.9, 0.45)
    for (const x of [-25.8, 25.8]) box(0xb4b8af, x, 2.91, -48.66, 0.35, 5.82, 8.52)
    box(0x324a40, 0, 3, -52.25, 4, 6, 0.45)
    sign('FR. O’HARA PARK', 0, 4.02, -51.97, 3.9, 0.67, 0x114932)
    for (let i = 0; i < 8; i++) {
      const y = 0.43 + i * 0.39,
        z = -44.84 - i * 0.89
      for (const side of [-1, 1]) {
        box(0xc3b9a2, side * 13.4, y / 2, z, 23.7, y, 0.9)
        box(0xe5e2c9, side * 13.4, y - 0.06, z + 0.45, 23.72, 0.1, 0.047)
        for (let j = 0; j < 39; j++) {
          const x = side * (2.43 + j * 0.58)
          if (j === 17 || j === 18) continue
          const hue = j % 4 === 0 ? 0xd46429 : 0xe37b30
          box(hue, x, y + 0.1, z, 0.51, 0.11, 0.5)
          box(hue, x, y + 0.35, z - 0.23, 0.51, 0.45, 0.095, -0.14)
        }
      }
    }
    for (const x of [-24.9, -12.7, -1.5, 1.5, 12.7, 24.9]) {
      box(0x225348, x, 3.1, -43.86, 0.19, 6.2, 0.23)
      rod(zinc, [x, 5, -43.86], [x, 6.12, -46.5])
      rod(white, [x, 6.14, -43.38], [x, 5.65, -53.09], 0.13)
    }
    box(0x3e6153, 0, 6.39, -48.18, 53, 0.28, 10.48, 0.058)
    for (let i = 0; i < 106; i++) box(0x69867c, -26 + i * 0.5, 6.55, -48.18, 0.077, 0.089, 10.42, 0.058)
    box(0x1e5838, 0, 6.36, -42.98, 53, 1.27, 0.28)
    sign('C H A R L E S T O W N     S A R S F I E L D S', 0, 6.39, -42.81, 31, 1.18, 0x1e5838)
  })
  for (const x of [-62, -33, 33, 62]) for (const z of [-45, 45]) flood(s, x, z, 15.2, true)
  for (const z of [43.25, -43.25])
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++)
        box(i % 2 ? 0x33704c : 0xf5ecd1, side * (30 + i * 7), 0.64, z, 6.91, 1, 0.13)
    }
  building('gaa-clubhouse', 'Sarsfields clubhouse', 48, -54, 24, 10, () => {
    box(0xefead7, 48, 1.9, -54, 24, 3.8, 10)
    s.roof(48, 3.8, -54, 24, 2.2, 10)
    for (let i = 0; i < 4; i++) panes(39 + 6 * i, 2.1, -48.9, 4.1, 1.51, 3)
  })
}

function croke(s) {
  const { place, building, box, rod, sign, panes } = s
  pitch(s)
  function terrace(length, hill, title) {
    const bays = Math.round(length / 12.5)
    const span = length / bays
    const depth = hill ? 23 : 33
    building('croke-' + title.toLowerCase().replace(' ', '-'), title, 0, -depth / 2, length, depth, () => {
      box(0x687075, 0, hill ? 5 : 12, -depth, length, hill ? 10 : 24, 1)
      const tiers = hill
        ? [[0, 0, 24, 0x89908d]]
        : [
            [0, 0, 19, 0x37678b],
            [9, -14, 5, 0x2d846c],
            [14, -17, 16, 0x386b92],
          ]
      for (const [rise, offset, rows, color] of tiers) {
        for (let j = 0; j < rows; j++) {
          const y = rise + 0.54 + j * (rise === 14 ? 0.59 : 0.45)
          const z = offset - 0.86 * j - 0.5
          box(0xb9b5a9, 0, y / 2, z, length, y, 0.87)
          for (let i = 0; i < bays; i++) {
            const x = -length / 2 + (i + 0.5) * span
            if (i % 3 === 1 && j > rows - 6 && j < rows - 1 && !hill) {
              box(dark, x, y + 0.06, z, 3, 0.14, 0.87)
              continue
            }
            box(j % 4 === 0 && !hill ? 0x3f7ba0 : color, x, y + 0.18, z, span - 1.6, 0.38, 0.48)
            if (!hill) box(0x8db5cb, x, y + 0.39, z - 0.19, span - 1.6, 0.042, 0.08)
          }
        }
      }
      for (let i = 0; i <= bays; i++) {
        const x = -length / 2 + i * span
        if (hill) {
          for (let j = 0; j < 5; j++) {
            const y = 1.38 + 2.25 * j,
              z = -5 * j * 0.86 - 0.5
            rod(0xe4c657, [x - 4, y, z], [x + 4, y, z], 0.085)
            for (const d of [-3.6, 3.6]) rod(0xe4c657, [x + d, y - 0.85, z], [x + d, y, z], 0.08)
          }
        } else {
          box(0x7f8687, x, 13, -33, 0.68, 26, 2)
          rod(white, [x, 26, -32], [x, 27.5, 1.3], 0.3)
          rod(white, [x, 31, -29], [x, 27.5, 1.3], 0.21)
          for (let k = 0; k < 8; k++) {
            const top = k % 2
            rod(zinc, [x, 26 + top * 4, k * 3.2 - 29], [x, 30 - top * 4, k * 3.2 - 25.8], 0.12)
          }
          rod(0xd2dbe3, [x, 17.4, -33], [x, 29, -24], 0.37)
          if (i < bays) {
            box(0xb9c2c8, x + span / 2, 28.2, -16, span - 0.13, 0.33, 34, -0.065)
            box(white, x + span / 2, 27.62, 1, span - 0.11, 0.8, 0.55)
            box(0xecf3d9, x + span / 2, 26.83, -0.25, span * 0.7, 0.58, 0.67)
          }
        }
      }
      if (!hill) {
        panes(0, 12.58, -16, length - 0.2, 1.52, Math.round(length / 2.5), 0x6d8794)
        box(0x243849, 0, 11.56, -15.71, length, 0.73, 0.32)
        box(0x849eaa, 0, 8.52, -13.68, length, 0.83, 0.21)
        sign(title, 0, 11.54, -15.5, 25, 0.75, 0x243849)
      } else {
        box(0x244061, 0, 11, -22, length, 1.21, 0.38)
        sign(title, 0, 11, -21.76, 16, 1.19, 0x244061)
        box(0x162632, 0, 15, -20, 19, 7.3, 0.46)
        sign('CROKE PARK', 0, 16.9, -19.7, 17, 2.1, 0x162632)
        sign('MAYO     0–00       0–00     DUBLIN', 0, 14.4, -19.7, 18, 2.1, 0x162632, '#fced85')
      }
      for (let i = 0; i < 2 * bays; i++) {
        const x = -length / 2 + (i + 0.5) * span * 0.5
        box([0x278458, 0xf2eece, 0x278458, 0xba353b][i % 4], x, 0.67, 0.28, span * 0.5 - 0.17, 1.21, 0.14)
      }
    })
  }
  place(0, -46, 0, () => terrace(150, false, 'CUSACK STAND'))
  place(0, 46, Math.PI, () => terrace(150, false, 'HOGAN STAND'))
  place(-77, 4, half, () => terrace(82, true, 'HILL 16'))
  place(77, 0, -half, () => terrace(90, false, 'CANAL END'))
  for (const side of [-1, 1]) {
    place(75, 45 * side, -half * (1 + 0.5 * side), () => {
      for (let j = 0; j < 35; j++) {
        const d = 0.87 * j + 1
        const rise = j * 0.676 + 0.59
        box(0x9ca5a6, 0, rise / 2, -d, d * 2 + 2, rise, 0.96)
        box(j > 15 && j < 20 ? 0x284858 : 0x36688a, 0, rise + 0.12, -d, d * 2, 0.4, 0.58)
      }
      for (let i = 0; i < 5; i++) {
        const d = 4 + i * 7
        box(0xb9c2c8, 0, 26.8 + d * 0.065, -d, 2 * d + 10, 0.41, 7.3, -0.065)
      }
      rod(white, [0, 26.28, 1], [0, 29, -35], 0.3)
      rod(white, [0, 27, 1], [0, 32, -35], 0.26)
    })
  }
}

function knock(s) {
  const { block, place, box, part, rod, cylinder, slab, panes, sign } = s
  const ivory = 0xefe9d4,
    warm = 0xd1bb93,
    ash = 0x8e9ba2
  slab(0x7eaa50, 0, -38.7, 117, 53)
  slab(0xdacdb7, -8, -18, 63, 9, 0.06)
  slab(0xdacdb7, -12, -29, 18, 17, 0.06)
  slab(0xdacdb7, 27, -26, 19, 25, 0.06)
  block(-12, -44, 45, 38)
  place(-12, -44, 0, () => {
    cylinder(ivory, 0, 3.54, 0, 18, 7.08)
    cylinder(ash, 0, 7.12, 0, 18.3, 0.44)
    part('point', 0x9ca9ae, 0, 14.2, 0, 20, 14.6, 20)
    cylinder(white, 0, 18.2, 0, 4, 0.9)
    cylinder(0x5d8195, 0, 19.65, 0, 3.64, 2.1)
    cylinder(white, 0, 20.78, 0, 4, 0.59)
    part('point', 0x738794, 0, 22.58, 0, 4.4, 3.53, 4.4)
    rod(dark, [0, 23, 0], [0, 30, 0], 0.22)
    rod(dark, [-1.97, 27.7, 0], [1.97, 27.7, 0], 0.2)
    for (let i = 0; i < 16; i++) {
      place(0, 0, (i * Math.PI) / 8, () => {
        box(warm, 0, 3.24, 17.92, 7.07, 6.48, 0.67)
        panes(0, 3.45, 18.34, 6.3, 4.46, 6, white)
        box(ivory, 3.42, 3.48, 18.06, 0.64, 6.99, 1.31)
        rod(ivory, [0, 7.13, 18.4], [0, 18.76, 3.7], 0.19)
        box(ivory, 0, 6.75, 18.21, 7.6, 0.64, 1.16)
      })
    }
    for (const a of [-half, 0, half]) {
      place(0, 0, a, () => {
        box(ivory, 0, 2.54, 18.79, 11, 5.08, 7.1)
        panes(0, 2.43, 22.39, 9.3, 3.48, 8, zinc)
        box(white, 0, 5.13, 19.84, 12.4, 0.51, 8)
        box(ash, 0, 5.45, 19.84, 12.47, 0.15, 8.05)
      })
    }
  })
  church(s, 32, -27)
  for (const x of [22, 24, 26, 38, 40, 42]) {
    rod(zinc, [x, 0.04, -20], [x, 6.21, -20], 0.05)
    box(0xfaf8f3, x + 0.52, 5.12, -20, 0.99, 1.74, 0.048)
    box(0x5893b9, x + 0.52, 5.14, -19.94, 0.76, 1.42, 0.046)
  }
  for (const x of [-54, -49, -44, -39, 47, 52]) {
    for (const z of [-18, -29, -40, -51]) {
      cylinder(0x634b36, x, 1.7, z, 0.22, 3.4)
      part('point', 0x325943, x, 4.47, z, 1.38, 6.8, 1.38)
      part('point', 0x4b7757, x, 6.11, z, 1.04, 5.7, 1.04)
    }
  }
  box(0x9b8c76, 2, 1.07, -14.5, 10, 2.14, 0.6)
  box(white, 2, 2.21, -14.5, 10.22, 0.16, 0.76)
  sign('KNOCK SHRINE', 2, 1.57, -14.17, 9.77, 0.92, 0x346085)
  sign('Cnoc Mhuire', 2, 0.76, -14.17, 9.77, 0.71, 0x346085)
}

function dublin(s) {
  const { place, block, box, rod, part, cylinder, slab, panes, roof } = s
  const stone = 0xd4c9b3,
    cap = 0xf5ebd4,
    bronze = 0x5c887e,
    grey = 0x97928a
  slab(0xbdb7aa, 0, -18, 200, 12)
  box(grey, 0, 0.134, -12, 200, 0.27, 0.25)
  slab(0x7d9954, 0, -39, 140, 41)
  slab(0xb8b09f, 0, -28, 43, 9, 0.065)
  block(0, -39, 118, 35)
  box(stone, 0, 7.88, -40, 118, 15.76, 31)
  box(grey, 0, 15.95, -40, 119, 0.44, 31.9)
  for (const z of [-33, -47]) roof(0, 16.3, z, 109, 2, 14)
  for (const y of [1.71, 7.12, 14.6, 15.7]) box(cap, 0, y, -24.39, 118.3, 0.29, 0.71)
  for (let i = 1; i < 12; i++) box(0xb6ab9a, 0, i * 0.53, -24.46, 118, 0.084, 0.11)
  for (let j = 0; j < 21; j++) {
    const x = (j - 10) * 5.5
    panes(x, 4.35, -24.35, 2.13, 3.54, 3, cap)
    panes(x, 10.51, -24.35, 2.2, 4.57, 3, cap)
    box(cap, x, 13.07, -24.15, 3.07, 0.34, 0.81)
  }
  function portico(x, w, z, n) {
    place(x, z, 0, () => {
      box(stone, 0, 8.48, -3.6, w, 16.96, 7.24)
      box(cap, 0, 16.82, 0.14, w + 1, 0.49, 1.35)
      box(grey, 0, 15.4, 0.13, w + 0.8, 0.21, 1)
      for (let j = 0; j < 6; j++) box(stone, 0, j * 0.22 + 0.15, 1.05 - j * 0.25, w + 2, 0.28, 4)
      for (let j = 0; j < n; j++) {
        const dx = ((j - (n - 1) / 2) * (w - 2.2)) / (n - 1)
        if (j < n - 1) {
          const wx = dx + (w - 2.2) / (2 * (n - 1))
          panes(wx, 4.04, 0.08, 2.3, 4.27, 3, cap)
          panes(wx, 10.72, 0.08, 2.18, 4.52, 3, cap)
        }
        cylinder(cap, dx, 8.1, 1.12, 0.63, 13.5)
        for (const y of [1.57, 2.08, 14.27, 14.83]) cylinder(cap, dx, y, 1.12, 0.87, 0.39)
        box(cap, dx, 15.11, 1.12, 1.86, 0.42, 1.86)
      }
      box(cap, 0, 15.58, 1.04, w + 0.4, 0.64, 2.13)
      for (let j = 0; j < 14; j++) box(stone, 0, 17 + j * 0.253, 0.1, w * (1 - j / 14), 0.27, 1.12)
      for (const side of [-1, 1]) {
        rod(cap, [(side * w) / 2, 17, 0.67], [0, 20.56, 0.67], 0.27)
      }
    })
  }
  portico(0, 31, -21, 8)
  for (const side of [-1, 1]) portico(side * 50, 18, -22.2, 4)
  place(0, -37, 0, () => {
    cylinder(stone, 0, 19.77, 0, 10.07, 8.75)
    for (let i = 0; i < 16; i++) {
      place(0, 0, (i * Math.PI) / 8, () => {
        cylinder(cap, 0, 21, 10, 0.39, 6.36)
        box(slate, 1.8, 20.59, 9.96, 1.79, 4.29, 0.17)
      })
    }
    cylinder(cap, 0, 24.45, 0, 10.76, 0.66)
    part('dome', bronze, 0, 24.63, 0, 10.13, 10.4, 10.13)
    for (let j = 0; j < 12; j++) {
      place(0, 0, (j * Math.PI) / 6, () => {
        const arc = (k) => [0, 24.72 + 10.43 * Math.sin((k * half) / 8), 10.18 * Math.cos((k * half) / 8)]
        for (let i = 0; i < 8; i++) rod(0x749e90, arc(i), arc(i + 1), 0.093)
      })
    }
    cylinder(cap, 0, 35, 0, 2.69, 0.55)
    cylinder(0x3f6963, 0, 36.09, 0, 1.88, 2.1)
    part('dome', bronze, 0, 37.14, 0, 2.26, 1.92, 2.26)
    cylinder(0x564f42, 0, 39.66, 0, 0.49, 2.5)
    part('leaf', 0x604e40, 0, 41, 0, 0.51, 0.5, 0.5)
    rod(0x645744, [0, 40, 0], [-1.3, 41.49, 0], 0.14)
  })
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      place((67 + i * 9.3) * side, 0, 0, () => {
        const h = 14.9 + (i % 2) * 1.6
        const number = i + 1 + (side > 0 ? 4 : 0)
        s.building('quay-' + number, 'Quay house ' + number, 0, -28, 9.3, 19, () => {
          box([0x864432, 0xa45b45, 0x985e53, 0x7f4e3a][i], 0, h / 2, -28, 9.23, h, 19)
          box(cap, 0, h, -28, 9.41, 0.4, 19.2)
          box(dark, 0, h + 0.25, -28, 9.1, 0.24, 18.75)
          for (let floor = 0; floor < 4; floor++)
            for (const px of [-3, 0, 3]) {
              if (floor === 0 && px === 0)
                box([dark, red, 0x185143, 0x345079][i], 0, 1.63, -18.48, 1.95, 3.26, 0.22)
              else panes(px, 2.14 + (floor * h) / 4.15, -18.46, 1.42, 2.33, 2)
            }
          box(0x7e4034, 2, h + 1.5, -25, 2.15, 2.6, 0.89)
        })
      })
    }
  }
  for (let i = -92; i < 100; i += 12) {
    cylinder(0x253734, i, 2.71, -13, 0.09, 5.42)
    cylinder(0x253734, i, 0.73, -13, 0.24, 1.46)
    cylinder(white, i, 5.73, -13, 0.36, 0.78)
    part('point', 0x253734, i, 6.31, -13, 0.57, 0.45, 0.57)
  }
}
