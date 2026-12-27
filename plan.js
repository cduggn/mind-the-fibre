import { driver, ready, target, tip, passenger, scale } from './sim.js'
import { places, point, roads, jobs, offset, distance, forward } from './sites.js'
import { drawFleet } from './plan-sprites.js'

// Lightweight footprints are kept independent of the 3D files so this view
// can also start when a browser fails to download the Three.js bundle.
export function footprints() {
  const areas = []
  function add(site, x, z, w, d, id, label) {
    const p = places[site]
    areas.push({ ...offset(p, x, z, p.yaw), w, d, id, label })
  }
  add('yard', 0, -19, 40, 18, 'yard-shed', 'Ray’s workshop')
  add('town', 50, -25, 13, 20)
  for (let i = 0; i < 10; i++)
    add('town', -55 + 9.85 * i, -20.3 - 0.34 * (i % 2), 9.82, 10, 'shop-' + i, 'Main Street shop')
  add('gaa', 0, -48.3, 52, 9.3, 'gaa-stand', 'Sarsfields stand')
  add('gaa', 48, -54, 24, 10, 'gaa-clubhouse', 'Sarsfields clubhouse')
  add('airport', -9, -90.5, 74, 23)
  add('airport', 41, -84, 8, 8)
  add('airport', -72, -92, 28, 21, 'airport-hangar', 'Hangar 01')
  add('airport', 75, -92, 28, 21, 'airport-garage', 'Fire station')
  add('knock', -12, -44, 45, 38)
  add('knock', 32, -37, 13, 20)
  add('croke', 0, -62.5, 150, 33, 'croke-cusack-stand', 'Cusack Stand')
  add('croke', 0, 62.5, 150, 33, 'croke-hogan-stand', 'Hogan Stand')
  add('croke', -88.5, 4, 23, 82, 'croke-hill-16', 'Hill 16')
  add('croke', 93.5, 0, 33, 90, 'croke-canal-end', 'Canal End')
  add('dublin', 0, -39, 118, 35)
  for (let i = 0; i < 8; i++)
    add(
      'dublin',
      (i < 4 ? -1 : 1) * (67 + (i % 4) * 9.3),
      -28,
      9.3,
      19,
      'quay-' + (i + 1),
      'Quay house ' + (i + 1),
    )
  return areas
}

export function createPlan(canvas, plan) {
  const c = canvas.getContext('2d', { alpha: false })
  if (!c) throw Error('The browser could not open a drawing surface. Close unused tabs and reload the game.')
  const blocks = footprints()
  let matrix
  const tau = 2 * Math.PI
  function resize(quality) {
    const area = { eco: 1280 * 720, auto: 1920 * 1080, ultra: 2560 * 1440 }[quality]
    const ratio = Math.min(devicePixelRatio, Math.sqrt(area / (innerWidth * innerHeight)))
    canvas.width = Math.round(innerWidth * ratio)
    canvas.height = Math.round(innerHeight * ratio)
  }
  function sync(g) {
    g.blocks = blocks
    resize(g.save.quality)
  }
  function destination(x, y) {
    const p = matrix
      .inverse()
      .transformPoint({ x: (x * canvas.width) / innerWidth, y: (y * canvas.height) / innerHeight })
    return { x: p.x, z: p.y }
  }
  function project(p) {
    const q = matrix.transformPoint({ x: p.x, y: p.z })
    return { x: (2 * q.x) / canvas.width - 1, y: 1 - (2 * q.y) / canvas.height, z: 0 }
  }
  function rect(col, x, z, w, d) {
    c.fillStyle = col
    c.fillRect(x - w / 2, z - d / 2, w, d)
  }
  function disc(col, x, z, r) {
    c.fillStyle = col
    c.beginPath()
    c.arc(x, z, r, 0, tau)
    c.fill()
  }
  function ring(col, x, z, r, t) {
    c.beginPath()
    c.arc(x, z, r, 0, tau)
    c.strokeStyle = col
    c.lineWidth = t
    c.stroke()
  }
  function line(col, w, points) {
    c.beginPath()
    for (const [x, z] of points) c.lineTo(x, z)
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke()
  }
  function label(text, x, z, size, col = '#fff8e4') {
    c.font = 'bold ' + size + 'px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = col
    c.fillText(text, x, z)
  }
  function tree(x, z, r) {
    disc('#1b2d2880', x + r * 0.41, z + r * 0.5, r)
    disc('#2a5235', x, z, r)
    for (let i = 0; i < 8; i++)
      disc(
        ['#436f40', '#5a7d3f', '#699247'][i % 3],
        x + r * (0.55 * Math.cos(i * 2.7) - 0.1),
        z + r * (0.49 * Math.sin(i * 2.7) - 0.15),
        r * (0.55 - i * 0.024),
      )
    disc('#8ea44b', x - 0.22 * r, z - 0.32 * r, 0.32 * r)
  }
  const grain = document.createElement('canvas')
  grain.width = grain.height = 512
  const pen = grain.getContext('2d')
  for (let i = 0; i < 23000; i++) {
    pen.fillStyle = i % 2 ? '#f7f2ce20' : '#12262724'
    pen.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, Math.random() * 5)
  }
  const grit = c.createPattern(grain, 'repeat')
  grit.setTransform(new DOMMatrix().scale(0.055))
  function pitch(g, x, z) {
    c.save()
    c.translate(x, z)
    rect('#345d38', 0, 0, 146, 88)
    for (let i = 0; i < 16; i++) rect(i % 2 ? '#599847' : '#659e50', -63.75 + i * 8.5, 0, 8.52, 82)
    const white = '#f5fbdbdf'
    c.lineWidth = 0.12
    c.strokeStyle = white
    c.strokeRect(-68, -41, 136, 82)
    for (const side of [-1, 1]) {
      for (const m of [3, 23, 47, 55]) rect(white, side * m, 0, 0.1, 82)
      c.strokeRect(side * 68, -9, -side * 13, 18)
      c.strokeRect(side * 68, -6, -side * 4.5, 12)
      rect('#ffffff65', side * 69, 0, 2, 6)
      for (const z of [-3.1, 3.1]) disc(white, side * 68, z, 0.26)
      for (let i = 0; i < 15; i++) {
        const px = side * (i * 4.37 + 3 * Math.sin(g.time * 0.54 + i))
        const pz = 33 * Math.sin(i * 2.56 + g.time * 0.19 + side * 0.4)
        if (distance({ x: x + px, z: z + pz }, driver(g)) < 5) continue
        disc('#14291980', px + 0.17, pz + 0.21, 0.41)
        disc(side < 0 ? '#006341' : '#47aaef', px, pz, 0.38)
        disc('#d6a177', px, pz, 0.22)
      }
    }
    disc('#fff', 21 * Math.cos(g.time * 0.64), 31 * Math.sin(g.time * 0.64), 0.25)
    c.restore()
  }
  function terrain(g, a, r) {
    const winter = g.job?.id === 'snow'
    const near = (p, margin = 0) => distance(p, a) < r + margin
    c.fillStyle = winter ? '#c6d6df' : '#789748'
    c.fillRect(a.x - r, a.z - r, 2 * r, 2 * r)
    for (let i = Math.floor((a.x - r) / 57); i <= (a.x + r) / 57; i++) {
      for (let j = Math.floor((a.z - r) / 49); j <= (a.z + r) / 49; j++) {
        if ((i + j) % 2) rect('#153c2917', i * 57 + 28.5, j * 49 + 24.5, 57, 49)
        if (r < 330) tree(i * 57, j * 49, 2.4)
      }
    }
    for (const way of roads) {
      line('#403e30', 8.9, way)
      line('#646964', 8.2, way)
      c.setLineDash([2.6, 4])
      line('#fff5be', 0.13, way)
      c.setLineDash([])
    }
    const yard = places.yard
    if (near(yard, 50)) {
      rect('#a59a80', yard.x, yard.z, 42, 18)
      for (let n = 0; n < 7; n++) rect('#ebe4c2', yard.x - 18 + n * 3.1, yard.z - 5.8, 0.12, 5.6)
      for (let n = 0; n < 15; n++) tree(yard.x - 22, yard.z - 11 + 1.3 * n, 1.3)
    }
    for (const p of [places.gaa, places.croke]) if (near(p, 106)) pitch(g, p.x, p.z)
    const runway = places.airport
    if (near(runway, 280)) {
      c.save()
      c.translate(runway.x, runway.z)
      c.rotate(-runway.yaw)
      rect('#989896', 0, -48, 193, 65)
      rect('#545d64', 0, 0, 440, 32)
      for (const s of [-1, 1]) {
        rect('#fbf3d9', 0, s * 15, 440, 0.17)
        for (let n = -218; n < 220; n += 7) disc('#f8df78', n, s * 15.65, 0.18)
        for (let n = -6; n <= 6; n++) rect('#eeeeec', s * 211, n * 1.94, 12, 1)
      }
      for (let n = -192; n < 200; n += 14) rect('#ffffffdc', n, 0, 6, 0.22)
      if (winter) rect('#e4f0f27c', 0, 0, 440, 32)
      c.restore()
    }
    if (near(places.dublin, 175)) {
      rect('#aaa59b', 2150, 1275, 225, 40)
      rect('#4e615f', 2150, 1275, 225, 9)
      rect('#376f7c', 2150, 1302, 225, 30)
    }
    if (a.x - r < -1460) {
      const curve = (z) => 2 * Math.sin(z * 0.28) + 1.4 * Math.cos(z * 0.44)
      for (const [shore, col] of [
        [-1469, '#b3a56e'],
        [-1472, '#d7c8a4'],
        [-1481, '#afa78b'],
        [-1484, '#449599'],
        [-1487, '#286378'],
        [-1492, '#1e445b'],
      ]) {
        c.fillStyle = col
        c.beginPath()
        c.moveTo(a.x - r, a.z - r)
        for (let i = 0; i <= 100; i++) {
          const z = a.z - r + (2 * r * i) / 100
          c.lineTo(shore + curve(z) + 0.28 * Math.sin(1.7 * z + shore), z)
        }
        c.lineTo(a.x - r, a.z + r)
        c.fill()
      }
      for (let i = 0; i < 120; i++) {
        const z = 280 + i * 0.5
        const n = Math.sin(i * 17.82 + Math.sin(i * 81)) * Math.cos(i * 13.4)
        if (i % 5 === 0) tree(-1467 + curve(z) + 2.4 * n, z, 0.56 + Math.abs(n) * 1.1)
        disc(i % 2 ? '#736c5c' : '#8c8d78', -1476 + curve(z) + 6.6 * n, z, 0.09 + 0.49 * Math.abs(n))
      }
      for (let i = 0; i < 3; i++)
        line(
          '#ffffff85',
          0.14,
          Array.from({ length: 101 }, (_, j) => {
            const z = a.z - r + (2 * r * j) / 100
            return [
              -1484 -
                i * 2.7 +
                curve(z) +
                0.49 * Math.sin(z * 0.7 + g.time + i * 1.6) +
                0.14 * Math.sin(z * 3 + g.time),
              z,
            ]
          }),
        )
      c.save()
      c.translate(-1491, 297)
      for (let i = 0; i < 18; i++)
        disc(
          i % 2 ? '#394453' : '#4b5360',
          Math.sin(i * 3.1) * 6.5,
          Math.cos(i * 1.5) * 3.1,
          1.63 + Math.sin(i),
        )
      disc('#78934a', 0, 0, 3.8)
      rect('#f0e2bf', 1.8, -1.7, 2.1, 1.1)
      disc('#243d51', 0, 0, 1.95)
      disc('#e9ebd8', 0, 0, 1.72)
      disc('#de5233', 0, 0, 1.22)
      if (g.night) {
        c.rotate(g.time * 0.54)
        const beam = c.createLinearGradient(0, 0, 62, 0)
        beam.addColorStop(0, '#fff5b9b0')
        beam.addColorStop(1, '#fff5b900')
        c.fillStyle = beam
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(62, -5)
        c.lineTo(62, 5)
        c.fill()
      }
      disc('#fff59f', 0, 0, 0.8 + Math.sin(g.time * 2) * 0.24)
      c.restore()
    }
    for (const b of blocks) {
      if (!near(b, b.w + b.d)) continue
      const { x, z, w, d } = b
      if (g.damage[b.id] != null) {
        rect('#8f826e', x, z, w, d)
        for (let n = 0; n < 46; n++)
          rect(
            n % 2 ? '#555250' : '#bcb6a8',
            x + Math.sin(n * 2) * w * 0.45,
            z + Math.cos(n * 13) * d * 0.39,
            1.7,
            0.76,
          )
        continue
      }
      rect('#182b2977', x + 0.8, z + 0.92, w, d)
      rect('#263033', x, z, w, d)
      rect('#738790', x, z, w - 0.3, d - 0.3)
      rect('#51656b', x, z + d * 0.24, w - 0.32, d * 0.48)
      for (let i = -w / 2 + 0.5; i < w / 2; i += 0.51) rect('#23323b4a', x + i, z, 0.055, d - 0.42)
      rect('#9fa9aa', x, z, w, 0.16)
      if (b.label && w > 13) label(b.label, x, z + 1.55, Math.min(w / 14, 1.64))
    }
    if (r < 120) {
      c.globalAlpha = 0.6
      rect(grit, a.x, a.z, 2 * r, 2 * r)
      c.globalAlpha = 1
    }
  }
  function sections(g, j) {
    const id = j.id
    for (let i = 0; i < j.n; i++) {
      const p = point(j, i)
      const done = g.job ? i < g.done : j.id in g.save.best
      c.save()
      c.translate(p.x, p.z)
      c.rotate(-j.yaw)
      if (!done && i === g.done) c.scale(1 - g.progress * 0.65, 1 - g.progress * 0.65)
      if (j.tool === 'grab') {
        if (!done && g.carrying && i === g.done) {
          c.restore()
          continue
        }
        if (done) c.translate(3.3, 0)
        if (id === 'storm') {
          rect('#512e1a', 0, 0, 4, 0.78)
          rect('#ac7240', 0, -0.1, 4, 0.43)
          for (const s of [-1, 1]) rect('#efd8a4', s * 1.95, -0.05, 0.12, 0.58)
        } else if (id === 'cones') {
          rect('#20262c', 0, 0, 0.7, 0.7)
          disc('#fa6327', 0, 0, 0.31)
          disc('#ffffff', 0, 0, 0.2)
          disc('#fa6327', 0, 0, 0.12)
        } else {
          rect('#eff1df', 0, 0, 2.1, 0.58)
          for (const s of [-1, 0, 1]) rect('#ef4a2d', 0.73 * s, 0, 0.4, 0.58)
        }
      } else if (id === 'clear' || id === 'hedge') {
        rect('#8c7147', 0, 0, 2.55, j.step + 0.1)
        if (!done) {
          for (let m = 0; m < 8; m++) tree(0.74 * Math.cos(m * 3.4), 0.84 * Math.sin(m * 1.8), 0.64)
        }
      } else if (id === 'shelter') {
        disc(done ? '#623820' : '#f1cb62', 0, 0, 0.58)
        disc(done ? '#302318' : '#e88627', 0, 0, 0.38)
      } else if (id === 'drain') {
        rect(done ? '#805139' : '#c3ba68', 0, 0, 1.1, j.step + 0.03)
        if (done) rect('#473528', 0, 0, 0.62, j.step + 0.03)
      } else if (id === 'snow') {
        if (done) rect('#49535a', 0, 0, 4.1, j.step + 0.04)
        for (let n = 0; n < 12; n++)
          disc(
            n % 2 ? '#e1eaf2' : '#fff',
            Math.sin(n * 2.7) * (done ? 3.9 : 1.75),
            Math.cos(n * 4) * 2,
            done ? 0.56 : 1.03,
          )
      } else {
        rect(done ? (id === 'pitch' ? '#81b447' : '#65676b') : '#977854', 0, 0, 4.16, j.step + 0.04)
        for (let n = 0; n < 22; n++)
          disc('#2b271d2d', Math.sin(n * 3.7) * 1.8, Math.cos(n * 2) * j.step * 0.42, done ? 0.035 : 0.22)
      }
      if (!done)
        for (const side of [-1, 1]) {
          rect('#eeb469', side * 1.7, -j.step * 0.42, 0.14, 0.24)
          disc('#ff4923', side * 1.7, -j.step * 0.42, 0.09)
        }
      c.restore()
    }
  }
  function holding(g) {
    const el = document.getElementById('hold')
    let feed = el.querySelector('canvas')
    if (!feed) {
      el.style.cssText =
        'top:76px;right:2vw;width:min(34vw,220px);aspect-ratio:1.82;pointer-events:none;overflow:hidden'
      feed = document.createElement('canvas')
      feed.width = 400
      feed.height = 220
      feed.style.cssText = 'display:block;width:100%;height:100%'
      el.prepend(feed)
    }
    const ctx = feed.getContext('2d')
    const a = passenger(g)
    ctx.fillStyle = '#254054'
    ctx.fillRect(0, 0, 400, 220)
    ctx.strokeStyle = '#e7e8d77d'
    ctx.beginPath()
    ctx.ellipse(200, 111, 148, 74, 0, 0, tau)
    ctx.stroke()
    ctx.fillStyle = '#d5dad3'
    ctx.fillRect(74, 108, 252, 6)
    ctx.save()
    ctx.translate(200 + (a.x - places.airport.x) * 0.75, 111 + (a.z - places.airport.z + 21) * 0.45)
    ctx.rotate(-a.yaw - Math.PI / 2)
    ctx.fillStyle = '#ffcb34'
    ctx.font = '44px Arial'
    ctx.fillText('✈', -17, 14)
    ctx.restore()
  }
  function render(g) {
    const landing = g.phase === 'landing' || g.cutscene > 0
    const a = landing ? passenger(g) : driver(g)
    const flying = g.active === 'plane'
    const look = g.look?.x || 0
    const rotation = landing ? 0 : g.camera === 2 ? 0 : a.yaw + look
    const shore = g.active === 'foot' && a.x < -1440
    const centre = landing ? a : forward(a, rotation, flying ? 6 : shore ? 10 : 1.95)
    const span = landing
      ? 80 + 2 * a.y
      : flying
        ? 47 + a.y * 2.9
        : g.active === 'foot'
          ? shore
            ? 51
            : 16
          : 22 * scale(g)
    const magnify = g.camera === 0 && g.active !== 'foot' ? g.lens || 1 : 1 / (g.zoom || 1)
    const unit =
      (Math.min(canvas.width, canvas.height) * magnify) / (span * [1, 1.55, 2.75][landing ? 0 : g.camera])
    const radius = (Math.hypot(canvas.width, canvas.height) * 0.51) / unit
    c.setTransform(1, 0, 0, 1, canvas.width / 2, canvas.height * (landing ? 0.5 : 0.53))
    c.scale(unit, unit)
    c.rotate(rotation)
    c.translate(-centre.x, -centre.z)
    matrix = c.getTransform()
    terrain(g, centre, radius * 1.1)
    if (g.job) sections(g, g.job)
    else for (const j of jobs) if (distance(centre, j.origin) < radius + 65 && j.id !== 'snow') sections(g, j)
    for (const p of g.cuts) {
      disc('#a2784c', p.x, p.z, p.radius)
      disc(p.level < 0 ? '#523628' : '#c8935b', p.x + 0.04, p.z - 0.04, p.radius * 0.78)
      disc(p.level < 0 ? '#281d19' : '#a97346', p.x, p.z + 0.09, p.radius * 0.6)
    }
    if (g.night) {
      rect('#0e1e4d8c', centre.x, centre.z, 2.2 * radius, 2.2 * radius)
    }
    if (g.lights && !landing) {
      const glow = c.createRadialGradient(a.x, a.z, 0.5, a.x, a.z, 7)
      glow.addColorStop(0, '#ffecaf68')
      glow.addColorStop(1, '#ffedb000')
      disc(glow, a.x, a.z, 7)
    }
    drawFleet(c, g)
    if (g.carrying) {
      const h = tip(g)
      rect('#e49039', h.x, h.z, 1.5, 0.57)
    }
    if (g.job?.id === 'snow' && !g.pay && !landing && !flying) holding(g)
    if (landing) return
    if (g.walkTo) ring('#f8df85', g.walkTo.x, g.walkTo.z, 0.38, 0.07)
    const p = target(g)
    if (p) {
      const col = ready(g) ? '#73ff93' : '#ffc42d'
      const r = 1.17 + 0.05 * Math.sin(5 * g.time)
      ring('#101921b3', p.x, p.z, r, 0.23)
      ring(col, p.x, p.z, r, 0.116)
      if (g.progress > 0) {
        c.beginPath()
        c.arc(p.x, p.z, r + 0.22, -Math.PI / 2, tau * g.progress - Math.PI / 2)
        c.lineWidth = 0.14
        c.stroke()
      }
    }
  }
  return { sync, resize, render, plan, destination, project }
}
