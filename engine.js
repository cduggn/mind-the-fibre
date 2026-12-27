import { lines } from './quotes.js'
import { distance, bearing, places } from './sites.js'

let ctx, master, voice, noise, wind, pump, activeGame
const tracks = {}
const station = ['', 'eighties', 'nineties']
function change(param, value, t = 0.07) {
  if (Math.abs((param.wanted ?? -50) - value) < 0.003) return
  param.wanted = value
  param.setTargetAtTime(value, ctx.currentTime, t)
}
function channel(src, hz) {
  const amp = ctx.createGain(),
    pan = ctx.createStereoPanner()
  amp.gain.value = 0
  let filter
  if (hz) {
    filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    src.connect(filter).connect(amp)
  } else src.connect(amp)
  amp.connect(pan).connect(master)
  return { amp: amp.gain, pan: pan.pan, src, filter }
}
let voiceMissing = false
async function load(id) {
  try {
    const res = await fetch('sound/' + id + '.mp3')
    if (!res.ok) throw Error(res.status)
    const buf = await ctx.decodeAudioData(await res.arrayBuffer())
    if (id === 'ray') {
      voice = buf
      return
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true
    tracks[id] = channel(src)
    src.start()
  } catch {
    if (id === 'ray') voiceMissing = true
    document.getElementById('sound').title = 'Some sound files could not be loaded'
  }
}
function air(hz) {
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  const c = channel(source, hz)
  source.start()
  return c
}
export function unlock() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    wind = air(460)
    pump = air(1380)
    for (const id of ['ray', 'diesel', 'eighties', 'nineties', 'pitch']) load(id)
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
}
function burst(freq, length, level, delay = 0, pan = 0) {
  const src = ctx.createBufferSource()
  src.buffer = noise
  const c = channel(src, freq)
  const when = ctx.currentTime + delay
  c.pan.value = pan
  c.amp.setValueAtTime(0, when)
  c.amp.linearRampToValueAtTime(level, when + 0.014)
  c.amp.exponentialRampToValueAtTime(0.0001, when + length)
  src.start(when, Math.random())
  src.stop(when + length)
}
function effects(type) {
  switch (type) {
    case 'crash':
      burst(108, 1.9, 1.85)
      for (let i = 0; i < 13; i++)
        burst(
          185 + Math.random() * 1100,
          0.38 + Math.random() * 0.55,
          0.39,
          i * 0.084,
          Math.random() * 1.8 - 0.9,
        )
      break
    case 'dig':
    case 'dump':
      burst(172, 0.83, 0.62)
      for (let i = 0; i < 5; i++) burst(380 + i * 230, 0.26, 0.21, i * 0.065)
      break
    case 'step':
      burst(490, 0.19, 0.15)
      burst(165, 0.17, 0.29)
      break
    case 'whistle': {
      const w = ctx.createOscillator(),
        t = ctx.currentTime,
        c = channel(w)
      w.frequency.setValueAtTime(1150, t)
      w.frequency.exponentialRampToValueAtTime(1780, t + 0.21)
      w.frequency.exponentialRampToValueAtTime(1390, t + 0.37)
      c.amp.setTargetAtTime(0.048, t, 0.02)
      c.amp.setTargetAtTime(0, t + 0.31, 0.031)
      w.start()
      w.stop(t + 0.6)
      break
    }
  }
}
let speech
function talk(g, key) {
  const [start, duration, text] = lines[key]
  if (speech) speech.stop()
  g.caption = text
  g.quietUntil = g.time + duration
  if (!g.save.sound || !g.save.voice || !voice) return
  speech = ctx.createBufferSource()
  speech.buffer = voice
  const amp = ctx.createGain()
  amp.gain.value = 1.68
  speech.connect(amp).connect(master)
  speech.start(0, start, duration)
}
function remarks(g, a) {
  if (!g.save.voice) {
    g.caption = ''
    g.say = null
    return
  }
  if (!voice && !voiceMissing && g.save.sound) return
  if (!g.nextLine) g.nextLine = 2.2
  if (!g.say && g.time >= g.nextLine) {
    if (g.active === 'plane') return
    const pat = distance(a, { x: 94, z: 12 }) < 31
    if (pat && !g.rivalMet) {
      g.rivalMet = true
      g.say = 'rival'
    } else if (pat && !g.rivalPrice) {
      g.rivalPrice = true
      g.say = 'pat'
    } else if (!g.matchHeard && Math.min(distance(a, places.gaa), distance(a, places.croke)) < 77) {
      g.matchHeard = true
      g.say = 'match'
    } else if (g.newDamage && !g.fineHeard) {
      g.fineHeard = true
      g.say = 'fine'
    } else if (g.active === 'digger') {
      const pool = g.soil
        ? ['straight', 'hole', 'twice']
        : ['end', 'speed', 'slow', 'house', 'plaster', 'painter', 'twice']
      g.say = pool[(g.line || 0) % pool.length]
      g.line = (g.line || 0) + 1
    }
    g.nextLine = g.time + 24
  }
  if (g.say) {
    talk(g, g.say)
    g.say = null
    g.nextLine = g.time + 17 + Math.random() * 14
  }
}
export function audio(g, stopped) {
  if (!ctx) return
  if (!g || stopped) {
    change(master.gain, 0, 0.026)
    if (speech) {
      speech.stop()
      speech = null
    }
    return
  }
  const a = g.actors[g.active]
  if (activeGame !== g) {
    activeGame = g
    g.lastStep = 0
  }
  remarks(g, a)
  const talking = g.quietUntil > g.time
  const foot = g.active === 'foot'
  const moving = Math.abs(a.speed)
  const activeTool = !foot && g.active === 'digger' && (g.levers || g.progress > 0 || g.stroke > 0 || g.raise)
  change(master.gain, g.save.sound ? 1 : 0)
  const coastal = Math.max(0, 1 - (a.x + 1485) / 135)
  change(
    wind.amp,
    (foot ? 0.034 : 0.011) + coastal * (0.12 + Math.sin(g.time * 1.14) * 0.052) + moving * 0.0013,
  )
  change(wind.filter.frequency, 300 + coastal * (360 + Math.sin(g.time * 0.86) * 175))
  change(pump.amp, activeTool ? 0.142 : 0)
  change(pump.filter.frequency, 680 + g.lift * 710 + g.reach * 415)
  const motor = tracks.diesel
  if (motor) {
    change(motor.amp, foot ? Math.max(0, 0.27 - distance(a, g.actors.digger) * 0.021) : talking ? 0.19 : 0.54)
    change(
      motor.src.playbackRate,
      g.phase === 'landing'
        ? 2.9 - g.cutscene * 0.1
        : g.active === 'plane'
          ? 1.68 + moving * 0.01
          : 0.91 + Math.min(0.6, moving * (g.active === 'digger' ? 0.11 : 0.026)) + (activeTool ? 0.27 : 0),
      0.21,
    )
  }
  for (const id of station.slice(1)) {
    if (tracks[id])
      change(
        tracks[id].amp,
        !foot && g.phase === 'play' && station[g.save.radio] === id ? (talking ? 0.048 : 0.205) : 0,
        0.085,
      )
  }
  if (tracks.pitch) {
    const field = a.x > 1500 ? places.croke : places.gaa
    const proximity = Math.max(0, 1 - distance(a, field) / 108)
    change(tracks.pitch.amp, proximity * (foot ? 8 : 4.7) * (talking ? 0.48 : 1))
    change(
      tracks.pitch.pan,
      0.78 * Math.sin(a.yaw + (g.look?.x || 0) + (g.active === 'digger' ? g.swing : 0) - bearing(a, field)),
    )
  }
  if (foot && a.step > g.lastStep + 0.9 && !a.y) {
    effects('step')
    g.lastStep = a.step
  }
  if (g.fx) {
    effects(g.fx)
    g.fx = null
  }
}
export function horn() {
  if (!ctx) return
  const amp = ctx.createGain()
  amp.gain.setValueAtTime(0.065, ctx.currentTime)
  amp.gain.setTargetAtTime(0, ctx.currentTime + 0.29, 0.045)
  amp.connect(master)
  for (const hz of [313, 387]) {
    const o = ctx.createOscillator()
    o.frequency.value = hz
    o.type = 'sawtooth'
    o.connect(amp)
    o.start()
    o.stop(ctx.currentTime + 0.6)
  }
}
