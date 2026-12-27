import * as T from './lib/three.module.min.js'

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const half = Math.PI / 2
const gold = 0xffae0a,
  orange = 0xd27508,
  steel = 0x65727b,
  silver = 0xc3cdd0
const rubber = 0x171a20,
  ink = 0x101419,
  soot = 0x30373f,
  grey = 0x48515b
const glass = 0x295469,
  lamp = 0xfff1bc,
  red = 0xe4392a,
  milk = 0xf3efe7
const cube = new T.BoxGeometry()
const pipe = new T.CylinderGeometry(1, 1, 1, 16)
const ball = new T.SphereGeometry(1, 16, 10)
const rim = new T.TorusGeometry(0.78, 0.22, 8, 24)
const steeringRim = new T.TorusGeometry(0.87, 0.111, 10, 36)
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.64, metalness: 0.16 })
const bright = new T.MeshBasicMaterial({ vertexColors: true })
const yAxis = V(0, 1, 0)

function group(parent, name, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.name = name
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}

// Bake all fixed fittings on each moving assembly into one indexed mesh.
class Parts {
  pos = []
  normal = []
  rgb = []
  index = []
  shape(geometry, color, at, size, rotation) {
    const tint = new T.Color(color)
    const p = geometry.attributes.position,
      n = geometry.attributes.normal
    const base = this.pos.length / 3,
      v = V()
    const q = rotation?.isQuaternion
      ? rotation
      : new T.Quaternion().setFromEuler(new T.Euler(...(rotation || [])))
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).multiply(size).applyQuaternion(q).add(at)
      this.pos.push(v.x, v.y, v.z)
      v.fromBufferAttribute(n, i).divide(size).applyQuaternion(q).normalize()
      this.normal.push(v.x, v.y, v.z)
      this.rgb.push(tint.r, tint.g, tint.b)
    }
    const ids = geometry.index?.array
    for (let i = 0; i < (ids?.length || p.count); i++) this.index.push(base + (ids ? ids[i] : i))
    return this
  }
  box(c, x, y, z, w, h, d, ...rot) {
    return this.shape(cube, c, V(x, y, z), V(w, h, d), rot)
  }
  oval(c, x, y, z, w, h, d) {
    return this.shape(ball, c, V(x, y, z), V(w, h, d))
  }
  cylinder(c, x, y, z, r, h, axis = 'y') {
    return this.shape(
      pipe,
      c,
      V(x, y, z),
      V(r, h, r),
      axis === 'x' ? [0, 0, half] : axis === 'z' ? [half, 0, 0] : [],
    )
  }
  rod(c, r, a, b) {
    const d = b.clone().sub(a)
    const length = d.length()
    return this.shape(
      pipe,
      c,
      a.clone().lerp(b, 0.5),
      V(r, length, r),
      new T.Quaternion().setFromUnitVectors(yAxis, d.normalize()),
    )
  }
  panel(c, x, width, points) {
    const shape = new T.Shape(points.map(([z, y]) => new T.Vector2(-z, y)))
    const g = new T.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false })
    this.shape(g, c, V(x - width / 2, 0, 0), V(1, 1, 1), [0, half, 0])
    g.dispose()
    return this
  }
  build(parent, name, lit = false) {
    const g = new T.BufferGeometry()
    for (const [attr, data] of [
      ['position', this.pos],
      ['normal', this.normal],
      ['color', this.rgb],
    ])
      g.setAttribute(attr, new T.Float32BufferAttribute(data, 3))
    g.setIndex(this.index)
    const mesh = new T.Mesh(g, lit ? bright : paint)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = !lit
    parent.add(mesh)
    return mesh
  }
}

function crawler(p) {
  p.box(soot, 0, 0.37, 0, 1.14, 0.28, 1.46)
  p.cylinder(ink, 0, 0.55, 0, 0.62, 0.18)
  p.cylinder(grey, 0, 0.66, 0, 0.67, 0.085)
  for (const s of [-1, 1]) {
    const x = s * 0.65
    p.box(rubber, x, 0.275, 0, 0.32, 0.49, 1.7)
    p.box(soot, x, 0.28, 0, 0.33, 0.32, 1.66)
    for (const z of [-0.84, 0.84]) {
      p.cylinder(rubber, x, 0.27, z, 0.238, 0.32, 'x')
      p.cylinder(steel, x, 0.27, z, 0.172, 0.34, 'x')
      p.cylinder(soot, x, 0.27, z, 0.137, 0.35, 'x')
      p.cylinder(grey, x, 0.27, z, 0.09, 0.36, 'x')
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        p.box(silver, x + s * 0.18, 0.27 + 0.113 * Math.cos(a), z + 0.113 * Math.sin(a), 0.018, 0.023, 0.023)
      }
      for (let i = 0; i <= 6; i++) {
        const a = (i * Math.PI) / 6
        p.box(
          rubber,
          x,
          0.27 + 0.248 * Math.cos(a),
          z + Math.sign(z) * 0.248 * Math.sin(a),
          0.355,
          0.044,
          0.105,
          Math.sign(z) * a,
        )
      }
    }
    for (let i = -6; i <= 6; i++)
      for (const y of [0.023, 0.518]) p.box(0x25282b, x, y, 0.12 * i, 0.35, 0.046, 0.09)
    for (let i = -2; i <= 2; i++) {
      p.cylinder(ink, x, 0.21, i * 0.275, 0.133, 0.35, 'x')
      p.cylinder(grey, x, 0.21, i * 0.275, 0.104, 0.36, 'x')
      p.cylinder(steel, x, 0.21, i * 0.275, 0.051, 0.365, 'x')
    }
    p.rod(grey, 0.065, V(s * 0.4, 0.26, -0.53), V(s * 0.4, 0.28, -1.23))
  }
  p.panel(grey, 0, 1.77, [
    [-1.28, 0.08],
    [-1.2, 0.26],
    [-1.24, 0.48],
    [-1.32, 0.48],
    [-1.28, 0.28],
    [-1.36, 0.08],
  ])
  p.box(steel, 0, 0.08, -1.36, 1.79, 0.072, 0.036)
}

function digger(root, tier) {
  const p = new Parts()
  const track = new Parts()
  crawler(track)
  track.build(root, 'Chassis')
  const turret = group(root, 'Turntable')
  p.panel(gold, 0, 1.6, [
    [-0.82, 0.7],
    [1.08, 0.7],
    [1.22, 0.81],
    [1.22, 1.05],
    [1.05, 1.29],
    [0.51, 1.32],
    [0.31, 0.91],
    [-0.82, 0.91],
  ])
  p.box(soot, 0, 0.74, 0.18, 1.64, 0.112, 1.92)
  p.box(ink, 0, 0.96, 1.222, 1.59, 0.18, 0.015)
  for (const side of [-1, 1]) {
    p.box(red, side * 0.67, 0.96, 1.242, 0.18, 0.09, 0.03)
    for (let i = 0; i < 5; i++) p.box(soot, side * 0.803, 1.11, 0.61 + i * 0.078, 0.02, 0.16, 0.039, -0.2)
  }
  p.box(gold, 0.523, 1.04, 0.38, 0.55, 0.44, 0.77)
  p.box(soot, 0.515, 1.275, 0.39, 0.56, 0.05, 0.79)
  p.cylinder(ink, 0.595, 1.46, 0.69, 0.059, 0.42)
  p.cylinder(steel, 0.595, 1.68, 0.69, 0.065, 0.044)
  p.box(grey, -0.31, 0.98, 0.065, 1.07, 0.19, 1.34)
  p.build(turret, 'Engine cover')
  root.scale.setScalar([1, 1.28, 1.68][tier])
  const badge = ['LU GANN', 'DIGBY', 'BO MOR'][tier]
  const cab = cockpit(turret, badge)
  const arm = linkage(turret, badge)
  const eye = V(-0.31, 1.94, 0.1)
  return {
    eye,
    update: (state = {}) => {
      turret.rotation.y = state.swing || 0
      eye.set(-0.31, 1.94, 0.1).applyAxisAngle(yAxis, turret.rotation.y)
      cab(!!state.inside)
      arm(state)
    },
  }
}
export function makeVehicle(kind, tier = 0) {
  const root = group(null, kind)
  if (kind === 'digger') return { root, ...digger(root, tier) }
  if (kind === 'ice') return { root, ...van(root) }
  if (kind === 'pickup') return { root, ...pickup(root, tier) }
  if (kind === 'trailer') return { root, ...trailer(root) }
  if (kind === 'tractor') return { root, ...tractor(root) }
  if (kind === 'bus') return { root, ...bus(root) }
  if (kind === 'plane') return { root, ...plane(root) }
  if (kind === 'jet') return { root, ...jet(root) }
  throw new Error('Unknown vehicle ' + kind)
}

const letters = {
  B: [6, 5, 6, 5, 6],
  L: [4, 4, 4, 4, 7],
  U: [5, 5, 5, 5, 7],
  G: [7, 4, 5, 5, 7],
  A: [7, 5, 7, 5, 5],
  N: [9, 13, 11, 9, 9],
  R: [7, 5, 7, 6, 5],
  Y: [5, 5, 2, 2, 2],
  S: [7, 4, 7, 1, 7],
  T: [7, 2, 2, 2, 2],
  E: [7, 4, 6, 4, 7],
  D: [6, 5, 5, 5, 6],
  I: [7, 2, 2, 2, 7],
  F: [7, 4, 6, 4, 4],
  P: [7, 5, 7, 4, 4],
  M: [17, 27, 21, 17, 17],
  H: [5, 5, 7, 5, 5],
  O: [7, 5, 5, 5, 7],
  0: [7, 5, 5, 5, 7],
  1: [2, 6, 2, 2, 7],
  2: [7, 1, 7, 4, 7],
  3: [7, 1, 7, 1, 7],
  4: [5, 5, 7, 1, 1],
  5: [7, 4, 7, 1, 7],
  6: [7, 4, 7, 5, 7],
  7: [7, 1, 1, 2, 2],
  8: [7, 5, 7, 5, 7],
  9: [7, 5, 7, 1, 7],
  '.': [0, 0, 0, 0, 2],
}
function label(p, word, c, x, y, z, size) {
  for (const char of word) {
    const w = char === 'M' ? 5 : char === 'N' ? 4 : 3
    letters[char]?.forEach((bits, j) => {
      for (let i = 0; i < w; i++)
        if (bits & (1 << (w - i - 1)))
          p.box(c, x + i * size, y - j * size, z, size * 1.03, size * 1.03, size * 0.22)
    })
    x += (char === ' ' ? 2 : w + 1) * size
  }
}
function cockpit(root, badge) {
  const x = -0.31
  const p = new Parts(),
    d = new Parts(),
    lcd = new Parts(),
    windows = new Parts()
  p.box(soot, x, 2.24, 0.043, 1.15, 0.095, 1.44)
  p.box(gold, x, 2.304, 0.05, 1.11, 0.048, 1.39)
  p.box(ink, x, 2.15, -0.61, 1.143, 0.107, 0.116)
  p.box(grey, x, 2.114, -0.552, 1.01, 0.021, 0.018)
  p.box(ink, x, 1.17, -0.573, 1.042, 0.223, 0.118)
  p.box(soot, x, 1.279, -0.57, 1.056, 0.045, 0.147)
  p.box(rubber, x, 1.49, 0.632, 1.1, 0.85, 0.085)
  p.box(grey, x, 1.66, 0.431, 0.484, 0.7, 0.175, 0.1)
  p.box(rubber, x, 1.457, 0.113, 0.465, 0.126, 0.52)
  p.box(soot, x, 1.977, 0.437, 0.384, 0.24, 0.14)
  p.box(gold, x, 1.593, 0.684, 1.08, 0.51, 0.027)
  label(p, badge, ink, -0.704, 1.67, 0.703, 0.027)
  windows.box(glass, x, 1.731, -0.62, 1.015, 0.865, 0.012)
  windows.box(glass, x, 2.009, 0.61, 0.981, 0.316, 0.012)
  for (const s of [-1, 1]) {
    const a = x + s * 0.515
    p.box(soot, a, 1.685, -0.587, 0.084, 1.06, 0.105, -0.061)
    p.box(ink, a - s * 0.035, 1.685, -0.545, 0.025, 1.05, 0.049, -0.061)
    p.box(steel, a - s * 0.009, 1.685, -0.525, 0.009, 1.04, 0.022, -0.061)
    p.box(soot, a, 1.655, 0.638, 0.105, 1.09, 0.085)
    p.box(soot, a, 1.193, 0.044, 0.058, 0.263, 1.198)
    p.box(ink, a, 1.355, 0.02, 0.082, 0.069, 1.2)
    p.box(grey, a, 1.67, 0.32, 0.045, 1.075, 0.046)
    windows.box(glass, a, 1.76, 0.01, 0.012, 0.834, 1.219)
    p.cylinder(steel, a + s * 0.025, 1.75, -0.38, 0.018, 0.61)
    for (const y of [2.05, 1.45]) p.box(steel, a + s * 0.025, y, -0.485, 0.033, 0.03, 0.21)
    p.box(ink, a - s * 0.114, 2.317, -0.656, 0.158, 0.099, 0.085)
    p.box(lamp, a - s * 0.114, 2.317, -0.699, 0.137, 0.075, 0.011)
    p.box(soot, a - s * 0.11, 1.388, 0.05, 0.19, 0.201, 0.61)
    p.box(ink, a - s * 0.11, 1.505, 0.094, 0.188, 0.055, 0.52)
    for (const y of [1.315, 1.62, 2.035])
      p.cylinder(silver, a, y, -0.493 - (y - 1.6) * 0.06, 0.009, 0.009, 'z')
    const stick = x + s * 0.311
    d.box(soot, stick, 1.345, -0.172, 0.145, 0.182, 0.266)
    for (let i = 0; i < 5; i++) d.cylinder(ink, stick, 1.435 + 0.021 * i, -0.202, 0.074 - 0.009 * i, 0.014)
    d.rod(steel, 0.017, V(stick, 1.46, -0.202), V(stick, 1.667, -0.236))
    d.oval(soot, stick, 1.622, -0.232, 0.044, 0.089, 0.047)
    d.oval(ink, stick, 1.681, -0.232, 0.057, 0.05, 0.052)
    d.cylinder(grey, stick, 1.691, -0.19, 0.034, 0.01, 'z')
    d.cylinder(s > 0 ? red : gold, stick, 1.691, -0.181, 0.019, 0.008, 'z')
    d.box(silver, stick, 1.656, -0.185, 0.04, 0.008, 0.01)
    d.box(ink, a - s * 0.071, 2.066, -0.504, 0.139, 0.054, 0.035)
    for (let j = 0; j < 5; j++) d.box(grey, a - s * (0.027 + j * 0.021), 2.066, -0.48, 0.01, 0.041, 0.013)
  }
  p.cylinder(ink, 0.117, 2.337, 0.325, 0.075, 0.08)
  p.cylinder(0xff6a00, 0.117, 2.417, 0.325, 0.068, 0.106)
  p.oval(gold, 0.117, 2.465, 0.325, 0.067, 0.027, 0.067)
  p.rod(ink, 0.012, V(-0.76, 1.285, -0.666), V(-0.842, 1.875, -0.666))
  p.rod(rubber, 0.015, V(-0.836, 1.635, -0.67), V(-0.852, 2.091, -0.67))
  p.rod(soot, 0.014, V(0.17, 1.345, -0.509), V(0.047, 1.445, -0.482))
  d.box(ink, 0.035, 1.56, -0.5, 0.205, 0.251, 0.064)
  d.box(grey, 0.035, 1.56, -0.465, 0.198, 0.238, 0.015)
  d.box(ink, 0.035, 1.581, -0.453, 0.184, 0.174, 0.011)
  lcd.box(0x102e39, 0.035, 1.581, -0.444, 0.164, 0.154, 0.01)
  label(lcd, badge, milk, -0.031, 1.648, -0.437, 0.0037)
  label(lcd, 'RPM', 0x7fa8aa, -0.028, 1.608, -0.437, 0.0035)
  label(lcd, '1850', 0xd1ffe9, -0.028, 1.581, -0.437, 0.0054)
  for (let i = 0; i < 12; i++)
    lcd.box(i >= 10 ? red : i >= 8 ? gold : 0x58d7bc, -0.03 + i * 0.011, 1.524, -0.437, 0.008, 0.015, 0.001)
  for (let i = 0; i < 4; i++)
    d.cylinder([red, ink, ink, gold][i], -0.03 + i * 0.043, 1.468, -0.449, 0.015, 0.022, 'z')
  d.box(gold, -0.804, 1.792, -0.502, 0.056, 0.163, 0.012, -0.06)
  for (let i = 0; i < 6; i++)
    d.box(ink, -0.804, 1.731 + i * 0.023, -0.494 - i * 0.0015, 0.048, 0.009, 0.005, -0.06, 0, -0.27)
  p.build(root, 'Safety cage')
  const outside = windows.build(root, 'Tinted glass')
  const controls = d.build(root, 'Cab controls')
  const screen = lcd.build(root, 'Monitor', true)
  controls.visible = screen.visible = false
  return (inside) => {
    outside.visible = !inside
    controls.visible = screen.visible = inside
  }
}

function ram(root, name, size) {
  const barrel = new Parts(),
    rod = new Parts()
  barrel.cylinder(orange, 0, 0.35, 0, size, 0.7)
  barrel.cylinder(gold, 0, 0.368, 0, size + 0.003, 0.63)
  for (const y of [0.04, 0.62, 0.676]) barrel.cylinder(soot, 0, y, 0, size + 0.009, 0.035)
  rod.cylinder(silver, 0, 0.5, 0, size * 0.62, 1)
  const tube = barrel.build(root, name + ' cylinder')
  const shaft = rod.build(root, name + ' shaft')
  return (a, b) => {
    const dir = b.clone().sub(a)
    const length = dir.length()
    tube.position.copy(a)
    shaft.position.copy(a)
    tube.quaternion.setFromUnitVectors(yAxis, dir.normalize())
    shaft.quaternion.copy(tube.quaternion)
    tube.scale.y = length * 0.82
    shaft.scale.y = length
  }
}
function pin(p, z, y, width, r) {
  p.cylinder(orange, 0, y, z, r, width, 'x')
  p.cylinder(ink, 0, y, z, r * 0.71, width + 0.015, 'x')
  p.cylinder(steel, 0, y, z, r * 0.54, width + 0.022, 'x')
  p.cylinder(silver, 0, y, z, r * 0.28, width + 0.029, 'x')
}
function linkage(root, badge) {
  const boomLength = 2.28,
    dipperLength = 1.77
  const shoulder = group(root, 'Kingpost', 0.44, 0.93, -0.64)
  const elbow = group(shoulder, 'Elbow', 0, 0, -boomLength)
  const wrist = group(elbow, 'Coupler', 0, 0, -dipperLength)
  const a = new Parts(),
    b = new Parts()
  const profile = [
    [0, -0.17],
    [-1.28, 0.04],
    [-2.25, -0.1],
    [-2.33, 0.115],
    [-1.39, 0.45],
    [-1.21, 0.45],
    [0.085, 0.15],
  ]
  a.panel(gold, 0, 0.215, profile)
  a.panel(orange, 0, 0.22, [
    [0, -0.16],
    [-1.275, 0.04],
    [-2.26, -0.103],
    [-2.24, -0.064],
    [-1.26, 0.094],
    [0, -0.109],
  ])
  a.panel(soot, 0, 0.221, [
    [-1.57, 0.097],
    [-1.88, 0.071],
    [-1.81, 0.255],
    [-1.49, 0.358],
  ])
  for (const x of [-0.082, 0.082]) {
    const path = [V(x, 0.168, 0.03), V(x, 0.522, -1.23), V(x, 0.522, -1.39), V(x, 0.149, -2.36)]
    for (let i = 1; i < path.length; i++) a.rod(ink, 0.017, path[i - 1], path[i])
    for (const z of [-0.45, -1, -1.3, -1.85])
      a.box(steel, x, z > -1.28 ? 0.166 - z * 0.281 : 0.529 + (z + 1.39) * 0.39, z, 0.048, 0.075, 0.05)
  }
  pin(a, 0, 0, 0.31, 0.16)
  pin(a, -1.026, 0.061, 0.265, 0.1)
  pin(a, -2.28, 0, 0.33, 0.13)
  a.box(ink, 0, 0.48, -1.14, 0.135, 0.09, 0.09)
  a.box(lamp, 0, 0.485, -1.19, 0.114, 0.072, 0.016)
  a.build(shoulder, 'Boom')
  const plate = new Parts()
  plate.box(0x252a2f, 0.386, 0, 0, 0.802, 0.181, 0.006)
  label(plate, badge, milk, 0.04, 0.055, 0.006, 0.026)
  const decal = plate.build(shoulder, 'Maker plate')
  decal.position.set(-0.114, 0.267, -1.293)
  decal.rotation.order = 'XYZ'
  decal.rotation.set(0.268, -half, 0)
  b.panel(gold, 0, 0.17, [
    [0.355, -0.092],
    [-1.75, -0.088],
    [-1.8, 0.072],
    [-0.37, 0.19],
    [0.31, 0.16],
  ])
  b.panel(orange, 0, 0.178, [
    [0.355, -0.092],
    [-1.75, -0.088],
    [-1.74, -0.057],
    [0.345, -0.035],
  ])
  for (const z of [-0.32, -0.395, -0.47]) b.box(ink, 0, 0.066, z, 0.178, 0.182, 0.033, -0.31)
  b.box(soot, 0, 0.135, -0.63, 0.19, 0.075, 0.262, 0.074)
  b.box(silver, 0, 0.135, -0.63, 0.191, 0.028, 0.208, 0.074)
  for (const s of [-1, 1]) {
    b.rod(ink, 0.014, V(s * 0.092, 0.042, -0.78), V(s * 0.092, 0.025, -1.49))
    b.box(silver, s * 0.098, 0.04, -1.37, 0.033, 0.071, 0.032)
  }
  pin(b, 0.301, 0.056, 0.217, 0.092)
  pin(b, -1.77, 0, 0.234, 0.088)
  b.build(elbow, 'Dipper')
  const liftRam = ram(root, 'Lift', 0.062),
    reachRam = ram(root, 'Reach', 0.05),
    curlRam = ram(root, 'Curl', 0.04)
  const attachment = implementsFor(wrist)
  const update = ({ reach = 0.66, lift = 0.46, curl = 0, tool = 'bucket', load = false }) => {
    const forward = 2.05 + reach * 2.15 - 0.64,
      rise = 0.51 + lift * 2.14 - 0.93
    const d = Math.hypot(forward, rise)
    const shoulderAngle =
      Math.atan2(rise, forward) +
      Math.acos((boomLength ** 2 + d ** 2 - dipperLength ** 2) / (2 * boomLength * d))
    const elbowAngle = -Math.acos(
      (d ** 2 - boomLength ** 2 - dipperLength ** 2) / (2 * boomLength * dipperLength),
    )
    shoulder.rotation.x = shoulderAngle
    elbow.rotation.x = elbowAngle
    wrist.rotation.x = -shoulderAngle - elbowAngle
    const fromBoom = (v) => v.applyAxisAngle(V(1, 0, 0), shoulderAngle).add(shoulder.position)
    const fromDipper = (v) => fromBoom(v.applyAxisAngle(V(1, 0, 0), elbowAngle).add(elbow.position))
    liftRam(V(0.44, 0.8, -0.973), fromBoom(V(0, 0.039, -1.026)))
    reachRam(fromBoom(V(0, 0.49, -1.335)), fromDipper(V(0, 0.056, 0.301)))
    curlRam(
      fromDipper(V(0, 0.182, -0.22)),
      fromDipper(wrist.position.clone()).add(V(0, 0.13, 0.115 + curl * 0.12)),
    )
    attachment(tool, curl, load)
  }
  update({})
  return update
}
function implementsFor(wrist) {
  const p = new Parts()
  pin(p, 0, 0, 0.286, 0.081)
  p.box(soot, 0, 0.04, 0.109, 0.13, 0.195, 0.242)
  p.build(wrist, 'Quick hitch')
  const bucket = group(wrist, 'Tool mount')
  const spoil = new Parts()
  spoil.oval(0x563925, 0, -0.256, 0.08, 0.23, 0.162, 0.213)
  for (let i = 0; i < 5; i++) spoil.oval(0x805034, 0.067 * (i - 2), -0.168, 0.12, 0.064, 0.043, 0.058)
  const soil = spoil.build(bucket, 'Load')
  const tools = {}
  for (const [name, w] of [
    ['bucket', 0.45],
    ['ditch', 0.3],
    ['grader', 1.2],
  ]) {
    const body = new Parts()
    const side = [
      [-0.216, -0.074],
      [-0.045, 0.017],
      [0.055, -0.038],
      [0.241, -0.431],
      [0.12, -0.466],
      [-0.185, -0.435],
      [-0.291, -0.307],
      [-0.285, -0.168],
    ]
    for (let i = 3; i < side.length; i++) {
      const [z, y] = side[i],
        [z2, y2] = side[(i + 1) % side.length]
      body.box(
        grey,
        0,
        (y + y2) / 2,
        (z + z2) / 2,
        w,
        0.036,
        Math.hypot(y2 - y, z2 - z) + 0.022,
        -Math.atan2(y2 - y, z2 - z),
      )
    }
    for (const s of [-1, 1]) {
      body.panel(soot, s * (w / 2 - 0.014), 0.028, side)
      body.box(steel, s * (w / 2 - 0.014), -0.251, 0.148, 0.053, 0.426, 0.022, -0.439)
      body.panel(grey, s * 0.096, 0.042, [
        [-0.067, 0.03],
        [-0.003, 0.06],
        [0.093, -0.059],
        [-0.145, -0.191],
        [-0.214, -0.089],
      ])
    }
    if (name !== 'grader') {
      const count = name === 'ditch' ? 3 : 5
      for (let j = 0; j < count; j++) {
        const x = ((j - (count - 1) / 2) * (w - 0.055)) / (count - 1)
        body.panel(steel, x, 0.048, [
          [0.094, -0.416],
          [0.256, -0.401],
          [0.329, -0.487],
          [0.326, -0.51],
          [0.124, -0.475],
        ])
      }
    } else body.box(silver, 0, -0.481, 0.206, w, 0.058, 0.103)
    tools[name] = body.build(bucket, name)
  }
  const blade = new Parts()
  blade.panel(gold, 0, 1.66, [
    [0.04, -0.02],
    [-0.104, -0.172],
    [-0.107, -0.343],
    [-0.035, -0.477],
    [-0.112, -0.489],
    [-0.18, -0.34],
    [-0.184, -0.129],
    [0, 0.049],
  ])
  blade.box(steel, 0, -0.461, -0.076, 1.69, 0.097, 0.083)
  for (let j = -4; j <= 4; j++) {
    blade.cylinder(silver, j * 0.18, -0.463, -0.032, 0.011, 0.02, 'z')
    blade.box(orange, j * 0.18, -0.233, -0.025, 0.032, 0.372, 0.128)
  }
  for (const s of [-1, 1]) {
    blade.box(red, s * 0.802, 0.113, -0.066, 0.023, 0.34, 0.023)
    blade.box(lamp, s * 0.802, 0.261, -0.066, 0.032, 0.064, 0.032)
  }
  tools.blade = blade.build(bucket, 'blade')
  const flail = new Parts()
  flail.box(gold, 0, -0.235, 0, 1.23, 0.204, 0.529)
  flail.cylinder(steel, 0, -0.362, 0, 0.135, 1.224, 'x')
  flail.box(soot, 0, -0.096, 0, 0.225, 0.184, 0.245)
  for (let j = -9; j <= 9; j++) flail.box(ink, j * 0.061, -0.399, 0.249, 0.042, 0.222, 0.026)
  for (const s of [-1, 1]) flail.box(orange, s * 0.606, -0.301, 0, 0.058, 0.36, 0.549)
  tools.flail = flail.build(bucket, 'flail')
  tools.blade.scale.x = 2.2 / 1.69
  tools.flail.scale.x = 0.95 / 1.27
  const claw = new Parts()
  for (const x of [-0.22, 0, 0.22]) {
    for (const s of [-1, 1])
      claw.panel(grey, x, 0.056, [
        [0, 0],
        [s * 0.269, -0.079],
        [s * 0.288, -0.27],
        [s * 0.102, -0.51],
        [s * 0.215, -0.251],
        [s * 0.149, -0.139],
        [0, -0.122],
      ])
  }
  claw.cylinder(gold, 0, -0.064, 0, 0.089, 0.51, 'x')
  tools.grab = claw.build(bucket, 'grab')
  tools.grab.scale.z = 1 / 0.576
  return (name, curl, load) => {
    for (const key in tools) tools[key].visible = key === name
    soil.visible = !!load
    soil.scale.x = name === 'ditch' ? 0.54 : 0.84
    bucket.rotation.x = ['bucket', 'ditch', 'grab', 'grader'].includes(name) ? -curl * 0.92 : 0
  }
}

function axle(root, x, z, r, width, farm = false) {
  const g = group(root, 'Axle', 0, r, z)
  const p = new Parts()
  p.cylinder(ink, 0, 0, 0, r * 0.157, 2 * x, 'x')
  for (const s of [-1, 1]) {
    p.shape(rim, rubber, V(s * x, 0, 0), V(0.96 * r, 0.96 * r, width / 0.44), [0, half, 0])
    p.cylinder(ink, s * x, 0, 0, r * 0.68, width * 0.87, 'x')
    p.cylinder(farm ? silver : steel, s * x, 0, 0, r * 0.533, width, 'x')
    p.cylinder(farm ? milk : grey, s * x, 0, 0, r * 0.462, width + 0.012, 'x')
    p.cylinder(soot, s * x, 0, 0, r * 0.21, width + 0.027, 'x')
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        b = a + Math.PI / 8
      p.cylinder(
        silver,
        s * (x + width * 0.5),
        0.159 * r * Math.cos(a),
        0.159 * r * Math.sin(a),
        0.032 * r,
        0.044,
        'x',
      )
      p.box(
        farm ? steel : ink,
        s * (x + 0.507 * width),
        r * 0.353 * Math.cos(b),
        r * 0.353 * Math.sin(b),
        0.025,
        r * 0.155,
        r * 0.145,
        b,
      )
    }
    const count = farm ? 19 : 26
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count
      if (farm) {
        for (const half of [-1, 1])
          p.box(
            0x25282c,
            s * x + half * width * 0.248,
            r * 0.944 * Math.cos(a),
            r * 0.944 * Math.sin(a),
            width * 0.597,
            r * 0.1,
            r * 0.118,
            a,
            half * 0.45,
            0,
          )
      } else
        p.box(
          0x24272b,
          s * x,
          r * 0.956 * Math.cos(a),
          r * 0.956 * Math.sin(a),
          width * 0.88,
          r * 0.077,
          r * 0.115,
          a,
        )
    }
  }
  p.build(g, 'Tyres')
  return g
}
function drive(root, eye, wheels, interior, windows) {
  let last
  const update = ({ inside = false, time = 0, speed = 0 } = {}) => {
    if (interior) interior.visible = inside
    if (windows) windows.visible = !inside
    const dt = Math.max(0, Math.min(0.1, time - (last ?? time)))
    for (const axle of wheels) axle.rotation.x -= (speed * dt) / axle.position.y
    last = time
  }
  update()
  return { eye, update }
}
function steering(x, y, z) {
  const d = new Parts()
  d.shape(steeringRim, ink, V(x, y - 0.05, z), V(0.198, 0.198, 0.178), [-0.36, 0, 0])
  d.box(soot, x, y - 0.043, z, 0.338, 0.043, 0.039, -0.36)
  d.box(soot, x, y - 0.129, z + 0.031, 0.053, 0.17, 0.044, -0.36)
  d.cylinder(grey, x, y - 0.052, z, 0.073, 0.064, 'z')
  d.cylinder(ink, x, y - 0.052, z + 0.04, 0.063, 0.029, 'z')
  d.box(silver, x, y - 0.052, z + 0.057, 0.063, 0.018, 0.01)
  d.box(soot, x, y + 0.086, z - 0.171, 0.363, 0.157, 0.091)
  for (const s of [-1, 1]) {
    const a = x + s * 0.083
    d.cylinder(steel, a, y + 0.105, z - 0.137, 0.077, 0.058, 'z')
    d.cylinder(ink, a, y + 0.105, z - 0.107, 0.068, 0.011, 'z')
    for (let i = -5; i <= 5; i++) {
      const theta = i * 0.41
      d.box(
        i > 3 ? red : milk,
        a + 0.054 * Math.sin(theta),
        y + 0.105 + 0.054 * Math.cos(theta),
        z - 0.1,
        0.004,
        0.014,
        0.006,
        0,
        0,
        -theta,
      )
    }
    d.box(red, a - 0.019, y + 0.111, z - 0.094, 0.053, 0.005, 0.005, 0, 0, -0.31)
  }
  return d
}
function van(root) {
  const rig = pickup(root, 0)
  const p = new Parts()
  p.box(milk, 0, 1.79, 1.56, 1.93, 1.77, 1.76)
  p.box(milk, 0, 2.25, 0.04, 1.97, 0.91, 1.33)
  p.box(red, 0, 2.41, 0.84, 2, 0.15, 3.04)
  p.box(red, 0, 1.27, 1.57, 2, 0.16, 1.79)
  for (const s of [-1, 1]) {
    p.box(glass, s * 0.968, 1.93, 1.57, 0.05, 0.69, 1.38)
    p.box(milk, s * 1.03, 1.57, 1.57, 0.18, 0.09, 1.4)
    for (let i = 0; i < 9; i++) p.box(i % 2 ? red : milk, s * 1.02, 2.32, 0.93 + 0.16 * i, 0.21, 0.08, 0.16)
  }
  const cone = new T.ConeGeometry(0.26, 0.65, 20)
  p.shape(cone, 0xf7b667, V(0, 3.01, 0.92), V(1, 1, 1), [Math.PI, 0, 0])
  for (let i = 0; i < 5; i++)
    p.oval(milk, 0.017 * i, 3.37 + i * 0.08, 0.92, 0.295 - i * 0.037, 0.13, 0.295 - i * 0.037)
  p.rod(0x754421, 0.048, V(0.11, 3.53, 0.92), V(0.31, 3.91, 0.92))
  p.build(root, 'The 99 counter')
  return rig
}
function pickup(root, tier) {
  const navy = tier ? 0x193b58 : 0x164973
  const p = new Parts(),
    windows = new Parts()
  const wheels = [axle(root, 0.779, -1.521, 0.39, 0.286), axle(root, 0.779, 1.469, 0.39, 0.286)]
  p.box(ink, 0, 0.444, 0, 1.31, 0.225, 4.32)
  p.panel(navy, 0, 1.82, [
    [-2.35, 0.49],
    [-2.35, 0.974],
    [-2.11, 1.1],
    [-0.625, 1.14],
    [-0.334, 1.13],
    [-0.282, 0.656],
    [0.384, 0.656],
    [0.416, 1.086],
    [0.786, 1.086],
    [2.28, 1.115],
    [2.28, 0.512],
    [1.92, 0.512],
    [1.84, 0.687],
    [1.68, 0.806],
    [1.262, 0.806],
    [1.09, 0.687],
    [1.021, 0.512],
    [-1.073, 0.512],
    [-1.145, 0.687],
    [-1.314, 0.806],
    [-1.73, 0.806],
    [-1.897, 0.687],
    [-1.977, 0.49],
  ])
  for (const s of [-1, 1]) p.box(navy, s * 0.884, 0.892, 0.12, 0.052, 0.455, 1.41)
  p.box(soot, 0, 0.476, -2.324, 1.905, 0.199, 0.186)
  p.box(ink, 0, 0.82, -2.357, 0.939, 0.349, 0.049)
  for (let i = 0; i < 4; i++) p.box(steel, 0, 0.68 + i * 0.083, -2.391, 0.87, 0.029, 0.022)
  p.box(soot, 0, 1.129, -1.243, 0.86, 0.047, 0.455, -0.027)
  p.box(ink, 0, 1.131, -1.47, 0.766, 0.033, 0.024)
  p.box(milk, 0, 0.515, -2.433, 0.448, 0.095, 0.019)
  p.box(ink, 0, 1.59, -0.342, 0.261, 0.073, 0.058)
  p.box(steel, 0, 1.59, -0.31, 0.247, 0.061, 0.012)
  p.box(rubber, 0, 1.692, -0.334, 0.031, 0.178, 0.031)
  for (const s of [-1, 1]) {
    p.box(0x0d293e, s * 0.911, 0.802, 0.564, 0.004, 0.562, 0.009)
    p.box(0x0d293e, s * 0.911, 0.813, -0.661, 0.004, 0.533, 0.009)
    p.box(0x0d293e, s * 0.911, 0.816, 0.693, 0.004, 0.552, 0.009)
    p.box(0x23618b, s * 0.914, 0.932, -0.068, 0.011, 0.029, 4.522)
    p.box(0x0d293e, s * 0.918, 0.897, -0.068, 0.01, 0.025, 4.522)
    p.box(soot, s * 0.818, 1.396, 0.475, 0.081, 0.641, 0.096)
    p.box(0x0d293e, s * 0.819, 1.71, 0.077, 0.081, 0.065, 1.38)
    p.rod(ink, 0.013, V(s * 0.658, 1.163, -0.729), V(s * 0.142, 1.244, -0.729))
    p.rod(rubber, 0.015, V(s * 0.58, 1.25, -0.73), V(s * 0.022, 1.256, -0.73))
  }
  p.box(ink, 0, 1.073, 1.529, 1.643, 0.067, 1.39)
  for (let i = -7; i <= 7; i++) p.box(soot, i * 0.103, 1.119, 1.527, 0.043, 0.039, 1.39)
  p.box(navy, 0, 1.196, 2.215, 1.81, 0.225, 0.119)
  p.box(steel, 0, 0.539, 2.302, 1.875, 0.156, 0.148)
  p.box(milk, 0, 0.774, 2.29, 0.561, 0.124, 0.029)
  label(p, '171 MO 24', ink, -0.221, 0.812, 2.308, 0.015)
  p.box(ink, 0, 0.376, 2.4, 0.175, 0.094, 0.3)
  p.oval(silver, 0, 0.458, 2.527, 0.051, 0.056, 0.051)
  p.box(navy, 0, 1.773, 0.121, 1.624, 0.113, 1.188)
  p.box(rubber, 0, 1.719, 0.041, 1.592, 0.069, 1.184)
  p.box(soot, 0, 1.067, -0.463, 1.652, 0.158, 0.39)
  p.box(ink, 0, 1.133, -0.352, 1.629, 0.032, 0.221)
  p.box(navy, 0, 1.234, 0.756, 1.662, 0.214, 0.09)
  windows.box(glass, 0, 1.391, -0.573, 1.563, 0.68, 0.038, 0.418)
  windows.box(glass, 0, 1.531, 0.709, 1.539, 0.399, 0.028)
  for (const s of [-1, 1]) {
    p.box(milk, s * 0.685, 0.89, -2.368, 0.375, 0.145, 0.05)
    p.box(0xff9a15, s * 0.845, 0.888, -2.384, 0.065, 0.132, 0.032)
    p.box(ink, s * 0.677, 0.511, -2.433, 0.236, 0.093, 0.027)
    p.box(lamp, s * 0.677, 0.511, -2.456, 0.117, 0.053, 0.027)
    p.box(soot, s * 0.803, 1.395, -0.574, 0.086, 0.693, 0.088, 0.418)
    p.box(navy, s * 0.81, 1.388, 0.674, 0.103, 0.683, 0.148)
    p.box(ink, s * 0.838, 1.134, 0.028, 0.112, 0.061, 1.419)
    windows.box(glass, s * 0.819, 1.417, 0.102, 0.017, 0.552, 1.192)
    p.box(navy, s * 0.868, 1.211, 1.532, 0.096, 0.195, 1.472)
    p.box(rubber, s * 0.868, 1.313, 1.532, 0.101, 0.039, 1.504)
    p.box(ink, s * 0.921, 0.511, -0.021, 0.18, 0.063, 1.807)
    p.box(silver, s * 0.913, 0.959, 0.437, 0.046, 0.048, 0.207)
    p.box(ink, s * 0.939, 1.192, -0.498, 0.231, 0.041, 0.086)
    p.box(navy, s * 1.065, 1.241, -0.49, 0.18, 0.141, 0.118)
    p.box(steel, s * 1.065, 1.241, -0.424, 0.164, 0.127, 0.013)
    p.box(red, s * 0.824, 0.888, 2.279, 0.146, 0.291, 0.04)
    p.box(milk, s * 0.824, 0.862, 2.301, 0.124, 0.061, 0.02)
    p.box(ink, s * 0.424, 1.28, 0.507, 0.505, 0.597, 0.153)
    for (const z of [-1.521, 1.469]) {
      for (let j = -5; j <= 5; j++)
        p.box(
          rubber,
          s * 0.902,
          0.408 + 0.452 * Math.cos(j * 0.251),
          z + 0.452 * Math.sin(j * 0.251),
          0.087,
          0.053,
          0.133,
          j * 0.251,
        )
    }
    if (tier) {
      p.rod(steel, 0.04, V(s * 0.812, 0.464, -2.464), V(s * 0.812, 1.022, -2.484))
      p.box(soot, s * 0.614, 1.851, 0.117, 0.053, 0.092, 1.121)
    }
  }
  if (tier) {
    p.box(steel, 0, 1.029, -2.484, 1.705, 0.055, 0.054)
    p.box(rubber, 0, 1.921, -0.375, 1.367, 0.147, 0.089)
    for (let i = -5; i <= 5; i++) p.box(lamp, i * 0.118, 1.923, -0.424, 0.085, 0.084, 0.013)
    root.scale.setScalar(1.116)
  }
  p.build(root, 'Pickup body')
  return drive(
    root,
    V(0.407, 1.496, 0.259),
    wheels,
    steering(0.407, 1.11, -0.154).build(root, 'Steering wheel'),
    windows.build(root, 'Tinted glass'),
  )
}

function trailer(root) {
  const wheels = [axle(root, 1.052, -0.279, 0.27, 0.198), axle(root, 1.052, 0.32, 0.27, 0.198)]
  const p = new Parts()
  p.box(soot, 0, 0.526, 0, 2.185, 0.14, 4.2)
  p.box(steel, 0, 0.614, 0, 2.194, 0.036, 4.196)
  for (let i = -6; i <= 6; i++) {
    p.box(i % 2 ? 0x896e53 : 0xa18461, 0.158 * i, 0.64, 0, 0.151, 0.02, 4.122)
    for (const z of [-1.97, -0.12, 1.97]) p.cylinder(grey, i * 0.158, 0.652, z, 0.012, 0.007)
  }
  for (const s of [-1, 1]) {
    p.rod(grey, 0.07, V(s * 0.974, 0.508, -2.059), V(0, 0.428, -3.285))
    p.box(grey, s * 1.065, 0.663, 0, 0.083, 0.176, 4.22)
    p.box(steel, s * 1.117, 0.605, 0.017, 0.306, 0.088, 1.266)
    p.box(ink, s * 1.111, 0.36, 0.653, 0.306, 0.366, 0.032)
    for (const z of [-1.981, -1.251, 0.968, 1.938]) {
      p.box(gold, s * 1.115, 0.621, z, 0.021, 0.081, 0.144)
      p.box(rubber, s * 1.071, 0.757, z, 0.095, 0.044, 0.127)
    }
    const a = group(root, 'Ramp', s * 0.655, 0.66, 2.1)
    const ramp = new Parts()
    for (const dx of [-0.222, 0.222]) ramp.box(grey, dx, 0.735, 0, 0.076, 1.53, 0.087)
    for (let i = 0; i < 10; i++) ramp.box(steel, 0, 0.121 + i * 0.145, 0, 0.427, 0.066, 0.059)
    ramp.box(red, 0, 1.435, 0.04, 0.432, 0.084, 0.013)
    ramp.build(a, 'Ramp rungs')
    p.box(red, s * 0.926, 0.529, 2.124, 0.244, 0.079, 0.044)
    p.box(lamp, s * 0.829, 0.528, 2.151, 0.053, 0.069, 0.013)
  }
  p.box(grey, 0, 0.42, -3.263, 0.132, 0.093, 0.198)
  p.cylinder(steel, 0, 0.384, -2.881, 0.048, 0.563)
  p.box(0xffcf5a, 0, 0.546, 2.109, 0.478, 0.104, 0.022)
  label(p, '171 MO 24', ink, -0.172, 0.575, 2.125, 0.012)
  p.build(root, 'Plant trailer')
  return drive(root, V(0, 1.86, 1.734), wheels)
}

function tractor(root) {
  const wheels = [axle(root, 0.924, -1.266, 0.573, 0.41, true), axle(root, 0.942, 1.022, 0.879, 0.512, true)]
  const p = new Parts(),
    windows = new Parts()
  p.box(soot, 0, 0.718, 0, 1.068, 0.527, 3.456)
  p.box(red, 0, 1.162, 0.816, 1.323, 0.533, 1.768)
  p.panel(red, 0, 1.065, [
    [-1.954, 1.004],
    [-1.954, 1.489],
    [-1.783, 1.637],
    [-0.219, 1.756],
    [-0.219, 1.046],
  ])
  p.box(ink, 0, 1.235, -1.968, 0.797, 0.418, 0.044)
  for (let i = 0; i < 6; i++) p.box(grey, 0, 1.073 + 0.057 * i, -1.996, 0.757, 0.019, 0.021)
  p.box(grey, 0, 0.663, -2.066, 1.088, 0.345, 0.479)
  for (let i = -5; i <= 5; i++) p.box(soot, i * 0.094, 0.663, -2.095, 0.055, 0.377, 0.483)
  p.box(ink, 0, 0.625, 1.833, 0.312, 0.206, 0.568)
  p.cylinder(silver, 0, 0.748, 1.981, 0.04, 0.078)
  p.box(soot, 0, 2.788, 0.483, 1.69, 0.13, 1.905)
  p.box(red, 0, 2.873, 0.487, 1.708, 0.094, 1.942)
  p.box(soot, 0, 1.59, 1.02, 1.387, 0.496, 0.563)
  p.box(ink, 0, 2.07, 1.067, 0.614, 0.719, 0.221)
  p.box(ink, 0, 1.636, 0.331, 0.592, 0.22, 0.465)
  windows.box(glass, 0, 2.111, -0.389, 1.398, 1.198, 0.032)
  windows.box(glass, 0, 2.111, 1.252, 1.398, 1.198, 0.032)
  p.cylinder(steel, 0.554, 2.096, -0.789, 0.073, 1.274)
  p.cylinder(ink, 0.554, 2.056, -0.789, 0.093, 0.818)
  p.cylinder(soot, 0.554, 2.699, -0.789, 0.087, 0.108)
  p.rod(ink, 0.066, V(0.554, 2.731, -0.789), V(0.554, 2.827, -0.691))
  for (const s of [-1, 1]) {
    for (const z of [-0.395, 1.274]) p.box(soot, s * 0.715, 2.039, z, 0.088, 1.407, 0.097)
    windows.box(glass, s * 0.72, 2.085, 0.442, 0.032, 1.313, 1.61)
    p.box(ink, s * 0.728, 1.429, 0.469, 0.074, 0.142, 1.601)
    p.box(red, s * 0.94, 1.832, 1.036, 0.594, 0.092, 1.292)
    p.box(soot, s * 0.953, 1.783, 1.036, 0.627, 0.041, 1.286)
    p.box(soot, s * 0.953, 1.824, 1.684, 0.498, 0.14, 0.071)
    p.box(0xd11510, s * 0.953, 1.82, 1.73, 0.336, 0.106, 0.022)
    p.box(ink, s * 0.537, 1.314, -1.163, 0.031, 0.276, 1.037)
    for (let i = 0; i < 8; i++) p.box(steel, s * 0.554, 1.31, -0.764 - i * 0.102, 0.019, 0.213, 0.042, 0.31)
    p.box(lamp, s * 0.416, 1.424, -1.978, 0.172, 0.143, 0.062)
    p.box(lamp, s * 0.612, 2.79, -0.477, 0.237, 0.087, 0.045)
    p.cylinder(orange, s * 0.559, 2.985, 1.015, 0.084, 0.144)
    p.rod(ink, 0.021, V(s * 0.703, 2.574, -0.384), V(s * 1.028, 2.458, -0.39))
    p.box(grey, s * 1.034, 2.431, -0.413, 0.152, 0.298, 0.091)
    for (let i = 0; i < 3; i++) p.box(grey, s * 0.834, 0.484 + i * 0.289, -0.017, 0.283, 0.061, 0.455)
  }
  p.build(root, 'Farm tractor')
  return drive(
    root,
    V(0, 2.361, 0.479),
    wheels,
    steering(0, 1.895, -0.098).build(root, 'Steering wheel'),
    windows.build(root, 'Tinted glass'),
  )
}

function bus(root) {
  const green = 0x087247
  const p = new Parts(),
    windows = new Parts()
  const wheels = [axle(root, 0.987, -2.72, 0.47, 0.343), axle(root, 0.987, 2.426, 0.47, 0.343)]
  p.box(soot, 0, 0.695, 0, 1.538, 0.449, 7.53)
  p.box(green, 0, 1.312, 0, 2.299, 0.659, 7.65)
  p.box(milk, 0, 2.231, 0, 2.253, 1.203, 7.556)
  p.box(red, 0, 1.789, 0, 2.296, 0.219, 7.677)
  p.box(green, 0, 2.949, 0, 2.302, 0.237, 7.711)
  p.box(steel, 0, 3.111, 0.427, 1.498, 0.159, 2.889)
  p.box(ink, 0, 2.351, -3.798, 2.215, 1.014, 0.075)
  p.box(ink, 0, 2.353, 3.796, 2.179, 0.939, 0.07)
  p.box(glass, 0, 2.414, 3.836, 2.103, 0.776, 0.02)
  p.box(ink, 0, 2.961, -3.865, 1.637, 0.18, 0.042)
  const sign = new Parts()
  label(sign, 'MAYO', gold, -0.298, 0.062, 0.007, 0.029)
  const route = sign.build(root, 'Mayo sign', true)
  route.position.set(0, 2.954, -3.899)
  route.rotation.y = Math.PI
  p.box(ink, 0, 1.174, -3.833, 0.891, 0.305, 0.076)
  p.box(soot, 0, 0.891, -3.812, 2.311, 0.178, 0.189)
  p.box(soot, 0, 0.898, 3.791, 2.31, 0.149, 0.206)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      p.box(ink, s * 1.139, 2.362, i * 1.483 - 2.968, 0.06, 0.912, 1.436)
      if (i !== 0) p.box(glass, s * 1.174, 2.386, i * 1.483 - 2.968, 0.019, 0.776, 1.351)
      else windows.box(glass, s * 1.174, 2.386, -2.968, 0.019, 0.776, 1.351)
    }
    p.box(lamp, s * 0.851, 1.131, -3.85, 0.464, 0.154, 0.064)
    p.box(red, s * 0.914, 1.266, 3.842, 0.254, 0.379, 0.065)
    p.box(ink, s * 1.221, 2.735, -3.488, 0.432, 0.052, 0.054)
    p.box(soot, s * 1.367, 2.525, -3.495, 0.136, 0.368, 0.096)
    p.box(steel, s * 1.363, 2.529, -3.441, 0.104, 0.323, 0.016)
    for (const z of [-2.72, 2.426]) {
      for (let j = -4; j <= 4; j++)
        p.box(
          green,
          s * 0.967,
          0.485 + 0.551 * Math.cos(j * 0.288),
          z + 0.551 * Math.sin(j * 0.288),
          0.352,
          0.097,
          0.171,
          j * 0.288,
        )
    }
    p.box(green, s * 1.036, 0.78, 0.024, 0.193, 0.431, 3.555)
    p.box(green, s * 1.036, 0.78, 3.473, 0.193, 0.431, 0.694)
    p.box(green, s * 1.036, 0.78, -3.573, 0.193, 0.431, 0.499)
  }
  windows.box(glass, 0, 2.339, -3.851, 2.082, 0.948, 0.033)
  p.build(root, 'Coach')
  const interior = new Parts()
  interior.box(soot, 0, 1.53, -3.579, 2.261, 0.365, 0.514)
  interior.box(ink, -0.219, 1.757, -3.499, 0.609, 0.193, 0.068)
  for (let i = 0; i < 5; i++) {
    interior.box(i % 2 ? 0x548383 : grey, -0.428 + i * 0.09, 1.75, -3.441, 0.072, 0.062, 0.047)
    interior.box(i === 2 ? gold : 0x36bba2, -0.422 + i * 0.09, 1.804, -3.441, 0.061, 0.013, 0.047)
  }
  interior.rod(ink, 0.013, V(-0.872, 1.783, -3.728), V(-0.139, 1.891, -3.728))
  interior.rod(ink, 0.013, V(0.876, 1.783, -3.728), V(0.106, 1.891, -3.728))
  interior.box(soot, 0, 2.891, -3.602, 2.301, 0.245, 0.37)
  for (const s of [-1, 1]) interior.box(soot, s * 1.063, 2.334, -3.641, 0.104, 1.378, 0.121)
  const g = group(root, 'Coach interior')
  interior.build(g, 'Dash')
  steering(0.537, 1.794, -3.219).build(g, 'Wheel')
  const shell = root.getObjectByName('Coach')
  const driveInfo = drive(root, V(0.537, 2.173, -2.746), wheels, g, windows.build(root, 'Tinted glass'))
  return {
    ...driveInfo,
    update: (state = {}) => {
      shell.visible = !state.inside
      driveInfo.update(state)
    },
  }
}

function fuselage(p, color, sections) {
  const vertices = [],
    indices = []
  for (const [i, [z, y, r, h]] of sections.entries()) {
    for (let n = 0; n < 24; n++) {
      const angle = (Math.PI * n) / 12
      vertices.push(r * Math.cos(angle), y + h * Math.sin(angle), z)
      if (!i) continue
      const k = i * 24 + n,
        m = i * 24 + ((n + 1) % 24)
      indices.push(k - 24, m - 24, m, k - 24, m, k)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  p.shape(geo, color, V(), V(1, 1, 1))
  geo.dispose()
}
function plane(root) {
  const p = new Parts(),
    d = new Parts(),
    windows = new Parts()
  const blue = 0x155470
  fuselage(p, milk, [
    [-2.851, 1.084, 0.022, 0.021],
    [-2.666, 1.085, 0.417, 0.289],
    [-1.056, 1.063, 0.622, 0.421],
    [-0.561, 1.019, 0.658, 0.351],
  ])
  fuselage(windows, milk, [
    [-0.561, 1.019, 0.658, 0.351],
    [1.317, 1.062, 0.643, 0.479],
  ])
  fuselage(p, milk, [
    [1.317, 1.062, 0.643, 0.479],
    [3.859, 1.323, 0.261, 0.22],
    [5.162, 1.363, 0.062, 0.087],
  ])
  p.box(blue, 0, 1.923, 0.293, 1.335, 0.172, 1.738)
  p.box(milk, 0, 2.095, 0.079, 10.578, 0.169, 1.384)
  p.oval(milk, 0, 2.074, -0.587, 5.301, 0.116, 0.277)
  p.box(soot, 0, 2.094, 0.823, 10.54, 0.065, 0.044)
  p.box(milk, 0, 1.436, 4.298, 3.892, 0.09, 0.689)
  p.box(blue, 0, 1.457, 4.619, 3.92, 0.053, 0.139)
  p.panel(milk, 0, 0.135, [
    [3.502, 1.412],
    [4.683, 2.894],
    [5.082, 2.898],
    [5.047, 1.36],
  ])
  p.panel(blue, 0, 0.138, [
    [4.496, 2.653],
    [4.683, 2.894],
    [5.082, 2.898],
    [5.045, 2.651],
  ])
  windows.box(glass, 0, 1.676, -0.671, 1.198, 0.479, 0.03, 0.438)
  for (const s of [-1, 1]) {
    p.box(blue, s * 5.126, 2.097, 0.066, 0.328, 0.182, 1.385)
    p.oval(s > 0 ? 0x28bb71 : red, s * 5.303, 2.107, -0.542, 0.061, 0.042, 0.062)
    p.box(milk, s * 0.615, 1.693, -0.671, 0.053, 0.534, 0.068, 0.438)
    p.box(milk, s * 0.626, 1.713, 1.116, 0.114, 0.547, 0.143)
    p.box(blue, s * 0.657, 1.298, 0.172, 0.028, 0.113, 2.002)
    p.rod(blue, 0.047, V(s * 0.667, 1.234, 1.179), V(s * 0.092, 1.409, 4.987))
    p.rod(milk, 0.036, V(s * 0.572, 0.977, 0.317), V(s * 3.59, 2.058, -0.227))
    p.rod(steel, 0.052, V(s * 0.48, 0.812, 0.304), V(s * 1.14, 0.229, 0.278))
    p.cylinder(rubber, s * 1.198, 0.22, 0.278, 0.219, 0.163, 'x')
    p.cylinder(silver, s * 1.201, 0.22, 0.278, 0.134, 0.173, 'x')
    windows.box(glass, s * 0.618, 1.689, 0.287, 0.022, 0.463, 1.557)
    p.box(ink, s * 0.218, 1.125, -2.729, 0.227, 0.162, 0.055)
  }
  p.cylinder(steel, 0, 0.487, -1.947, 0.046, 0.68)
  p.cylinder(ink, 0, 0.168, -1.951, 0.166, 0.133, 'x')
  p.cylinder(silver, 0, 0.168, -1.951, 0.097, 0.142, 'x')
  const propeller = group(root, 'Propeller', 0, 1.139, -2.891)
  const prop = new Parts()
  prop.box(ink, 0, 0, 0, 0.115, 2.068, 0.051, 0.041)
  for (const s of [-1, 1]) prop.box(gold, 0, s * 0.967, s * 0.04, 0.118, 0.139, 0.058)
  prop.oval(blue, 0, 0, -0.074, 0.146, 0.146, 0.204)
  prop.build(propeller, 'Blades')
  p.build(root, 'Survey plane')
  d.box(ink, 0, 0.865, 0.106, 1.221, 0.084, 1.406)
  d.box(soot, 0, 1.188, -0.527, 1.24, 0.519, 0.145)
  d.box(ink, 0, 1.441, -0.541, 1.225, 0.057, 0.154)
  d.box(ink, 0, 1.913, -0.553, 1.263, 0.08, 0.096)
  for (let i = 0; i < 5; i++) {
    const x = -0.471 + i * 0.182
    d.cylinder(steel, x, 1.331, -0.446, 0.078, 0.031, 'z')
    d.cylinder(ink, x, 1.331, -0.428, 0.068, 0.017, 'z')
    d.cylinder(i === 1 ? 0x4589ad : grey, x, 1.331, -0.414, 0.056, 0.014, 'z')
    for (let j = 0; j < 12; j++) {
      const theta = (Math.PI * j) / 6
      d.box(
        milk,
        x + 0.05 * Math.sin(theta),
        1.331 + 0.05 * Math.cos(theta),
        -0.404,
        0.004,
        0.012,
        0.006,
        0,
        0,
        -theta,
      )
    }
    d.box(milk, x, 1.331, -0.398, 0.086, 0.005, 0.006, 0, 0, i * 0.7)
    d.cylinder(red, x, 1.331, -0.388, 0.007, 0.012, 'z')
  }
  for (let i = 0; i < 6; i++) {
    d.box(grey, -0.518 + i * 0.063, 1.197, -0.446, 0.041, 0.09, 0.028)
    d.box(i < 2 ? red : milk, -0.518 + i * 0.063, 1.207, -0.426, 0.029, 0.041, 0.016)
  }
  for (let i = 0; i < 3; i++) {
    d.cylinder(steel, 0.017 + i * 0.099, 1.199, -0.446, 0.036, 0.034, 'z')
    d.cylinder(i === 0 ? red : ink, 0.017 + i * 0.099, 1.199, -0.405, 0.027, 0.077, 'z')
  }
  d.box(ink, -0.263, 1.167, -0.254, 0.306, 0.054, 0.042)
  for (const s of [-1, 1]) d.box(ink, -0.263 + s * 0.153, 1.21, -0.254, 0.038, 0.143, 0.044)
  const pilot = drive(
    root,
    V(-0.27, 1.63, 0.18),
    [],
    d.build(root, 'Cockpit instruments'),
    windows.build(root, 'Tinted glass'),
  )
  return {
    ...pilot,
    update: (state = {}) => {
      pilot.update(state)
      propeller.rotation.z = (state.time || 0) * (state.speed ? 49 : 3)
    },
  }
}

function jet(root) {
  const p = new Parts(),
    wings = new Parts()
  const teal = 0x007e80,
    navy = 0x132f47
  fuselage(p, milk, [
    [-16.62, 2.77, 0.066, 0.059],
    [-16.4, 2.82, 0.643, 0.571],
    [-15.46, 3.015, 1.26, 1.065],
    [-14.28, 3.331, 1.681, 1.508],
    [-12.68, 3.528, 1.868, 1.868],
    [10.23, 3.528, 1.868, 1.868],
    [12.84, 3.874, 1.537, 1.522],
    [16.18, 4.478, 0.593, 0.633],
    [17.165, 4.484, 0.149, 0.173],
  ])
  p.panel(teal, 0, 0.324, [
    [8.823, 5.193],
    [14.683, 11.419],
    [16.668, 11.419],
    [16.162, 4.613],
  ])
  p.panel(navy, 0, 0.334, [
    [12.217, 8.513],
    [14.768, 11.425],
    [16.681, 11.425],
    [16.671, 10.925],
  ])
  p.panel(milk, 0, 0.344, [
    [13.156, 7.15],
    [15.746, 9.811],
    [15.292, 7.833],
    [13.894, 7.661],
  ])
  p.box(glass, 0, 3.883, -15.006, 2.043, 0.522, 0.22, -0.605)
  for (const s of [-1, 1]) {
    p.box(glass, s * 1.186, 3.985, -14.635, 0.998, 0.476, 0.442, -0.105, -s * 0.673)
    windows(s)
    wings.panel(silver, 0, 0.388, [
      [-5.754, s * 1.17],
      [2.655, s * 16.36],
      [4.51, s * 16.36],
      [2.066, s * 6.704],
      [2.064, s * 1.1],
    ])
    wings.panel(steel, 0, 0.406, [
      [0.542, s * 5.2],
      [3.589, s * 15.128],
      [4.092, s * 15.128],
      [1.381, s * 5.2],
    ])
    wings.panel(milk, -2.36, 0.196, [
      [11.097, s * 0.697],
      [15.545, s * 6.37],
      [16.59, s * 6.37],
      [15.779, s * 0.218],
    ])
    p.panel(teal, s * 16.388, 0.128, [
      [2.661, 2.424],
      [4.235, 4.627],
      [4.83, 4.627],
      [4.539, 2.383],
    ])
    p.oval(s > 0 ? 0x00ff8e : red, s * 16.45, 3.121, 3.209, 0.09, 0.139, 0.121)
    p.box(steel, s * 5.716, 2.094, -2.312, 0.477, 1.465, 2.634)
    p.cylinder(teal, s * 5.716, 1.593, -3.374, 1.112, 2.729, 'z')
    p.cylinder(silver, s * 5.716, 1.593, -4.735, 1.121, 0.248, 'z')
    p.cylinder(ink, s * 5.716, 1.593, -4.786, 0.963, 0.246, 'z')
    p.cylinder(navy, s * 5.716, 1.593, -1.826, 0.85, 0.868, 'z')
    p.cylinder(ink, s * 5.716, 1.593, -1.37, 0.64, 0.088, 'z')
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      p.box(
        soot,
        s * 5.716 + 0.524 * Math.sin(a),
        1.593 + 0.524 * Math.cos(a),
        -4.911,
        0.115,
        0.769,
        0.038,
        0,
        0,
        0.119 - a,
      )
    }
    p.oval(silver, s * 5.716, 1.593, -4.911, 0.241, 0.241, 0.272)
    p.cylinder(steel, s * 2.589, 1.362, 1.014, 0.115, 1.954)
    for (const offset of [-0.242, 0.242])
      p.cylinder(rubber, s * 2.589 + offset, 0.518, 1.014, 0.518, 0.337, 'x')
    p.cylinder(silver, s * 2.589, 0.518, 1.014, 0.274, 0.83, 'x')
  }
  function windows(s) {
    for (let i = 0; i < 34; i++) {
      const z = -11.914 + i * 0.679
      p.box(
        i % 11 === 0 ? steel : navy,
        s * 1.834,
        3.818,
        z,
        0.093,
        i % 11 === 0 ? 1.284 : 0.391,
        i % 11 === 0 ? 0.512 : 0.248,
      )
    }
  }
  p.cylinder(steel, 0, 1.332, -12.068, 0.075, 2.112)
  p.cylinder(ink, 0, 0.399, -12.068, 0.395, 0.624, 'x')
  p.cylinder(steel, 0, 0.399, -12.068, 0.186, 0.646, 'x')
  const wing = wings.build(root, 'Swept wings')
  wing.rotation.z = -half
  wing.position.y = 2.376
  p.build(root, 'Airliner')
  return { eye: V(0.607, 3.913, -14.104), update() {} }
}
