let ctx, gain, tone, filter
export function unlock() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    gain = ctx.createGain()
    gain.gain.value = 0
    tone = ctx.createOscillator()
    tone.type = 'sawtooth'
    const sub = ctx.createOscillator()
    sub.type = 'triangle'
    sub.frequency.value = 38
    filter = ctx.createBiquadFilter()
    filter.frequency.value = 150
    tone.connect(filter)
    sub.connect(filter)
    filter.connect(gain).connect(ctx.destination)
    tone.start()
    sub.start()
  }
  if (ctx.state === 'suspended') ctx.resume()
}
export function audio(g, stopped) {
  if (!ctx) return
  const active = g && g.save.sound && !stopped && g.active !== 'foot'
  const now = ctx.currentTime
  gain.gain.setTargetAtTime(active ? 0.112 : 0, now, 0.06)
  if (!active) return
  const jet = g.phase === 'landing'
  const speed = Math.abs(g.actors[g.active].speed)
  const load = g.progress > 0
  tone.frequency.setTargetAtTime(
    jet
      ? 135 - g.cutscene * 5
      : (g.active === 'plane' ? 63 : 32) +
          Math.min(50, speed * 2) +
          (load ? 24 : 0) +
          Math.sin(g.time * 22) * 1.5,
    now,
    0.086,
  )
  filter.frequency.setTargetAtTime(jet ? 1100 : load ? 400 : 160 + speed * 3, now, 0.08)
}
export function horn() {
  if (!ctx) return
  const amp = ctx.createGain()
  amp.gain.setValueAtTime(0.065, ctx.currentTime)
  amp.gain.setTargetAtTime(0, ctx.currentTime + 0.29, 0.045)
  amp.connect(ctx.destination)
  for (const hz of [313, 387]) {
    const o = ctx.createOscillator()
    o.frequency.value = hz
    o.type = 'sawtooth'
    o.connect(amp)
    o.start()
    o.stop(ctx.currentTime + 0.6)
  }
}
