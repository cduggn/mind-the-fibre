import { passenger, scale, tip } from './sim.js'
import { distance } from './sites.js'

const rubber = '#172024',
  steel = '#536268',
  rim = '#b7c1bd',
  white = '#f6f1db',
  amber = '#ffb120'
const glass = '#203942',
  light = '#9cc2c5',
  red = '#ee492d',
  shade = '#07101060'
const sides = [-1, 1]

// Local +y points to the rear of each machine. All dimensions are metres.
export function drawFleet(c, g) {
  function box(fill, x, y, w, h, r = 0) {
    c.fillStyle = fill
    if (!r) return c.fillRect(x - w / 2, y - h / 2, w, h)
    c.beginPath()
    c.roundRect(x - w / 2, y - h / 2, w, h, r)
    c.fill()
  }
  function oval(fill, x, y, rx, ry = rx) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    c.fillStyle = fill
    c.fill()
  }
  function shape(fill, ...points) {
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.closePath()
    c.fillStyle = fill
    c.fill()
  }
  function line(color, w, x, y, u, v) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  function shadow(w, h) {
    box(shade, 0.13, 0.15, w + 0.16, h + 0.08, 0.28)
  }
  function wheels(x, y, h, w = 0.32) {
    for (const s of sides) {
      const u = x * s
      box(rubber, u, y, w, h, 0.085)
      const spacing = h / 7
      for (let i = -3; i <= 3; i++)
        line('#364043', 0.04, u - w * 0.38, y + i * spacing, u + w * 0.38, y + i * spacing - 0.052)
    }
  }
  function cab(x, y, w, h, body) {
    box(rubber, x, y, w, h, 0.11)
    box(glass, x, y, w - 0.09, h - 0.075, 0.095)
    box(light, x, y - h * 0.39, w * 0.82, h * 0.078, 0.03)
    shape(
      '#61939f',
      x - w * 0.38,
      y - h * 0.43,
      x - w * 0.09,
      y - h * 0.43,
      x - w * 0.3,
      y + h * 0.32,
      x - w * 0.38,
      y + h * 0.33,
    )
    box(body, x, y + 0.04, w * 0.83, h * 0.59, 0.06)
    box('#ffffff49', x, y - h * 0.21, w * 0.72, 0.035)
    box(shade, x, y + h * 0.32, w * 0.82, 0.046)
  }
  function digger(a) {
    const size = scale(g)
    c.scale(size, size)
    shadow(1.84, 2.52)
    box(steel, 0, 0, 1.3, 1.42, 0.12)
    const crawl = (((g.time * a.speed) % 0.18) + 0.18) % 0.18
    for (const s of sides) {
      box(rubber, s * 0.73, 0, 0.39, 2.49, 0.12)
      for (let i = 0; i < 13; i++) box('#485054', s * 0.73, -1.15 + i * 0.18 + crawl, 0.356, 0.072, 0.014)
    }
    box(steel, 0, -1.31, 1.85, 0.19, 0.035)
    box(rim, 0, -1.39, 1.84, 0.045)
    c.rotate(g.loaded ? 0 : -g.swing)
    box('#79430b', 0, 0.23, 1.64, 1.97, 0.28)
    box(amber, 0, 0.19, 1.6, 1.92, 0.25)
    box('#c9770f', 0, 0.88, 1.52, 0.38, 0.13)
    for (let i = 0; i < 7; i++) box(rubber, 0.23 + i * 0.067, 0.79, 0.036, 0.25)
    cab(-0.29, 0.015, 1.06, 1.6, amber)
    box('#d48314', -0.29, 0.046, 0.68, 0.59, 0.049)
    box(glass, -0.29, 0.027, 0.61, 0.52, 0.039)
    box('#5a777d', -0.29, -0.168, 0.52, 0.059)
    oval(steel, 0.63, 0.54, 0.088)
    oval(rubber, 0.63, 0.54, 0.049)
    oval(rubber, -0.66, 0.61, 0.103)
    oval(Math.sin(g.time * 7) > 0 ? '#ffe481' : '#ed7211', -0.66, 0.61, 0.074)
    // Keep the cutting edge on the simulation contact point at every slew angle.
    const reach = g.loaded ? 2.05 : Math.sqrt(Math.max(0, (distance(a, tip(g)) / size) ** 2 - 0.44 ** 2))
    const elbow = reach * 0.57 + 0.12,
      lift = g.loaded ? 0.25 : g.lift
    c.translate(0.44, 0)
    line(shade, 0.34, 0.12, 0.17, 0.12 + lift * 0.39, -reach + 0.19)
    line(rubber, 0.33, 0, 0.08, 0, -reach + 0.26)
    line('#d38611', 0.26, 0, 0.09, 0, -reach + 0.23)
    line(amber, 0.192, -0.027, 0.07, -0.027, -reach + 0.23)
    line(rim, 0.055, 0.118, -0.12, 0.118, -elbow)
    line(steel, 0.084, 0.118, -0.12, 0.118, -elbow * 0.59)
    line(rim, 0.05, -0.147, -elbow, -0.147, -reach + 0.23)
    line(steel, 0.078, -0.147, -elbow, -0.147, -elbow - (reach - elbow) * 0.55)
    for (const y of [0, -elbow, -reach + 0.21]) {
      oval('#985c10', 0, y, 0.178)
      oval(amber, 0, y, 0.145)
      oval(steel, 0, y, 0.083)
      oval(rim, -0.015, y - 0.015, 0.035)
    }
    c.translate(0, -reach)
    const w = { blade: 2.2, flail: 1.04, ditch: 0.36, grader: 1.2, grab: 0.91 }[g.tool] || 0.55
    const h = 0.46 - 0.16 * g.curl
    box(shade, 0.12 + lift * 0.4, 0.11 + lift * 0.22, w, 0.42, 0.073)
    if (g.tool === 'blade' || g.tool === 'flail') {
      box(g.tool === 'blade' ? amber : red, 0, 0.04, w, 0.36, 0.069)
      box(steel, 0, -0.116, w, 0.092)
      for (const s of sides) box(rubber, s * w * 0.42, 0.068, 0.094, 0.28)
    } else if (g.tool === 'grab') {
      for (const s of sides) line(steel, 0.127, s * 0.074, 0.187, s * (0.42 - 0.27 * g.curl), -0.18)
      if (g.carrying) box(g.job?.id === 'protest' ? red : '#67422d', 0, -0.14, 0.33, 1.74)
    } else {
      box(steel, 0, h * 0.23, w, h, 0.045)
      box(rubber, 0, 0.012, w * 0.83, h * 0.55, 0.028)
      if (g.soil || g.time - g.loadedAt < 0.6) oval('#9c6640', 0, 0, w * 0.39, 0.117)
      if (g.tool === 'bucket') for (let i = -2; i <= 2; i++) box(rim, i * 0.107, -0.131, 0.046, 0.116)
    }
  }
  function road(k) {
    const bus = k === 'bus',
      van = k === 'ice'
    const w = bus ? 2.27 : 1.86,
      h = bus ? 7.63 : 4.7
    const paint = bus ? '#14754b' : van ? white : g.save.truck ? '#26456a' : '#28689a'
    shadow(w, h)
    for (const s of sides) wheels(w * 0.46, s * h * 0.32, 0.81)
    box(rubber, 0, 0, w, h, 0.224)
    box(paint, 0, 0, w - 0.07, h - 0.21, 0.189)
    for (const s of sides) {
      box('#fff9b0', s * w * 0.342, -h * 0.476, 0.36, 0.136, 0.04)
      box(red, s * w * 0.366, h * 0.475, 0.254, 0.118)
      box(rubber, s * w * 0.515, -h * 0.212, 0.237, 0.17, 0.054)
    }
    if (bus) {
      cab(0, -2.62, 2.15, 1.94, '#258456')
      box(red, 0, 0.04, 2.16, 5.63)
      box(white, 0, 0.05, 1.96, 5.64)
      for (const y of [-1, 0.6, 2]) box(rim, 0, y, 1.27, 0.77, 0.1)
      for (let i = 0; i < 9; i++) box(steel, 0, 1.74 + i * 0.062, 1.05, 0.023)
    } else {
      cab(0, 0.01, 1.77, 1.96, paint)
      box('#ffffff29', 0, -1.58, 1.34, 0.9, 0.13)
      if (van) {
        box(red, 0, 0.92, 1.98, 2.86, 0.098)
        box(white, 0, 0.92, 1.85, 2.68, 0.083)
        oval('#edac47', 0, 0.88, 0.404)
        oval('#fff5d5', 0, 0.84, 0.327)
        line('#63402b', 0.093, 0.096, 0.798, 0.27, 0.68)
      } else {
        box(rubber, 0, 1.53, 1.53, 1.16, 0.061)
        for (let i = -4; i <= 4; i++) box(steel, i * 0.148, 1.51, 0.055, 0.983)
      }
    }
  }
  function tractor() {
    shadow(2.42, 4.52)
    wheels(1.03, 1.09, 1.82, 0.61)
    wheels(0.936, -1.39, 1.21, 0.426)
    box('#386638', 0, -0.106, 1.34, 4.15, 0.26)
    box('#74a23f', 0, -1.28, 1.13, 1.65, 0.18)
    box(steel, 0, -2.13, 1.1, 0.25)
    for (const s of sides) box('#e4e6d9', s * 1.03, 1.08, 0.65, 1.13, 0.14)
    cab(0, 0.14, 1.78, 1.99, white)
    oval(amber, -0.69, 0.67, 0.117)
  }
  function trailer() {
    if (g.loaded) c.scale(scale(g), scale(g))
    for (const s of sides) line(steel, 0.147, 0, -3.35, 0.93 * s, -1.68)
    shadow(2.1, 3.8)
    box(steel, 0, 0, 2.16, 3.82, 0.073)
    for (let i = -4; i <= 4; i++) box(i % 2 ? '#966940' : '#ae8055', i * 0.223, 0, 0.212, 3.61)
    for (const y of [-0.35, 0.46]) wheels(1.103, y, 0.682, 0.24)
    for (const s of sides) {
      box(rim, s * 1.068, 0.064, 0.272, 1.66, 0.08)
      box(steel, s * 0.69, 1.82, 0.51, 0.31)
      box(red, s * 0.923, 1.9, 0.186, 0.098)
    }
  }
  function plane(k) {
    const jet = k === 'jet',
      accent = jet ? '#148484' : red
    if (jet) c.scale(3.2, 4.1)
    for (const s of sides) {
      shape(white, 0, -1.52, 5 * s, jet ? 0.73 : -1.37, 5.14 * s, jet ? 1.39 : -0.53, 0, 0.36)
      box(accent, s * 4.97, jet ? 1 : -0.925, 0.225, jet ? 0.68 : 0.92)
      shape(white, 0, 2.23, s * 1.97, 3.2, s * 1.97, 3.63, 0, 3.52)
      if (jet) box(accent, s * 1.75, -0.81, 0.67, 0.86, 0.129)
    }
    oval(white, 0, 0, jet ? 0.57 : 0.52, 4.1)
    box(glass, 0, jet ? -3.36 : -0.713, jet ? 0.713 : 0.856, jet ? 0.228 : 1.26, 0.162)
    box(accent, 0, 2.96, 0.208, 1.95, 0.083)
    if (!jet) {
      box(accent, 0, -3.46, 0.57, 0.831, 0.174)
      box(steel, 0, -3.93, 2.27 * Math.abs(Math.cos(g.time * 28)) + 0.21, 0.084)
    }
  }
  function walk(a) {
    const gait = Math.sin((a.step || 0) * 3.76) * Math.min(1, Math.abs(a.speed) * 0.63)
    oval(shade, 0.086, 0.093, 0.376, 0.274)
    for (const s of sides) {
      oval('#63402d', s * 0.127, s * gait * 0.241, 0.103, 0.155)
      oval('#d48a19', s * 0.272, -s * gait * 0.148, 0.095, 0.152)
      oval(rubber, s * 0.28, -s * gait * 0.163 - 0.096, 0.07)
    }
    oval(amber, 0, 0, 0.291, 0.211)
    box('#724531', 0.109, 0.162, 0.241, 0.124, 0.03)
    line('#493122', 0.052, -0.191, -0.103, 0.142, 0.159)
    oval('#e3ab77', 0, -0.132, 0.128, 0.139)
    oval('#37291f', 0, -0.067, 0.157, 0.15)
  }
  function collie(a) {
    oval(shade, 0.076, 0.057, 0.23, 0.493)
    const wag = Math.sin(g.time * (g.called ? 12 : 6)) * 0.15
    line(rubber, 0.09, 0, 0.219, wag, 0.559)
    line(white, 0.081, wag, 0.559, wag * 1.21, 0.687)
    for (const s of sides) {
      const trot = s * Math.sin(a.step * 5.2) * 0.107
      oval(white, 0.119 * s, 0.226 + trot, 0.059, 0.089)
      oval(white, 0.124 * s, -0.21 - trot, 0.059, 0.09)
    }
    oval(rubber, 0, 0.066, 0.193, 0.326)
    oval(white, 0, -0.168, 0.182, 0.137)
    oval(rubber, 0, -0.32, 0.154, 0.149)
    for (const s of sides) shape(rubber, s * 0.089, -0.333, s * 0.194, -0.41, s * 0.144, -0.203)
    oval(white, 0, -0.407, 0.066, 0.124)
    oval(rubber, 0, -0.507, 0.05, 0.037)
  }
  function draw(k, a) {
    if (!a) return
    c.save()
    c.translate(a.x, a.z)
    c.rotate(-a.yaw)
    if (k === 'digger') digger(a)
    else if (k === 'trailer') trailer()
    else if (k === 'tractor') tractor()
    else if (k === 'plane' || k === 'jet') plane(k)
    else if (k === 'foot') walk(a)
    else if (k === 'dog') collie(a)
    else road(k)
    c.restore()
  }
  c.save()
  c.lineCap = 'round'
  const landing = g.phase === 'landing' || g.cutscene > 0
  if (!landing) {
    for (const k of ['trailer', 'bus', 'pickup', 'tractor', 'ice']) draw(k, g.actors[k])
    if (g.active !== 'plane') draw('dog', g.dog)
    if (g.active !== 'plane') draw('plane', g.actors.plane)
  }
  draw('digger', g.actors.digger)
  if (g.active === 'foot') draw('foot', g.actors.foot)
  if (g.job?.id === 'snow' && (landing || !g.pay)) draw('jet', passenger(g))
  if (g.active === 'plane') draw('plane', g.actors.plane)
  c.restore()
}
