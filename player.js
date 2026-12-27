import * as T from './lib/three.module.min.js'

const V = (...xyz) => new T.Vector3(...xyz)
const coat = 0xd38a15,
  sun = 0xe6a022,
  fold = 0xa66410,
  wax = 0xbc7510
const charcoal = 0x323837,
  denim = 0x383e41,
  knee = 0x292f32,
  seam = 0x202426
const leather = 0x76452a,
  dark = 0x3c271b,
  rubber = 0x221f1c,
  brass = 0xb79859
const skin = 0xbc805d,
  hair = 0x271e18

// Fabric weave and dried mud use a small repeating texture in garment space.
function fabric() {
  const n = 256,
    pixels = new Uint8Array(n * n * 4)
  let seed = 362
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const sizes = [4, 8, 16, 32, 64, 128]
  const grids = sizes.map((s) => Float32Array.from({ length: s * s }, rand))
  function noise(x, y, scale, i) {
    const u = (x * scale) / n,
      v = (y * scale) / n,
      a = Math.floor(u),
      b = Math.floor(v)
    const at = (dx, dy) => grids[i][((a + dx) % scale) + ((b + dy) % scale) * scale]
    return T.MathUtils.lerp(
      T.MathUtils.lerp(at(0, 0), at(1, 0), u - a),
      T.MathUtils.lerp(at(0, 1), at(1, 1), u - a),
      v - b,
    )
  }
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = Math.floor(i / n)
    let grain = 0
    sizes.forEach((s, j) => {
      grain += noise(x, y, s, j) - 0.5
    })
    const amount = Math.min(255, 215 + 30 * grain + 41 * (rand() - 0.5) + (y % 2 ? 7 : -7))
    pixels.set([amount, amount, amount, 255], i * 4)
  }
  const map = new T.DataTexture(pixels, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    map,
    bumpMap: map,
    bumpScale: 0.0018,
  })
}

// Each joint gets one indexed mesh, including cuffs, seams and fasteners.
function tailor(parent, name, x, y, z, material) {
  const bone = new T.Group()
  bone.name = name
  bone.position.set(x, y, z)
  parent.add(bone)
  const pos = [],
    tints = [],
    index = []
  const dye = new T.Color()
  function vertex(x, y, z, shade = 1) {
    pos.push(x, y, z)
    tints.push(dye.r * shade, dye.g * shade, dye.b * shade)
  }
  // Cross sections follow the body from hem to collar. Slightly offset rings gather the fabric.
  function cut(colour, rows, n = 12, square = 1, crinkle = 0) {
    dye.set(colour)
    const power = (a) => Math.sign(a) * Math.abs(a) ** square
    const base = pos.length / 3
    rows.forEach(([y, w, d, z = 0, x = 0, light = 1], i) => {
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * Math.PI) / n
        const crease = crinkle * Math.sin(a * 3 + i * 1.6) * Math.cos(i + 0.3 * a)
        vertex(
          x + w * power(Math.sin(a)),
          y + crease,
          z + (d + crease * 0.46) * power(Math.cos(a)),
          light * (1 + crease * 5),
        )
        if (i > 0) {
          const u = base + i * n + j,
            v = base + i * n + ((j + 1) % n)
          index.push(u - n, v - n, u, v - n, v, u)
        }
      }
    })
    const top = base + n * (rows.length - 1)
    for (let i = 1; i < n - 1; i++) index.push(base, base + i + 1, base + i, top, top + i, top + i + 1)
  }
  function oval(c, x, y, z, w, h, d, n = 8) {
    const layers = []
    for (let i = 0; i < 6; i++) {
      const a = (i / 5) * Math.PI,
        r = Math.max(0.08, Math.sin(a))
      layers.push([y - h * Math.cos(a), w * r, d * r, z, x])
    }
    cut(c, layers, n)
  }
  function cord(c, r, ...points) {
    dye.set(c)
    const path = new T.CatmullRomCurve3(points.map((p) => V(...p)))
    const tube = new T.TubeGeometry(path, points.length * 2, r, 5)
    const a = tube.attributes.position,
      base = pos.length / 3
    for (let i = 0; i < a.count; i++) vertex(a.getX(i), a.getY(i), a.getZ(i))
    for (const i of tube.index.array) index.push(i + base)
  }
  function sew() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
    const uv = []
    for (let i = 0; i < pos.length; i += 3)
      uv.push((pos[i] + 0.67 * pos[i + 2]) * 2, (pos[i + 1] + 0.27 * pos[i + 2]) * 2)
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, material)
    mesh.castShadow = mesh.receiveShadow = true
    bone.add(mesh)
    return bone
  }
  return { cut, oval, cord, sew }
}

function leg(hips, s, m) {
  const t = tailor(hips, 'Thigh', s * 0.105, 0, 0, m)
  t.cut(
    denim,
    [
      [-0.477, 0.044, 0.054, -0.008],
      [-0.449, 0.075, 0.082, -0.008],
      [-0.391, 0.079, 0.086],
      [-0.375, 0.084, 0.093, 0.003],
      [-0.359, 0.08, 0.08, 0, 0, 0.7],
      [-0.341, 0.087, 0.096],
      [-0.273, 0.094, 0.105],
      [-0.17, 0.102, 0.111],
      [-0.094, 0.095, 0.102, 0.006],
      [-0.073, 0.094, 0.098, 0.006, 0, 0.69],
      [-0.052, 0.093, 0.092, 0.008],
      [0.03, 0.09, 0.088, 0.007],
      [0.08, 0.078, 0.094],
    ],
    14,
    0.91,
    0.006,
  )
  t.cut(
    charcoal,
    [
      [-0.323, 0.019, 0.066, 0.005, s * 0.087],
      [-0.307, 0.027, 0.077, 0.004, s * 0.09],
      [-0.194, 0.024, 0.079, 0.003, s * 0.092],
      [-0.168, 0.017, 0.065, 0.003, s * 0.091],
    ],
    12,
    0.45,
  )
  t.cut(
    knee,
    [
      [-0.229, 0.016, 0.077, 0.003, s * 0.103],
      [-0.22, 0.018, 0.082, 0.003, s * 0.103],
      [-0.181, 0.016, 0.081, 0.003, s * 0.103],
    ],
    10,
    0.4,
  )
  t.oval(seam, s * 0.121, -0.209, 0, 0.007, 0.012, 0.012)
  const thigh = t.sew()
  const b = tailor(thigh, 'Knee', 0, -0.431, 0, m)
  b.cut(
    denim,
    [
      [-0.372, 0.081, 0.087],
      [-0.353, 0.087, 0.089],
      [-0.338, 0.093, 0.093],
      [-0.318, 0.081, 0.076, 0, 0, 0.6],
      [-0.302, 0.086, 0.093, 0.004],
      [-0.282, 0.082, 0.081],
      [-0.242, 0.077, 0.079],
      [-0.184, 0.079, 0.091, 0.012],
      [-0.143, 0.075, 0.089, 0.009],
      [-0.101, 0.078, 0.081],
      [-0.09, 0.075, 0.073, 0, 0, 0.69],
      [-0.067, 0.083, 0.086],
      [-0.019, 0.077, 0.082],
      [0.04, 0.061, 0.072],
    ],
    12,
    0.91,
    0.006,
  )
  b.cut(
    knee,
    [
      [-0.105, 0.056, 0.015, -0.067],
      [-0.084, 0.071, 0.032, -0.065],
      [0.038, 0.074, 0.037, -0.059],
      [0.063, 0.06, 0.021, -0.054],
    ],
    12,
    0.6,
  )
  b.cord(
    seam,
    0.004,
    [s * 0.073, 0.008, -0.064],
    [s * 0.079, -0.139, 0],
    [s * 0.08, -0.24, -0.003],
    [s * 0.083, -0.341, 0],
  )
  b.cord(seam, 0.004, [-0.052, -0.101, -0.071], [0, -0.106, -0.08], [0.052, -0.101, -0.071])
  b.cut(
    knee,
    [
      [-0.38, 0.078, 0.084],
      [-0.373, 0.082, 0.084],
      [-0.365, 0.082, 0.085],
    ],
    12,
  )
  const shin = b.sew()
  const boot = tailor(shin, 'Boot', 0, -0.423, 0, m)
  boot.cut(
    rubber,
    [
      [-0.093, 0.071, 0.136, -0.046],
      [-0.087, 0.077, 0.146, -0.046],
      [-0.067, 0.079, 0.15, -0.046],
      [-0.057, 0.076, 0.148, -0.046],
    ],
    16,
    0.67,
  )
  boot.cut(
    leather,
    [
      [-0.058, 0.075, 0.146, -0.045],
      [-0.045, 0.076, 0.145, -0.046],
      [-0.015, 0.077, 0.141, -0.043],
      [0.008, 0.07, 0.131, -0.036],
      [0.022, 0.069, 0.094, -0.006],
      [0.045, 0.066, 0.081, 0.005],
      [0.096, 0.064, 0.066, 0.004],
      [0.116, 0.061, 0.058, 0.004],
    ],
    16,
    0.82,
  )
  boot.cut(
    dark,
    [
      [-0.056, 0.074, 0.04, -0.156],
      [-0.036, 0.075, 0.042, -0.157],
      [-0.009, 0.069, 0.037, -0.155],
      [0.008, 0.051, 0.021, -0.143],
    ],
    12,
    0.65,
  )
  for (let i = 0; i < 3; i++)
    boot.cord(
      dark,
      0.004,
      [-0.04, 0.012 + i * 0.015, -0.108 + i * 0.013],
      [0, 0.02 + i * 0.015, -0.115 + i * 0.013],
      [0.04, 0.012 + i * 0.015, -0.108 + i * 0.013],
    )
  for (let i = 0; i < 6; i++)
    boot.cut(
      rubber,
      [
        [-0.098, 0.069, 0.015, -0.152 + i * 0.044],
        [-0.09, 0.07, 0.015, -0.152 + i * 0.044],
      ],
      8,
      0.42,
    )
  boot.cut(
    dark,
    [
      [0.068, 0.068, 0.071],
      [0.088, 0.072, 0.077],
      [0.095, 0.071, 0.074],
    ],
    12,
  )
  return { thigh, shin, foot: boot.sew() }
}

function jacket(hips, m) {
  const b = tailor(hips, 'Jacket', 0, 0, 0, m)
  b.cut(
    coat,
    [
      [-0.081, 0.221, 0.154, 0.014, 0, 0.52],
      [-0.079, 0.226, 0.156, 0.014],
      [-0.074, 0.226, 0.154, 0.014],
      [-0.042, 0.219, 0.146, 0.014],
      [-0.018, 0.221, 0.15, 0.011],
      [0.007, 0.215, 0.139, 0.014, 0, 0.74],
      [0.031, 0.218, 0.143, 0.012],
      [0.074, 0.203, 0.131, 0.009],
      [0.092, 0.217, 0.138, 0.006],
      [0.135, 0.198, 0.13, 0, 0, 0.68],
      [0.155, 0.204, 0.137, -0.006],
      [0.19, 0.197, 0.133, -0.006],
      [0.255, 0.204, 0.142, -0.003],
      [0.333, 0.213, 0.148, -0.007],
      [0.41, 0.222, 0.148, -0.009],
      [0.482, 0.24, 0.14, -0.003],
      [0.511, 0.245, 0.132],
      [0.553, 0.229, 0.113],
      [0.59, 0.149, 0.111],
      [0.606, 0.102, 0.096],
    ],
    24,
    0.86,
    0.009,
  )
  b.cord(
    charcoal,
    0.007,
    [0, -0.074, -0.143],
    [0, 0.15, -0.147],
    [0, 0.36, -0.165],
    [0, 0.53, -0.147],
    [0, 0.62, -0.13],
  )
  for (const s of [-1, 1]) {
    b.cord(wax, 0.007, [0.14 * s, 0.041, -0.115], [0.15 * s, 0.123, -0.101], [0.172 * s, 0.184, -0.088])
    b.cord(fold, 0.004, [s * 0.105, 0.576, -0.093], [s * 0.17, 0.49, -0.103], [s * 0.202, 0.404, -0.075])
  }
  // Collar, waterproof yoke and rolled hood sitting above the cross-body strap.
  b.cut(
    wax,
    [
      [0.527, 0.113, 0.113, -0.012],
      [0.564, 0.147, 0.122, -0.012],
      [0.591, 0.147, 0.135, -0.012],
      [0.647, 0.133, 0.123, -0.01],
      [0.659, 0.116, 0.108, -0.009],
    ],
    18,
    0.94,
    0.003,
  )
  b.cut(
    charcoal,
    [
      [0.651, 0.132, 0.122, -0.01],
      [0.663, 0.131, 0.121, -0.01],
      [0.668, 0.126, 0.118, -0.01],
    ],
    18,
  )
  b.cord(wax, 0.004, [-0.178, 0.269, 0.079], [-0.103, 0.288, 0.13], [-0.032, 0.267, 0.153])
  b.cord(fold, 0.003, [0.203, 0.193, 0.018], [0.159, 0.177, 0.105], [0.116, 0.182, 0.128])
  b.cord(wax, 0.005, [0.195, 0.299, 0.048], [0.171, 0.292, 0.089], [0.128, 0.311, 0.117])
  b.cord(fold, 0.003, [-0.192, 0.174, 0.057], [-0.134, 0.129, 0.114], [-0.077, 0.107, 0.144])
  b.cut(
    fold,
    [
      [0.409, 0.119, 0.021, 0.124],
      [0.443, 0.208, 0.06, 0.089],
      [0.479, 0.225, 0.063, 0.078],
      [0.518, 0.205, 0.048, 0.076],
      [0.55, 0.14, 0.026, 0.072],
    ],
    18,
    0.8,
    0.006,
  )
  b.cord(
    charcoal,
    0.004,
    [-0.216, 0.45, 0.071],
    [-0.158, 0.431, 0.129],
    [0, 0.417, 0.149],
    [0.158, 0.431, 0.129],
    [0.216, 0.45, 0.071],
  )
  b.cut(
    sun,
    [
      [0.315, 0.026, 0.032, 0.144],
      [0.339, 0.078, 0.054, 0.136],
      [0.36, 0.1, 0.047, 0.142],
      [0.372, 0.117, 0.052, 0.144],
      [0.42, 0.144, 0.069, 0.131],
      [0.465, 0.155, 0.066, 0.136],
      [0.51, 0.158, 0.067, 0.137],
      [0.55, 0.151, 0.067, 0.137],
      [0.585, 0.13, 0.062, 0.141],
      [0.603, 0.137, 0.058, 0.137],
      [0.636, 0.124, 0.044, 0.126],
    ],
    18,
    0.9,
    0.011,
  )
  b.oval(0x794012, 0, 0.628, 0.134, 0.119, 0.021, 0.054, 16)
  b.cord(
    wax,
    0.004,
    [0, 0.318, 0.171],
    [0, 0.362, 0.19],
    [0, 0.401, 0.203],
    [0, 0.471, 0.208],
    [0, 0.552, 0.21],
    [0, 0.61, 0.186],
  )
  b.cord(
    coat,
    0.012,
    [-0.123, 0.639, 0.099],
    [-0.115, 0.633, 0.169],
    [-0.022, 0.592, 0.192],
    [0.068, 0.604, 0.19],
    [0.123, 0.64, 0.14],
  )
  for (const s of [-1, 1]) {
    b.cord(
      charcoal,
      0.003,
      [0.094 * s, 0.588, -0.112],
      [0.073 * s, 0.553, -0.129],
      [0.078 * s, 0.468, -0.144],
    )
    b.cord(seam, 0.005, [0.078 * s, 0.472, -0.144], [0.077 * s, 0.438, -0.145])
    b.cord(seam, 0.005, [0.114 * s, 0.026, -0.132], [0.149 * s, 0.121, -0.117], [0.169 * s, 0.18, -0.099])
    b.cord(fold, 0.005, [0.113 * s, 0.025, -0.13], [0.15 * s, 0.114, -0.115], [0.165 * s, 0.17, -0.098])
  }
  b.cord(
    dark,
    0.024,
    [-0.181, 0.515, -0.111],
    [-0.21, 0.561, -0.028],
    [-0.198, 0.567, 0.071],
    [-0.185, 0.48, 0.126],
    [-0.123, 0.379, 0.165],
    [-0.02, 0.257, 0.152],
    [0.131, 0.102, 0.127],
  )
  b.cord(
    dark,
    0.023,
    [-0.181, 0.515, -0.111],
    [-0.138, 0.427, -0.139],
    [-0.023, 0.323, -0.165],
    [0.086, 0.224, -0.15],
    [0.191, 0.113, -0.085],
    [0.219, 0.056, 0.046],
  )
  b.cord(
    leather,
    0.004,
    [-0.222, 0.563, -0.032],
    [-0.212, 0.571, 0.081],
    [-0.2, 0.483, 0.14],
    [-0.13, 0.37, 0.186],
    [-0.02, 0.24, 0.173],
    [0.095, 0.126, 0.137],
  )
  b.cord(
    leather,
    0.004,
    [-0.178, 0.561, 0.09],
    [-0.159, 0.48, 0.14],
    [-0.108, 0.397, 0.183],
    [0.008, 0.266, 0.165],
    [0.096, 0.163, 0.144],
  )
  b.cord(brass, 0.007, [-0.095, 0.288, 0.169], [-0.072, 0.308, 0.181], [-0.048, 0.328, 0.171])
  b.cord(brass, 0.007, [-0.111, 0.309, 0.163], [-0.091, 0.329, 0.177], [-0.067, 0.349, 0.177])
  // Soft tool bag with rolled welt, creased flap and two brass studs.
  b.cut(
    dark,
    [
      [-0.067, 0.13, 0.041, 0.191, 0.093],
      [-0.051, 0.15, 0.055, 0.189, 0.093],
      [0.117, 0.15, 0.041, 0.171, 0.093],
      [0.147, 0.138, 0.051, 0.172, 0.093],
    ],
    16,
    0.45,
    0.004,
  )
  b.cut(
    leather,
    [
      [-0.055, 0.128, 0.037, 0.215, 0.092],
      [-0.038, 0.144, 0.043, 0.202, 0.093],
      [-0.021, 0.135, 0.041, 0.212, 0.093],
      [0.085, 0.137, 0.052, 0.197, 0.093],
      [0.136, 0.141, 0.04, 0.192, 0.093],
    ],
    16,
    0.46,
    0.003,
  )
  b.cut(
    dark,
    [
      [0.026, 0.108, 0.024, 0.23, 0.093],
      [0.047, 0.139, 0.032, 0.23, 0.092],
      [0.103, 0.146, 0.035, 0.211, 0.093],
      [0.146, 0.141, 0.047, 0.18, 0.093],
      [0.166, 0.139, 0.038, 0.175, 0.094],
    ],
    16,
    0.45,
    0.004,
  )
  b.cut(
    0x865232,
    [
      [0.035, 0.112, 0.015, 0.25, 0.093],
      [0.053, 0.14, 0.025, 0.244, 0.092],
      [0.094, 0.148, 0.036, 0.227, 0.093],
      [0.137, 0.148, 0.048, 0.199, 0.093],
      [0.164, 0.137, 0.031, 0.189, 0.093],
    ],
    16,
    0.5,
    0.005,
  )
  b.cord(
    0xab7547,
    0.003,
    [-0.043, 0.051, 0.259],
    [-0.01, 0.04, 0.263],
    [0.108, 0.04, 0.268],
    [0.197, 0.04, 0.264],
    [0.231, 0.051, 0.257],
  )
  for (const x of [0.019, 0.17]) {
    b.cut(
      dark,
      [
        [0.004, 0.012, 0.008, 0.247, x],
        [0.016, 0.016, 0.009, 0.255, x],
        [0.052, 0.016, 0.008, 0.269, x],
        [0.096, 0.017, 0.007, 0.264, x],
        [0.149, 0.017, 0.007, 0.239, x],
        [0.168, 0.017, 0.006, 0.209, x],
      ],
      8,
      0.3,
    )
    b.oval(brass, x, 0.024, 0.266, 0.008, 0.008, 0.004)
    b.oval(brass, x, 0.109, 0.274, 0.006, 0.006, 0.004)
  }
  return b.sew()
}

function arm(chest, s, m) {
  const b = tailor(chest, 'Sleeve', s * 0.226, 0.487, -0.001, m)
  b.cut(
    coat,
    [
      [-0.329, 0.057, 0.061],
      [-0.311, 0.076, 0.078],
      [-0.269, 0.086, 0.092],
      [-0.243, 0.074, 0.078, 0, 0, 0.74],
      [-0.225, 0.083, 0.094],
      [-0.169, 0.087, 0.09],
      [-0.095, 0.084, 0.099],
      [-0.036, 0.09, 0.102],
      [0.008, 0.086, 0.098],
      [0.05, 0.074, 0.088],
      [0.076, 0.048, 0.07, 0, -s * 0.014],
      [0.086, 0.024, 0.046, 0, -s * 0.024],
    ],
    14,
    0.94,
    0.006,
  )
  b.cord(
    seam,
    0.004,
    [0.022 * s, 0.062, -0.058],
    [0.076 * s, 0.024, -0.045],
    [0.093 * s, -0.056, -0.02],
    [0.082 * s, -0.175, -0.012],
    [0.078 * s, -0.265, -0.007],
  )
  b.cut(
    wax,
    [
      [-0.269, 0.083, 0.094],
      [-0.252, 0.082, 0.093],
      [-0.224, 0.082, 0.092],
    ],
    12,
  )
  b.cut(
    0xc3bda8,
    [
      [-0.257, 0.082, 0.094],
      [-0.242, 0.084, 0.094],
    ],
    12,
  )
  b.cut(
    charcoal,
    [
      [-0.302, 0.039, 0.037, 0.053],
      [-0.261, 0.066, 0.047, 0.055],
      [-0.218, 0.066, 0.044, 0.051],
      [-0.18, 0.056, 0.03, 0.066],
    ],
    12,
    0.65,
  )
  const upper = b.sew()
  const a = tailor(upper, 'Elbow', 0, -0.301, 0, m)
  a.cut(
    coat,
    [
      [-0.269, 0.062, 0.059],
      [-0.234, 0.069, 0.066],
      [-0.218, 0.063, 0.071, 0, 0, 0.69],
      [-0.2, 0.073, 0.075],
      [-0.167, 0.07, 0.072],
      [-0.14, 0.073, 0.07, 0, 0, 0.85],
      [-0.124, 0.077, 0.082],
      [-0.068, 0.077, 0.083],
      [-0.049, 0.079, 0.071],
      [-0.024, 0.084, 0.085],
      [0.025, 0.071, 0.079],
    ],
    12,
    0.92,
    0.005,
  )
  a.cut(
    seam,
    [
      [-0.28, 0.051, 0.049],
      [-0.252, 0.054, 0.058],
      [-0.244, 0.053, 0.051],
    ],
    12,
  )
  a.cut(
    wax,
    [
      [-0.258, 0.061, 0.067],
      [-0.244, 0.067, 0.067],
      [-0.225, 0.069, 0.065],
    ],
    12,
  )
  a.cut(
    charcoal,
    [
      [-0.421, 0.028, 0.026, -0.045],
      [-0.399, 0.04, 0.05, -0.035],
      [-0.359, 0.041, 0.059, -0.014],
      [-0.307, 0.037, 0.048],
      [-0.27, 0.039, 0.045],
    ],
    10,
  )
  a.oval(knee, -s * 0.03, -0.335, -0.042, 0.024, 0.054, 0.025)
  a.cord(fold, 0.004, [0.077 * s, -0.059, -0.014], [0.073 * s, -0.147, 0], [0.067 * s, -0.231, 0])
  for (let k = 0; k < 4; k++)
    a.oval(knee, s * 0.017, -0.39 + 0.015 * Math.abs(k - 1.7), -0.074 + k * 0.024, 0.027, 0.039, 0.014)
  const forearm = a.sew()
  return { upper, forearm }
}

function face(j, m) {
  const b = tailor(j, 'Head', 0, 0.601, -0.02, m)
  b.cut(
    skin,
    [
      [-0.052, 0.065, 0.066],
      [0.051, 0.067, 0.064],
      [0.113, 0.069, 0.071],
    ],
    12,
  )
  b.cut(
    skin,
    [
      [0.036, 0.042, 0.054, -0.043],
      [0.062, 0.07, 0.082, -0.026],
      [0.106, 0.082, 0.096, -0.016],
      [0.137, 0.083, 0.099, -0.016],
      [0.152, 0.08, 0.097, -0.013],
      [0.173, 0.085, 0.098, -0.013],
      [0.212, 0.084, 0.091, -0.008],
      [0.236, 0.066, 0.068, -0.003],
    ],
    16,
  )
  for (const s of [-1, 1]) {
    b.oval(skin, 0.085 * s, 0.115, 0.003, 0.018, 0.034, 0.022)
    b.oval(0xd5c4aa, 0.035 * s, 0.139, -0.104, 0.015, 0.005, 0.006)
    b.oval(hair, 0.032 * s, 0.138, -0.109, 0.006, 0.006, 0.005)
    b.oval(0x885039, 0.036 * s, 0.133, -0.104, 0.017, 0.002, 0.006)
    b.cord(hair, 0.004, [0.016 * s, 0.151, -0.114], [0.038 * s, 0.157, -0.108], [0.058 * s, 0.153, -0.088])
  }
  b.oval(skin, 0, 0.127, -0.112, 0.011, 0.029, 0.012)
  b.oval(skin, 0, 0.109, -0.12, 0.016, 0.013, 0.013)
  b.cut(
    0x634132,
    [
      [0.029, 0.036, 0.049, -0.05],
      [0.04, 0.054, 0.077, -0.036],
      [0.058, 0.075, 0.09, -0.028],
      [0.088, 0.083, 0.086, -0.022],
      [0.093, 0.082, 0.08, -0.021],
    ],
    16,
    0.88,
  )
  b.oval(0x68442d, 0, 0.093, -0.112, 0.034, 0.007, 0.01)
  b.oval(0x693c30, 0, 0.082, -0.116, 0.032, 0.004, 0.006)
  for (const s of [-1, 1]) {
    b.oval(0x432d24, 0.076 * s, 0.104, -0.041, 0.012, 0.044, 0.018)
    b.oval(hair, 0.081 * s, 0.157, -0.022, 0.012, 0.042, 0.026)
    b.oval(0x815341, 0.094 * s, 0.116, 0.002, 0.009, 0.023, 0.015)
  }
  b.cut(
    hair,
    [
      [0.052, 0.057, 0.032, 0.052],
      [0.066, 0.077, 0.038, 0.052],
      [0.103, 0.084, 0.041, 0.059],
      [0.143, 0.091, 0.065, 0.037],
      [0.18, 0.098, 0.103, 0.005],
      [0.207, 0.105, 0.111, 0.002],
      [0.234, 0.094, 0.1, 0.002],
      [0.255, 0.067, 0.085, 0.003],
      [0.268, 0.038, 0.061, 0.003],
    ],
    20,
  )
  for (let i = 0; i < 38; i++) {
    const a = 2.4 * i,
      r = Math.sqrt(i / 38),
      fy = Math.sqrt(1 - r * r)
    const x = r * Math.sin(a) * 0.087,
      z = 0.098 * r * Math.cos(a)
    const y = 0.202 + 0.055 * fy + 0.008 * Math.sin(i * 3)
    const shade = [hair, 0x36261d, 0x291e18, 0x422f23][i % 4]
    b.cut(
      shade,
      [
        [y - 0.022, 0.022, 0.03, z + 0.016, x],
        [y, 0.023, 0.034, z, x],
        [y + 0.017, 0.019, 0.023, z - 0.009, x + 0.005],
        [y + 0.021, 0.009, 0.02, z - 0.014, x + 0.012],
      ],
      9,
    )
  }
  for (let i = 0; i < 30; i++) {
    const a = 2.4 * i,
      r = Math.sqrt(i / 30),
      fy = Math.sqrt(1 - r * r)
    const x = r * Math.sin(a) * 0.078,
      z = 0.094 * r * Math.cos(a)
    const y = 0.209 + 0.055 * fy + 0.006 * Math.sin(i * 3)
    b.cord(
      i % 3 === 0 ? 0x231914 : 0x493125,
      0.003,
      [x, y, z + 0.03],
      [x + 0.013, y + 0.01, z - 0.012],
      [x + 0.016, y, z - 0.026],
    )
  }
  for (let i = 0; i < 17; i++) {
    const a = (i / 16) * 2.9 - 1.45
    b.oval(
      i % 3 === 0 ? 0x36251b : hair,
      0.08 * Math.sin(a),
      0.111 + 0.016 * Math.sin(i * 4),
      0.072 * Math.cos(a) + 0.008,
      0.014,
      0.042,
      0.019,
    )
  }

  return b.sew()
}

export function makeRay() {
  const m = fabric()
  const root = new T.Group()
  root.name = 'Ray'
  const h = tailor(root, 'Pelvis', 0, 0.952, 0, m)
  h.oval(denim, 0, -0.022, 0.011, 0.197, 0.104, 0.113, 16)
  const hips = h.sew()
  const chest = jacket(hips, m)
  chest.scale.x = 0.935
  const head = face(chest, m)
  const limbs = [-1, 1].map((s) => ({ s, ...leg(hips, s, m), ...arm(chest, s, m) }))
  // Phase follows distance so the feet stop when Ray hits a wall.
  let phase = 0,
    previous = 0,
    last = 0,
    crouch = 0
  function update({ time = 0, speed = 0, step = 0, air = false, inspect = false, strafe = 0 } = {}) {
    const pace = Math.hypot(speed, strafe)
    const sprint = T.MathUtils.smoothstep(pace, 1.75, 5.8)
    const weight = !air && inspect ? 1 : 0
    crouch = air || time <= last ? weight : T.MathUtils.damp(crouch, weight, 15, time - last)
    last = time
    const moving = air ? 0 : (1 - crouch) * T.MathUtils.smoothstep(pace, 0, 1.6)
    const stride = 1.48 + 1.67 * sprint
    const stance = 0.47 - 0.25 * sprint
    phase = (phase + Math.abs(step - previous) / stride) % 1
    previous = step
    const rhythm = phase * 2 * Math.PI
    const sway = Math.cos(rhythm) * moving
    const breath = Math.sin(time * 2.7)
    const contact = Math.cos(rhythm + Math.PI * (0.5 - stance))
    hips.position.y =
      0.946 + 0.003 * breath - crouch * 0.31 - moving * (0.084 + 0.008 * sprint) * contact ** 2
    hips.position.z = 0.087 * crouch
    chest.rotation.set(
      -0.031 - 0.15 * sprint * moving - 0.46 * crouch - (air ? 0.19 : 0),
      -0.117 * sway,
      0.026 * sway,
    )
    head.rotation.y =
      (1 - moving) * (0.145 * Math.sin(time * 0.7) + 0.081 * Math.sin(time * 1.63)) + 0.091 * sway
    head.rotation.x = 0.021 * breath - 0.16 * crouch + 0.08 * sprint
    for (const { s, thigh, shin, foot, upper, forearm } of limbs) {
      const f = (phase + (s > 0 ? 0.5 : 0)) % 1
      const recovery = Math.max(0, (f - stance) / (1 - stance))
      const ground = f < stance ? f / stance - 0.5 : 0.5 * Math.cos(Math.PI * recovery)
      const lift = Math.sin(recovery * Math.PI)
      const strideZ = stride * stance * ground * moving
      const forward = (strideZ * speed) / Math.max(0.01, pace) - 0.018
      const z = air ? s * 0.24 : T.MathUtils.lerp(forward, s * 0.167 - 0.098, crouch)
      const tilt = -lift * (0.29 + 0.6 * sprint) * moving
      const footHeight = 0.099 + lift * (0.101 + 0.241 * sprint) * moving + (air ? (s > 0 ? 0.28 : 0.122) : 0)
      const height = hips.position.y - footHeight
      // Solve thigh and shin angles to plant the boot at the desired height.
      const d = T.MathUtils.clamp(Math.hypot(height, z), 0.01, 0.854)
      const hip = Math.acos((d * d + 0.431 ** 2 - 0.423 ** 2) / (2 * d * 0.431)) - Math.atan2(z, height)
      const knee = -Math.acos((d * d - 0.431 ** 2 - 0.423 ** 2) / (2 * 0.431 * 0.423))
      thigh.rotation.x = hip
      thigh.rotation.z = s * (0.038 + 0.13 * crouch) + (strideZ * strafe) / Math.max(0.01, pace)
      shin.rotation.x = knee
      foot.rotation.x = tilt - hip - knee
      foot.rotation.y = -s * 0.093
      foot.rotation.z = -thigh.rotation.z
      const armSwing = air ? s * 0.54 : s * sway * (speed < 0 ? -1 : 1) * (0.27 + 0.33 * sprint)
      upper.rotation.z = s * (0.125 + 0.075 * moving + 0.082 * crouch + (air ? 0.45 : 0))
      upper.rotation.x = -0.13 - 0.36 * sprint * moving + armSwing + 0.59 * crouch
      forearm.rotation.x = 0.292 + 0.65 * moving * sprint + armSwing * 0.19 + 0.16 * crouch
    }
  }
  update()
  return { root, update }
}
