import * as T from './lib/three.module.min.js'
import { distance, places } from './sites.js'
import { makeVehicle } from './machinery.js'

export const rival = { x: 94, z: 12 }

// The two pitches are too far apart to see simultaneously. Keep one set of strips and runners.
function match(scene) {
  const pitch = new T.Group()
  pitch.name = 'Football'
  scene.add(pitch)
  const players = []
  const lanes = [
    [-64, 0],
    [-52, -17],
    [-52, 1],
    [-51, 17],
    [-32, -25],
    [-31, -14],
    [-33, 12],
    [-28, 27],
    [-18.7, -28.3],
    [-12, 6],
    [-1, 31.8],
    [13, -16],
    [17, 11],
    [39, -8],
    [40, 20],
  ]
  for (const team of [0, 1]) {
    for (const [i, [x, z]] of lanes.entries()) {
      players.push({
        team,
        x0: team ? -x : x,
        z0: team ? -z : z,
        keeper: i === 0,
        phase: players.length * 1.76,
      })
    }
  }
  // Pose limbs in the runner's local frame, then upload one mesh per part shape.
  const fabric = new T.MeshStandardMaterial({ roughness: 0.88 })
  function instances(geom, name, count) {
    const mesh = new T.InstancedMesh(geom, fabric, players.length * count)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    pitch.add(mesh)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return mesh
  }
  const shirts = instances(new T.CylinderGeometry(1, 0.84, 1, 10), 'Jerseys', 1)
  const limbs = instances(new T.CylinderGeometry(0.91, 1, 1, 7), 'Kits', 15)
  const faces = instances(new T.IcosahedronGeometry(1, 0), 'Features', 4)
  const oval = instances(new T.SphereGeometry(1, 8, 6), 'Heads, hands and boots', 6)
  const pose = new T.Object3D(),
    part = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    delta = new T.Vector3(),
    tint = new T.Color()
  let dressed = false
  function draw(batch, c, x, y, z, w, h, d) {
    part.position.set(x, y, z)
    part.scale.set(w, h, d)
    part.updateMatrix()
    part.matrix.premultiply(pose.matrix)
    if (!dressed) batch.setColorAt(batch.count, tint.set(c))
    batch.setMatrixAt(batch.count++, part.matrix)
    part.quaternion.identity()
  }
  function link(c, r, x, y, z, X, Y, Z) {
    delta.set(X - x, Y - y, Z - z)
    const len = delta.length()
    part.quaternion.setFromUnitVectors(up, delta.normalize())
    draw(limbs, c, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, r, len + 0.018, r)
  }
  function runner(p, i, t) {
    const home = p.team === 0
    const shirt = p.keeper ? (home ? 0xeed039 : 0xf05717) : home ? 0x00824a : 0x42afff
    const band = home ? 0xe32838 : 0x11285e
    const shorts = home ? 0xffffff : 0x142455
    const skin = [0xd78e58, 0xffc7a6, 0xe9a073, 0x985e3c, 0xecac7c][i % 5]
    const hair = [0x302117, 0x753a12, 0xcb9655, 0x241811][i % 4]
    const phase = t * (p.keeper ? 6 : 8.3) + p.phase
    const step = p.keeper ? 0.36 : 1
    const hip = 0.913 + 0.028 * Math.cos(2 * phase) * step
    const shoulder = hip + 0.53
    pose.position.set(p.x, 0, p.z)
    pose.rotation.y = p.yaw
    pose.updateMatrix()
    part.rotation.x = 0.12
    draw(shirts, shirt, 0, hip + 0.308, 0.043, 0.221, 0.505, 0.144)
    draw(limbs, band, 0, hip + 0.431, 0.061, 0.219, 0.098, 0.15)
    draw(limbs, shorts, 0, hip + 0.006, 0, 0.187, 0.134, 0.138)
    draw(limbs, skin, 0, shoulder + 0.062, 0.088, 0.067, 0.117, 0.069)
    draw(oval, skin, 0, shoulder + 0.21, 0.097, 0.113, 0.154, 0.128)
    draw(oval, hair, 0, shoulder + 0.296, 0.064, 0.117, 0.086, 0.132)
    draw(faces, skin, 0, shoulder + 0.198, 0.22, 0.022, 0.031, 0.026)
    draw(faces, hair, 0, shoulder + 0.151, 0.21, 0.03, 0.008, 0.009)
    for (const s of [-1, 1]) {
      draw(faces, 0x231e21, 0.043 * s, shoulder + 0.235, 0.209, 0.013, 0.012, 0.01)
      const x = s * 0.104,
        swing = s * Math.cos(phase) * step
      const ankleY = 0.09 + Math.max(0, -s * Math.sin(phase)) * 0.193 * step
      const ankleZ = swing * 0.277
      const dy = hip - ankleY
      const bend = Math.sqrt(Math.max(0, 0.438 ** 2 / (dy * dy + ankleZ * ankleZ) - 0.25))
      const kneeY = (hip + ankleY) / 2 + ankleZ * bend
      const kneeZ = ankleZ * 0.5 + dy * bend
      link(shorts, 0.103, x, hip, 0, x, hip * 0.44 + kneeY * 0.56, kneeZ * 0.56)
      link(skin, 0.078, x, (hip + kneeY) / 2, kneeZ * 0.5, x, kneeY, kneeZ)
      link(shirt, 0.063, x, kneeY, kneeZ, x, ankleY, ankleZ)
      draw(oval, i % 3 === 0 ? 0xfd582b : 0x221f23, x, ankleY - 0.026, ankleZ + 0.057, 0.076, 0.065, 0.143)
      const elbowY = shoulder - 0.28 + 0.034 * swing * swing,
        elbowZ = 0.062 - swing * 0.2
      link(shirt, 0.087, s * 0.175, shoulder, 0.072, s * 0.23, shoulder - 0.141, 0.068 - swing * 0.105)
      link(skin, 0.056, s * 0.23, shoulder - 0.14, 0.068 - swing * 0.101, s * 0.271, elbowY, elbowZ)
      const handY = elbowY - 0.031 - swing * 0.148,
        handZ = elbowZ + 0.242
      link(skin, 0.048, s * 0.271, elbowY, elbowZ, s * 0.193, handY, handZ)
      draw(oval, skin, s * 0.193, handY, handZ, 0.059, 0.067, 0.07)
      if (s > 0) p.hand.set(0.116, handY + 0.087, handZ + 0.064).applyMatrix4(pose.matrix)
    }
  }
  // The far defender intercepts, bringing the next attack back up the opposite wing.
  const attacks = [8, 11, 13, 17, 20, 23, 26, 28, 1, 5]
  const ball = new T.Mesh(
    new T.SphereGeometry(0.119, 16, 12),
    new T.MeshStandardMaterial({ color: 0xffffff }),
  )
  ball.name = 'Football in play'
  ball.castShadow = true
  pitch.add(ball)
  const seam = new T.Mesh(
    new T.TorusGeometry(0.117, 0.006, 5, 20),
    new T.MeshStandardMaterial({ color: 0x26415d }),
  )
  ball.add(seam)
  let previousPlay = -1
  const release = new T.Vector3()
  for (const p of players) p.hand = new T.Vector3()
  return (g) => {
    const a = g.actors[g.active]
    const home = a.x > 1000 ? places.croke : places.gaa
    pitch.visible = distance(a, home) < (g.active === 'plane' ? 280 : 188)
    if (!pitch.visible) return
    pitch.position.set(home.x, 0.075, home.z)
    const t = g.time
    const play = t / 2.95
    const index = Math.floor(play) % attacks.length
    const carrier = players[attacks[index]],
      receiver = players[attacks[(index + 1) % attacks.length]]
    const flight = Math.max(0, (play % 1) - 0.38) / 0.62
    const obstacles = Object.entries(g.actors).filter(
      ([kind, machine]) =>
        (kind !== 'foot' || g.active === 'foot') && !(machine.y > 6) && distance(machine, home) < 100,
    )
    // Keep the excavator's full reach clear when several vehicles are parked together.
    obstacles.sort(([kind], [other]) => Number(kind === 'digger') - Number(other === 'digger'))
    shirts.count = limbs.count = oval.count = faces.count = 0
    players.forEach((p, i) => {
      const stride = p.keeper ? 0.45 : 1
      const clock = 0.59 * t + p.phase
      p.x = p.x0 + Math.sin(clock) * 4 * stride
      p.z = p.z0 + Math.cos(clock) * 2.1 * stride
      p.yaw = Math.atan2(4 * Math.cos(clock), -2.1 * Math.sin(clock))
      // A runner gives the working plant room, even if Ray turns onto the pitch.
      for (const [kind, machine] of obstacles) {
        const safe = kind === 'foot' ? 2 : kind === 'digger' ? 8 : kind === 'bus' ? 6 : 4.5
        const dx = home.x + p.x - machine.x,
          dz = home.z + p.z - machine.z
        const d = Math.hypot(dx, dz)
        if (d < safe) {
          p.x += d ? dx * (safe / d - 1) : safe
          p.z += d ? dz * (safe / d - 1) : 0
        }
      }
      runner(p, i, t)
    })
    if (previousPlay !== index || !flight) {
      release.copy(carrier.hand)
      previousPlay = index
    }
    ball.position.lerpVectors(release, receiver.hand, flight)
    ball.position.y += 0.5 * 9.81 * (2.95 * 0.62) ** 2 * flight * (1 - flight)
    ball.rotation.set(t * 3, t * 5, t)
    for (const mesh of [shirts, limbs, oval, faces]) mesh.instanceMatrix.needsUpdate = true
    dressed = true
  }
}

function contractor(scene) {
  const lot = new T.Group()
  lot.name = 'Pat Pending'
  lot.position.set(rival.x, 0.07, rival.z)
  scene.add(lot)
  const { root, update } = makeVehicle('digger', 1)
  lot.add(root)
  const paint = new T.Color(0xe3451f)
  // Each vehicle bakes fresh vertex colours. Leave shared material and Ray's paint alone.
  root.traverse((m) => {
    const tint = m.geometry?.attributes.color
    for (let i = 0; i < (tint?.count || 0); i++) {
      if (tint.getX(i) > 0.91 && tint.getY(i) < 0.52 && tint.getY(i) > 0.28 && tint.getZ(i) < 0.05)
        tint.setXYZ(i, paint.r, paint.g, paint.b)
    }
  })
  const post = new T.BoxGeometry(0.115, 2.24, 0.115),
    wood = new T.MeshStandardMaterial({ color: 0x9c6a37 })
  const sign = new T.Group()
  sign.position.set(-0.6, 0, 4)
  sign.rotation.y = -1.47
  lot.add(sign)
  for (const s of [-1, 1]) {
    const p = new T.Mesh(post, wood)
    p.position.set(1.47 * s, 1.12, -0.1)
    sign.add(p)
  }
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas')
    c.width = 768
    c.height = 240
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#242832'
    ctx.fillRect(0, 0, 768, 240)
    ctx.fillStyle = '#e44413'
    ctx.fillRect(0, 0, 768, 82)
    ctx.fillStyle = 'white'
    ctx.textAlign = 'center'
    ctx.font = 'bold 59px Arial'
    ctx.fillText('PAT  PENDING', 384, 65)
    ctx.font = '900 86px Arial'
    ctx.fillText('PENDING PLANT', 384, 194, 734)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const panel = new T.Mesh(new T.BoxGeometry(4.1, 1.28, 0.1), new T.MeshStandardMaterial({ map }))
    panel.position.y = 1.86
    sign.add(panel)
  }
  const bank = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), wood, 34)
  const rock = new T.Object3D()
  for (let i = 0; i < 34; i++) {
    rock.position.set(Math.sin(2 * i) * 0.56, 0, -3.3 - (i % 6) * 0.26)
    rock.scale.set(0.4 + 0.3 * Math.cos(i), 0.48 + 0.38 * Math.cos(3 * i), 0.57)
    rock.rotation.x = i
    rock.updateMatrix()
    bank.setMatrixAt(i, rock.matrix)
  }
  bank.castShadow = bank.receiveShadow = true
  lot.add(bank)
  return (g) => {
    const a = g.actors[g.active]
    lot.visible = distance(a, rival) < 200
    if (!lot.visible) return
    const t = g.time * 1.14
    root.rotation.y = 0.23 * Math.sin(t)
    update({
      reach: 0.55 + 0.36 * Math.sin(t),
      lift: 0.4 - 0.37 * Math.cos(t),
      curl: 0.5 - 0.5 * Math.sin(t),
      load: Math.sin(t) < 0,
    })
  }
}
export function activity(scene) {
  const play = match(scene)
  const scrape = contractor(scene)
  return (g) => {
    play(g)
    scrape(g)
  }
}
