import { places, roads, jobs, offset, distance } from './sites.js'
import { driver } from './sim.js'
const drawRoads = (c, width) => {
  for (const [color, factor] of [
    ['#152c30', 1.8],
    ['#cad1b6', 1],
  ]) {
    c.strokeStyle = color
    c.lineWidth = width * factor
    c.beginPath()
    for (const path of roads) path.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)))
    c.stroke()
  }
}
function terrain(c, width) {
  c.fillStyle = '#294a42'
  c.fillRect(-2400, -900, 5900, 4100)
  c.strokeStyle = '#395f50'
  c.lineWidth = width * 0.28
  for (let i = 0; i < 34; i++) {
    c.beginPath()
    c.moveTo(-2100 + 150 * i, -900)
    c.lineTo(-2390 + 150 * i, 2600)
    c.stroke()
    c.beginPath()
    c.moveTo(-2200, -860 + i * 105)
    c.lineTo(3100, -680 + i * 105)
    c.stroke()
  }
  drawRoads(c, width)
  for (const p of Object.values(places)) {
    c.save()
    c.translate(p.x, p.z)
    c.rotate(-(p.yaw || 0))
    if (p.model === 'airport') {
      c.fillStyle = '#a1acae'
      c.fillRect(-220, -16, 440, 32)
      c.fillRect(-90, -98, 180, 51)
    } else if (p.model === 'gaa' || p.model === 'croke') {
      c.fillStyle = '#60955e'
      c.fillRect(-68, -41, 136, 82)
      c.strokeStyle = '#d3dfb2'
      c.strokeRect(-68, -41, 136, 82)
    } else {
      c.fillStyle = '#c2b89e'
      for (let i = -3; i < 4; i++) c.fillRect(15 * i, -20, 12, 10)
    }
    c.restore()
  }
}
export function mini(canvas, g) {
  const c = canvas.getContext('2d')
  const a = driver(g),
    ratio = g.active === 'plane' ? 0.23 : 0.89
  c.save()
  c.translate(138, 138)
  c.scale(ratio, ratio)
  c.translate(-a.x, -a.z)
  terrain(c, 5 / ratio)
  c.fillStyle = '#ffcb34'
  for (const j of jobs) {
    c.beginPath()
    c.arc(j.origin.x, j.origin.z, 6 / ratio, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
  c.save()
  c.translate(138, 138)
  c.rotate(-a.yaw)
  c.fillStyle = 'white'
  c.lineWidth = 4
  c.strokeStyle = '#10171c'
  c.beginPath()
  c.moveTo(0, -20)
  c.lineTo(14, 14)
  c.lineTo(0, 8)
  c.lineTo(-14, 14)
  c.closePath()
  c.stroke()
  c.fill()
  c.restore()
  c.font = 'bold 20px Arial'
  c.fillStyle = '#fff'
  c.fillText('N', 130, 26)
}
export function chart(canvas, g, city) {
  const c = canvas.getContext('2d')
  const d = city ? 1.06 : 0.346
  const x0 = city ? 2180 : -530,
    z0 = city ? 1070 : 887
  c.save()
  c.translate(515, 395)
  c.scale(d, d)
  c.translate(-x0, -z0)
  terrain(c, 5 / d)
  c.restore()
  const xy = (p) => [(p.x - x0) * d + 515, (p.z - z0) * d + 395]
  c.textBaseline = 'middle'
  c.textAlign = 'left'
  c.font = 'bold 23px Arial'
  for (const [id, p] of Object.entries(places)) {
    const [x, y] = xy(p)
    if (x < 0 || x > 1000) continue
    const label = {
      gaa: [-245, 4],
      town: [24, -18],
      yard: [36, 44],
      airport: [128, 26],
      kilkelly: [15, 0],
      aghamore: [36, 8],
      knock: [45, 0],
      croke: [-219, -57],
      dublin: [-245, -32],
    }[id]
    c.strokeStyle = '#142d29'
    c.lineWidth = 6
    c.strokeText(p.name, x + label[0], y + label[1])
    c.fillStyle = '#fff'
    c.fillText(p.name, x + label[0], y + label[1])
  }
  const points = []
  for (const [i, j] of jobs.entries()) {
    let [x, y] = xy(j.origin)
    if (x < 0 || x > 1030) continue
    if (j.id === 'apron') y -= 25
    const a = distance(j.origin, driver(g)) < 20
    c.fillStyle = a ? '#ffe89a' : '#ffc729'
    c.strokeStyle = '#111f28'
    c.lineWidth = 4
    c.beginPath()
    c.arc(x, y, 21, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    c.fillStyle = '#14191b'
    c.textAlign = 'center'
    c.font = 'bold 20px Arial'
    c.fillText(i + 1, x, y)
    points.push({ x, y, j })
  }
  const [x, y] = xy(driver(g))
  c.beginPath()
  c.arc(x, y + 30, 9, 0, Math.PI * 2)
  c.fillStyle = '#46d8ff'
  c.fill()
  c.strokeStyle = '#fff'
  c.lineWidth = 3
  c.stroke()
  return points
}
