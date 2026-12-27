import * as T from './lib/three.module.min.js'
import { places, roads, offset, distance } from './sites.js'

export function batch(scene) {
  const data = new Map(),
    obj = new T.Object3D()
  const shapes = {
    box: new T.BoxGeometry(),
    crown: new T.IcosahedronGeometry(1, 0),
    cone: new T.ConeGeometry(1, 1, 7),
  }
  function put(col, x, y, z, w, h, d, yaw = 0, shape = 'box', pitch = 0) {
    if (!data.has(shape)) data.set(shape, [])
    obj.position.set(x, y, z)
    obj.rotation.set(pitch, yaw, 0, 'YXZ')
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    data.get(shape).push([obj.matrix.clone(), new T.Color(col)])
  }
  function build(shadow = true) {
    for (const [key, items] of data) {
      const mesh = new T.InstancedMesh(
        shapes[key],
        new T.MeshStandardMaterial({ roughness: 0.92 }),
        items.length,
      )
      items.forEach(([mat, c], i) => {
        mesh.setMatrixAt(i, mat)
        mesh.setColorAt(i, c)
      })
      mesh.receiveShadow = true
      mesh.castShadow = shadow
      scene.add(mesh)
    }
    data.clear()
  }
  return { put, build }
}

function treeMap(rand) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  c.translate(74, 146)
  c.scale(0.71, 0.71)
  c.fillStyle = '#504631'
  c.beginPath()
  c.moveTo(238, 512)
  c.lineTo(253, 95)
  c.lineTo(266, 512)
  c.fill()
  function branch(x, y, angle, len, width) {
    const nx = x + Math.sin(angle) * len,
      ny = y - Math.cos(angle) * len
    c.strokeStyle = '#493924'
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(nx, ny)
    c.stroke()
    if (width > 2) {
      branch(nx, ny, angle - 0.2 - rand() * 0.55, len * 0.76, width * 0.62)
      branch(nx, ny, angle + 0.18 + rand() * 0.6, len * 0.7, width * 0.66)
      branch(nx, ny, angle * 0.9, len * 0.7, width * 0.54)
    } else {
      for (let i = 0; i < 80; i++) {
        const a = rand() * 6.28,
          dist = Math.sqrt(rand()) * 36
        const px = nx + Math.cos(a) * dist,
          py = ny + Math.sin(a) * dist
        const light = (512 - py) * 0.076 + rand() * 18 - 8
        c.fillStyle = 'hsl(' + (78 + rand() * 20) + ' 43% ' + light + '%)'
        c.fillRect(px, py, 2 + rand() * 8, 3 + rand() * 6)
      }
    }
  }
  for (let i = -3; i <= 3; i++) branch(253, 343 + rand() * 37, i * 0.42, 82 + rand() * 43, 12)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
export function countryside(scene, random, blocks) {
  const { put, build } = batch(scene)
  const segments = []
  for (const route of roads) {
    for (let j = 1; j < route.length; j++) {
      const [x, z] = route[j - 1],
        [x2, z2] = route[j]
      const len = Math.hypot(x2 - x, z2 - z),
        rot = Math.atan2(x2 - x, z2 - z)
      const p = { x: (x + x2) / 2, z: (z + z2) / 2 }
      segments.push([p, rot, len])
      put(0x706f65, p.x, 0.0, p.z, 10, 0.03, len + 1, rot)
      put(0x4d5152, p.x, 0.017, p.z, 8.6, 0.02, len + 0.9, rot)
      for (const side of [-4, 4]) {
        const v = offset(p, side, 0, rot)
        put(0xe4c25f, v.x, 0.029, v.z, 0.09, 0.006, len, rot)
      }
      for (let i = -len / 2 + 3; i < len / 2 - 3; i += 8) {
        const v = offset(p, 0, i, rot)
        put(0xfaf3dc, v.x, 0.03, v.z, 0.12, 0.005, 3.8, rot)
      }
    }
  }
  const protectedAreas = [
    [0, -15, 180, 112],
    [110, 56, 112, 118],
    [-92, 90, 178, 132],
    [-214, 461, 645, 338],
    [-265, 1410, 159, 109],
    [-1130, 1760, 198, 188],
    [-542, 968, 157, 92],
    [2220, 920, 248, 200],
    [2150, 1275, 350, 189],
  ]
  function clear(x, z) {
    if (x < -1435) return false
    if (protectedAreas.some(([a, b, w, d]) => Math.abs(x - a) < w / 2 && Math.abs(z - b) < d / 2))
      return false
    for (const [p, rot, len] of segments) {
      if (Math.abs(x - p.x) > len / 2 + 15 || Math.abs(z - p.z) > len / 2 + 15) continue
      const q = offset({ x: 0, z: 0 }, x - p.x, z - p.z, -rot)
      if (Math.abs(q.x) < 13 && Math.abs(q.z) < len / 2 + 12) return false
    }
    return true
  }
  const trees = []
  function tree(x, z, h = 8 + random() * 8) {
    trees.push({ x, z, h })
  }
  const seedColors = [0x658032, 0x718743, 0x7d913a, 0x9ba24f, 0x66833c, 0x7b9442, 0xa59959]
  const fieldMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
  const vertices = [],
    colors = []
  const rows = []
  for (let i = 0; i <= 22; i++) {
    const row = []
    for (let j = 0; j <= 36; j++) {
      row.push({ x: -2100 + j * 145 + random() * 87, z: -890 + i * 160 + random() * 75 })
    }
    rows.push(row)
  }
  for (let i = 1; i < rows.length; i++) {
    for (let j = 1; j < rows[i].length; j++) {
      const a = rows[i][j],
        b = rows[i - 1][j],
        c = rows[i][j - 1],
        d = rows[i - 1][j - 1]
      const tint = new T.Color(seedColors[Math.floor(random() * seedColors.length)])
      for (const p of [d, c, b, b, c, a]) {
        vertices.push(p.x, -0.012, p.z)
        colors.push(tint.r, tint.g, tint.b)
      }
      for (const p of [b, c]) {
        const len = distance(a, p),
          yaw = Math.atan2(p.x - a.x, p.z - a.z)
        for (let k = 0; k < len; k += 10) {
          const x = a.x + (p.x - a.x) * (k / len),
            z = a.z + (p.z - a.z) * (k / len)
          if (!clear(x, z)) continue
          put(random() < 0.5 ? 0x405e25 : 0x365325, x, 0.7, z, 2.4, 1.3 + random() * 0.85, 10.6, yaw)
          if (random() < 0.16) tree(x, z)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  fieldMat.transparent = true
  fieldMat.opacity = 0.36
  fieldMat.depthWrite = false
  const fields = new T.Mesh(geo, fieldMat)
  fields.receiveShadow = true
  scene.add(fields)
  build(false)
  function cottage(x, z, yaw) {
    blocks.push({ x, z, w: 11, d: 9 })
    put(0xfff1d9, x, 1.7, z, 12, 3.4, 7, yaw)
    const p = { x, z }
    for (const s of [-1, 1]) {
      const roof = offset(p, 0, s * 1.9, yaw)
      put(0x393e47, roof.x, 4.19, roof.z, 12.65, 0.23, 4.45, yaw, 'box', s * 0.49)
      const chimney = offset(p, s * 4.9, 0, yaw)
      put(0xf2e5d3, chimney.x, 5, chimney.z, 0.86, 2.3, 0.94, yaw)
      put(0x9e5135, chimney.x, 6.25, chimney.z, 0.44, 0.47, 0.44, yaw)
      const door = offset(p, 0, s * 3.54, yaw)
      put(0x813a2a, door.x, 1.08, door.z, 1.15, 2.16, 0.11, yaw)
      for (const d of [-4.6, -2.25, 2.25, 4.6]) {
        const window = offset(p, d, s * 3.53, yaw)
        put(0x3c535f, window.x, 1.8, window.z, 1.23, 1.48, 0.1, yaw)
        put(0xf4eee1, window.x, 1.8, window.z, 0.1, 1.5, 0.15, yaw)
      }
    }
    tree(x + 9, z - 2, 10)
  }
  for (let i = 0; i < 206; i++) {
    const x = random() * 3900 - 1490,
      z = random() * 2520 - 390
    if (clear(x, z)) cottage(x, z, random() * 2)
  }
  for (const [x, z] of [
    [137, 24],
    [148, 42],
    [164, 24],
    [125, -26],
    [-294, 1386],
    [-241, 1393],
    [-195, 1428],
    [-565, 955],
    [-583, 939],
    [-576, 976],
    [-488, 970],
    [-464, 920],
    [-233, 1374],
  ]) {
    cottage(x, z, 0)
  }
  for (let i = 0; i < 18; i++) tree(-157 + i * 7.7, 30 + random() * 3, 11 + random() * 6)
  for (let i = 0; i < 11; i++) tree(106 + random() * 9, 12 + i * 4.2)
  for (let i = 0; i < 21; i++) tree(-330 + i * 6, 1442 + random() * 3)
  for (let i = 0; i < 21; i++) tree(-600 + i * 5, 421 + random() * 112, 9)
  for (let i = 0; i < 20; i++) tree(-330 + i * 13, 304 + random() * 23)
  for (let i = 0; i < 20; i++) {
    put(0x797771, 103, 0.5, 10 + i * 1.6, 0.62, 1.15, 1.54)
    put(0x565749, 103, 1.18, 10 + i * 1.6, 0.8, 0.29, 1.51)
  }
  for (let i = 0; i < 7; i++) put(0x89837a, 4 + i, 0.68, 9, 0.81, 1 + random() * 2, 0.77, 0.23)
  for (let i = 0; i < 15; i++) {
    put(0x264834, 52 + i * 7, 1.8, -39, 2.4, 3.6, 3)
    tree(52 + i * 7, -39, 14)
  }
  build()
  const mat = new T.MeshStandardMaterial({
    map: treeMap(random),
    alphaTest: 0.47,
    roughness: 1,
    side: T.DoubleSide,
  })
  const treeMesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, trees.length * 2)
  const obj = new T.Object3D()
  trees.forEach(({ x, z, h }, i) => {
    for (let j = 0; j < 2; j++) {
      obj.position.set(x, h * 0.48, z)
      obj.rotation.y = i * 3.6 + (j * Math.PI) / 2
      obj.scale.set(h * (0.84 + random() * 0.25), h, 1)
      obj.updateMatrix()
      treeMesh.setMatrixAt(2 * i + j, obj.matrix)
      treeMesh.setColorAt(
        2 * i + j,
        new T.Color().setRGB(0.76 + random() * 0.4, 0.74 + random() * 0.45, 0.68 + random() * 0.4),
      )
    }
  })
  treeMesh.castShadow = treeMesh.receiveShadow = true
  scene.add(treeMesh)
}

export function quays(scene, random, blocks) {
  const { put, build } = batch(scene)
  const box = (c, x, y, z, w, h, d) => put(c, 2150 + x, y, 1275 + z, w, h, d)
  box(0x83827b, 0, 0.012, 39, 650, 0.072, 103)
  box(0x366273, 0, 0.055, 48, 650, 0.019, 67)
  for (let i = 0; i < 690; i++)
    box(0x65949d, random() * 630 - 315, 0.067, 16 + random() * 64, random() * 9, 0.005, 0.14)
  for (const z of [14, 82]) {
    box(0x625e55, 0, 0.27, z, 638, 0.51, 1.04)
    box(0xaca898, 0, 0.57, z, 638, 0.14, 1.15)
    for (let i = -16; i < 17; i++) {
      box(0x283435, i * 18, 2.52, z - 1, 0.12, 5.1, 0.12)
      box(0x35312c, i * 18, 5.22, z - 1, 0.56, 0.11, 0.56)
      box(0xffefd0, i * 18, 5, z - 1, 0.38, 0.48, 0.38)
    }
  }
  for (const x of [-96, 94, 260]) {
    box(0x9b9483, x, 0.83, 48, 15, 1.3, 70)
    for (const s of [-1, 1]) box(0x665f4e, x + s * 7, 1.83, 48, 0.56, 1, 69)
    for (const z of [21, 44, 74]) box(0x716757, x, 0.36, z, 17, 0.6, 3)
  }
  function terrace(x, z, front) {
    const h = 10 + Math.floor(random() * 4) * 3
    const pal = [0x86544b, 0x985139, 0xbe906c, 0x8f6957, 0xb7a990]
    box(pal[Math.floor(random() * pal.length)], x, h / 2, z, 12, h, 12)
    box(0x5e5c55, x, h, z, 12.4, 0.51, 12.8)
    for (let y = 1.8; y < h; y += 3) {
      for (let i = -4.5; i < 5; i += 3) {
        box(0xedd8b0, x + i, y, z + 6 * front, 1.85, 2.3, 0.19)
        box(0x394751, x + i, y, z + 6.11 * front, 1.5, 2, 0.15)
      }
    }
  }
  for (let i = -23; i < 24; i++) {
    terrace(i * 12, 98, -1)
    if (Math.abs(i) > 8) terrace(i * 12, -18, 1)
  }
  for (let i = 0; i < 7; i++) {
    const x = -19 + i * 16
    box(0x2d3136, x, 0.7, -2, 11, 0.47, 2.6)
    box(i % 2 ? 0x173b4f : 0xf2eee3, x, 2.2, -2, 8, 2.53, 2.51)
    box([0x287a5b, 0xad352e, 0xdaa739][i % 3], x - 5.7, 1.86, -2, 2.56, 2.55, 2.5)
    box(0x294457, x - 6.02, 2.23, -2, 2.08, 0.96, 2.56)
    box(0xffdd9d, x - 7, 0.85, -2, 0.05, 0.22, 2.49)
    for (const dx of [-5.7, 2.7, 3.8]) put(0x191c20, 2150 + x + dx, 0.51, 1273, 0.57, 0.53, 1.37, 0, 'crown')
    blocks.push({ x: 2150 + x - 1, z: 1273, w: 13, d: 2.6 })
  }
  for (let i = 0; i < 6; i++) {
    box(0x555d64, 10 + i * 2.35, 1.6, -9, 0.12, 3, 0.12)
    box(0x2d4652, 10.8 + i * 2.35, 1.44, -9, 1.9, 2.75, 0.12)
  }
  box(0xb7c5c6, 16, 3.14, -8, 15, 0.22, 3.1)
  build()
}
