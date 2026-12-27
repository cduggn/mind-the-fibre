import { jobs, tools, places, airport, forward, offset, distance, bearing, wrap, point } from './sites.js'
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
export const initialSave = () => ({
  cash: 1850,
  owned: ['bucket', 'ditch'],
  dig: 0,
  tow: 0,
  truck: 0,
  best: {},
  seen: [],
  finds: [],
  sound: true,
  quality: 'auto',
})
export const models = {
  digger: ['Lu Gann 27 · 2.7 t', 'Digby 60 · 6 t', 'Bó Mór 140 · 14 t'],
  pickup: ['High Lough 4×4', 'High Lough V8'],
  tractor: ['Westfield 190'],
  bus: ['County coach'],
  ice: ['The 99 van'],
  plane: ['Connacht Cub'],
  foot: ['On foot'],
  trailer: ['Plant trailer'],
}
export const tier = (s, k) => (k === 'digger' ? s.dig : k === 'pickup' ? s.truck : 0)
export const name = (g, k = g.active) => models[k][tier(g.save, k)]
export const scale = (g) => [1, 1.28, 1.68][g.save.dig]
function actor(pos, yaw) {
  return { x: pos.x, z: pos.z, yaw, speed: 0, y: 0, bank: 0 }
}
export const driver = (g) => g.actors[g.active]
export function start(save, j = null) {
  const yaw = j?.yaw ?? 0
  const base = j
    ? forward(j.origin, yaw, -3.47 * [1, 1.28, 1.68][save.dig], -0.44 * [1, 1.28, 1.68][save.dig])
    : offset(places.yard, 0, 1)
  const parked = (side, d = 0) => actor(forward(base, yaw, d, side), yaw)
  const actors = {
    digger: actor(base, yaw),
    pickup: parked(6, -1),
    trailer: parked(6, -6.88),
    bus: parked(j?.at === 'gaa' ? 17 : -11, -3),
    foot: parked(-2),
    plane: actor(airport(-171, -8), places.airport.yaw - Math.PI / 2),
  }
  if (save.finds.includes('99')) actors.ice = parked(-6, -1)
  if (save.tow) actors.tractor = parked(11)
  return {
    save,
    actors,
    active: 'digger',
    job: j,
    phase: 'play',
    time: 0,
    tool: j?.tool || 'bucket',
    reach: 0.66,
    lift: 0.42,
    curl: 0,
    done: 0,
    progress: 0,
    camera: 0,
    notice: '',
    until: 0,
    towing: 'pickup',
    loaded: false,
    elapsed: 0,
    blocked: false,
  }
}
export const stock = [
  { id: 'dig', level: 1, price: 5600, name: models.digger[1], detail: 'Longer reach · 30% quicker cycles' },
  { id: 'dig', level: 2, price: 13500, name: models.digger[2], detail: 'Heavy cut · 14 t · 65% quicker' },
  {
    id: 'truck',
    level: 1,
    price: 4200,
    name: models.pickup[1],
    detail: 'More pulling power · 6 t plant trailer',
  },
  { id: 'tow', level: 1, price: 9200, name: models.tractor[0], detail: 'Tractor and low loader · 14 t' },
  ...Object.entries(tools).map(([id, t]) => ({ id, ...t })),
]
export const owned = (s, a) => (a.level ? s[a.id] >= a.level : s.owned.includes(a.id))
export function buy(s, a) {
  if (owned(s, a) || s.cash < a.price || a.level > s[a.id] + 1) return false
  s.cash -= a.price
  if (a.level) s[a.id] = a.level
  else s.owned.push(a.id)
  return true
}
export const hire = (g) =>
  !g.job || g.save.owned.includes(g.job.tool) ? 0 : Math.round(tools[g.job.tool].price * 0.15)
export function finish(g) {
  if (g.phase === 'paid') return
  g.phase = 'paid'
  const s = g.save,
    j = g.job
  const bonus = s.seen.includes(j.id) ? 300 : 0
  const pay = j.fee - hire(g) + bonus
  g.pay = { pay, bonus, rent: hire(g) }
  s.cash += pay
  s.best[j.id] = Math.max(s.best[j.id] || 0, pay)
}
export function special(g) {
  if (g.active !== 'bus' || Math.abs(driver(g).speed) > 0.5) return
  g.sign = (g.sign || 0) + 1
  if (g.sign !== 3) return
  g.sign = 0
  const croker = distance(driver(g), places.croke) < 200
  const p = croker ? offset(places.gaa, -101, 40) : offset(places.croke, -150, -104)
  g.actors.bus = actor(p, croker ? 0 : -Math.PI / 2)
  g.camera = 1
  g.look = null
  flash(g, croker ? 'Charlestown · Last stop' : 'The 1951 special · Croke Park', 5)
}
export function flash(g, text, seconds = 2.8) {
  g.notice = text
  g.until = g.time + seconds
}
export function target(g) {
  if (!g.job || g.done >= g.job.n) return null
  const p = point(g.job, g.done)
  return g.carrying ? forward(p, g.job.yaw, 0, 3.3) : p
}
export const tip = (g) =>
  forward(g.actors.digger, g.actors.digger.yaw, (2.05 + g.reach * 2.15) * scale(g), 0.44 * scale(g))
export const tolerance = (g) => (g.job?.id === 'snow' ? 3 : 1.04) * Math.sqrt(scale(g))
export function ready(g) {
  return (
    g.active === 'digger' && target(g) && g.tool === g.job.tool && distance(tip(g), target(g)) < tolerance(g)
  )
}
function work(g, i, dt) {
  g.reach = clamp(g.reach + (i.extend || 0) * dt * 0.55, 0, 1)
  const active = i.work && ready(g)
  if (i.lift) g.lift = clamp(g.lift + i.lift * dt * 0.8, 0, 1)
  else g.lift = clamp(g.lift + (active ? -1 : 1) * dt * 1.9, 0, active ? 1 : Math.max(0.42, g.lift))
  if (active && g.lift < 0.04) {
    const rate = (g.job.id === 'snow' ? 2.4 : 1.02) * (1 + g.save.dig * 0.325)
    g.progress += dt * rate
    g.curl = Math.sin(Math.min(1, g.progress) * 1.6)
    if (g.progress >= 1) {
      if (g.job.tool === 'grab') {
        g.carrying = !g.carrying
        if (!g.carrying) g.done++
      } else g.done++
      g.progress = 0
      g.loadedAt = g.time
      g.lift = 0.12
      if (!target(g)) {
        if (g.job.id === 'snow') {
          g.phase = 'landing'
          g.cutscene = 0
          g.actors.digger = actor(airport(25, 28), Math.PI / 2)
        } else finish(g)
      }
    }
  } else {
    g.progress = Math.max(0, g.progress - dt * 0.3)
    g.curl = Math.max(0, g.curl - dt * 1.8)
  }
}
export function tick(g, i, dt) {
  if (g.phase === 'landing') {
    g.cutscene += dt
    g.time += dt
    if (g.cutscene >= 12) finish(g)
    return
  }
  if (g.phase !== 'play') return
  g.time += dt
  g.elapsed += dt
  if (g.active === 'plane') return fly(g, i, dt)
  if (i.assist && target(g) && g.active === 'digger') return lineUp(g, i, dt)
  move(g, i, dt)
  if (g.towing === g.active) follow(g)
  if (g.active === 'digger') work(g, i, dt)
}
function move(g, i, dt) {
  const a = driver(g),
    k = g.active
  const pace = { foot: 5, digger: 3.3, pickup: g.save.truck ? 29 : 22, tractor: 15, bus: 18, ice: 23 }
  const turn = i.turn || 0
  const throttle = i.drive || 0
  const brake = i.work && ready(g)
  const rate = k === 'foot' ? 2.4 : k === 'digger' ? 0.92 : 1.55
  a.yaw = wrap(
    a.yaw +
      turn *
        rate *
        dt *
        (k === 'foot' || k === 'digger' ? 1 : Math.min(1, Math.abs(a.speed) * 0.5) * Math.sign(a.speed)),
  )
  const desired = throttle * pace[k] * (g.towing === k && g.loaded ? 0.63 : 1) * (throttle < 0 ? 0.65 : 1)
  a.speed = brake
    ? 0
    : a.speed + (desired - a.speed) * Math.min(1, dt * (k === 'foot' ? 22 : k === 'digger' ? 12 : 4))
  const pos = forward(a, a.yaw, a.speed * dt)
  g.blocked = g.blocks?.some(
    (b) => Math.abs(pos.x - b.x) < b.w / 2 + 0.4 && Math.abs(pos.z - b.z) < b.d / 2 + 0.4,
  )
  if (!g.blocked) {
    a.x = clamp(pos.x, -1630, 2680)
    a.z = clamp(pos.z, -470, 2160)
  } else a.speed = 0
}
export function nearest(g) {
  const a = driver(g)
  return Object.keys(g.actors)
    .filter((k) => k !== 'foot' && k !== 'trailer' && !(k === 'digger' && g.loaded))
    .sort((x, y) => distance(g.actors[x], a) - distance(g.actors[y], a))[0]
}
export function enter(g, k) {
  const a = driver(g)
  if (g.active === 'plane' && a.y > 1) return flash(g, 'Land before stepping out')
  if (!k && g.active !== 'foot') {
    if (Math.abs(a.speed) > 1) return flash(g, 'Stop before stepping out')
    g.actors.foot = actor(forward(a, a.yaw, 0, 2.4), a.yaw + Math.PI / 2)
    k = 'foot'
  } else if (!k) {
    k = nearest(g)
    if (distance(a, g.actors[k]) > 4.7) return flash(g, 'Move closer to the cab')
  }
  if (!g.actors[k] || k === 'trailer') return
  if (k === 'digger' && g.loaded) return flash(g, 'Unload the trailer first')
  a.speed = 0
  g.active = k
  g.camera = 0
  g.progress = 0
  flash(g, name(g), 1.2)
}
function follow(g) {
  const a = driver(g),
    t = g.actors.trailer
  const length = 3.35 * (g.loaded ? scale(g) : 1)
  const hitch = forward(a, a.yaw, g.active === 'tractor' ? -2 : -2.53)
  t.yaw = a.yaw + clamp(wrap(bearing(t, hitch) - a.yaw), -1.05, 1.05)
  Object.assign(t, forward(hitch, t.yaw, -length))
  if (g.loaded) Object.assign(g.actors.digger, t)
}
export function hitch(g) {
  const k = g.active
  if (!['pickup', 'tractor'].includes(k)) return flash(g, 'Enter the 4×4 or tractor first')
  if (Math.abs(driver(g).speed) > 0.6 || g.loaded) return flash(g, 'Stop and unload first')
  if (g.towing === k) {
    g.towing = null
    return flash(g, 'Trailer uncoupled')
  }
  if (distance(driver(g), g.actors.trailer) > 17) return flash(g, 'Reverse closer to the trailer')
  g.towing = k
  Object.assign(g.actors.trailer, forward(driver(g), driver(g).yaw, -6))
  follow(g)
  flash(g, 'Trailer coupled')
}
export function loadTrailer(g) {
  if (g.active !== g.towing) return flash(g, 'Couple the trailer to this vehicle first')
  const a = driver(g)
  if (Math.abs(a.speed) > 0.6) return flash(g, 'Stop before using the ramps')
  const t = g.actors.trailer,
    d = g.actors.digger
  if (g.loaded) {
    Object.assign(d, forward(t, t.yaw, -5 * scale(g)))
    g.loaded = false
    return flash(g, 'Plant unloaded · Tab for cab')
  }
  if (distance(d, t) > 16) return flash(g, 'Reverse within 16 m of the digger')
  if (g.active !== 'tractor' && g.save.dig > g.save.truck)
    return flash(
      g,
      g.save.dig === 2 ? 'Use the tractor and low loader' : 'Upgrade the 4×4 or use the tractor',
    )
  g.loaded = true
  follow(g)
  flash(g, 'Digger secured')
}
export function flyFromKnock(g) {
  enter(g, 'plane')
  g.actors.plane = actor(airport(-164, 0), places.airport.yaw - Math.PI / 2)
  g.camera = 1
  g.approach = null
  flash(g, 'Hold W for takeoff · A/D to bank', 4)
}
export function below(g) {
  const a = driver(g)
  if (g.active !== 'plane' || a.y < 8) return null
  return (
    jobs
      .filter((j) => distance(j.origin, a) < 210)
      .sort((a, b) => distance(a.origin, driver(g)) - distance(b.origin, driver(g)))[0] || null
  )
}
export function survey(g) {
  const j = below(g)
  if (!j) return flash(g, 'Fly inside a marker’s 210 m survey circle')
  if (!g.save.seen.includes(j.id)) g.save.seen.push(j.id)
  g.scouted = j
  flash(g, j.title + ' · €300 survey bonus · J to take job', 4)
}
function fly(g, i, dt) {
  const a = driver(g)
  if (g.approach != null) {
    g.approach += dt
    Object.assign(a, arrival(g.approach))
    if (g.approach >= 12) {
      a.speed = 0
      g.approach = null
      flash(g, 'Back at Knock · E to step down')
    }
    return
  }
  const airborne = a.y > 0 || a.speed >= 23
  const cruise = airborne ? 40 : 0
  a.speed = clamp(a.speed + (i.drive ? i.drive * 14 : (cruise - a.speed) * 0.8) * dt, airborne ? 24 : 0, 66)
  a.bank += ((i.turn || 0) * 0.64 - a.bank) * Math.min(1, dt * 3.2)
  a.yaw = wrap(a.yaw + a.bank * dt * (airborne ? 1.12 : 0.45))
  const rise = i.lift ? i.lift * 24 : a.y < 69 ? 17 : 0
  if (airborne) a.y = clamp(a.y + rise * dt, 6, 245)
  a.pitch = airborne ? (a.y < 69 || i.lift ? rise * 0.008 : 0) : 0
  Object.assign(a, forward(a, a.yaw, a.speed * dt))
  if (a.x > 2700 || a.x < -1700 || a.z < -570 || a.z > 2250) {
    a.yaw = bearing(a, places.airport)
    a.x = clamp(a.x, -1700, 2700)
    a.z = clamp(a.z, -570, 2250)
    flash(g, 'Returning to the survey area')
  }
}
export function arrival(t) {
  const elapsed = Math.min(12, t)
  const roll = Math.max(0, elapsed - 6)
  const x = -330 + 42 * elapsed - 3.5 * roll ** 2
  return {
    ...actor(airport(x, 0), places.airport.yaw - Math.PI / 2),
    y: Math.max(0, 6 - elapsed) ** 1.35 * 3.35,
    pitch: Math.max(0, 1 - Math.abs(elapsed - 5.8) / 1.8) * 0.055,
    speed: 42 - 7 * roll,
  }
}
export function passenger(g) {
  if (g.phase === 'landing' || g.cutscene) return arrival(g.cutscene)
  const t = g.time * 0.23
  return {
    ...actor(airport(Math.sin(t) * 195, Math.cos(t) * 165 - 22), places.airport.yaw - Math.PI / 2 + t),
    bank: 0.32,
    y: 56,
  }
}
export function restore(raw) {
  const s = initialSave()
  if (!raw || typeof raw !== 'object') return s
  if (Number.isSafeInteger(raw.cash) && raw.cash >= 0) s.cash = raw.cash
  for (const [key, max] of [
    ['dig', 2],
    ['truck', 1],
    ['tow', 1],
  ]) {
    if (Number.isInteger(raw[key])) s[key] = clamp(raw[key], 0, max)
  }
  for (const j of jobs) {
    if (Number.isSafeInteger(raw.best?.[j.id]) && raw.best[j.id] > 0) s.best[j.id] = raw.best[j.id]
    if (raw.seen?.includes?.(j.id)) s.seen.push(j.id)
  }
  for (const t of Object.keys(tools)) if (raw.owned?.includes?.(t) && !s.owned.includes(t)) s.owned.push(t)
  if (Array.isArray(raw.finds) && raw.finds.includes('99')) s.finds.push('99')
  if (['ultra', 'auto', 'eco'].includes(raw.quality)) s.quality = raw.quality
  s.sound = raw.sound !== false
  s.stats = raw.stats === true
  return s
}
function lineUp(g, i, dt) {
  const a = driver(g)
  if (ready(g)) {
    a.speed = 0
    work(g, i, dt)
    return
  }
  const p = target(g),
    dist = distance(a, p)
  const aim = bearing(a, p) + Math.asin(Math.min(0.9, (0.44 * scale(g)) / Math.max(0.1, dist)))
  const error = wrap(aim - a.yaw)
  a.yaw = wrap(a.yaw + clamp(error, -1.3 * dt, 1.3 * dt))
  g.reach += clamp(0.66 - g.reach, -dt, dt)
  const delta = dist - 3.47 * scale(g)
  a.speed = Math.abs(error) > 0.48 ? 0 : clamp(delta * 2, -2.8, 3.2)
  Object.assign(a, forward(a, a.yaw, a.speed * dt))
  work(g, i, dt)
}
