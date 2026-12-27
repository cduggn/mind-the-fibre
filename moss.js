import * as T from './lib/three.module.min.js'

export function collie() {
  const root = new T.Group()
  const black = 0x1d2126,
    grey = 0x353439,
    cream = 0xfff4dd
  const ball = new T.SphereGeometry(1, 12, 10)
  const spine = new T.Group()
  root.add(spine)
  const palette = new Map()
  function shape(parent, col, x, y, z, w, h, d, pitch = 0, roll = 0, geom = ball) {
    if (!palette.has(col)) palette.set(col, new T.MeshStandardMaterial({ color: col, roughness: 0.89 }))
    const m = new T.Mesh(geom, palette.get(col))
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    m.rotation.set(pitch, 0, roll)
    m.castShadow = true
    parent.add(m)
    return m
  }
  function joint(parent, x, y, z) {
    const bone = new T.Group()
    bone.position.set(x, y, z)
    parent.add(bone)
    return bone
  }
  shape(spine, black, 0, 0.485, 0, 0.153, 0.17, 0.399)
  shape(spine, black, 0, 0.462, 0.268, 0.147, 0.156, 0.174)
  shape(spine, cream, 0, 0.485, -0.258, 0.158, 0.205, 0.172)
  shape(spine, cream, 0, 0.595, -0.32, 0.148, 0.213, 0.139, -0.39)
  shape(spine, 0xc45c29, 0, 0.675, -0.372, 0.137, 0.037, 0.134, -0.34)
  const head = joint(spine, 0, 0.76, -0.397)
  shape(head, black, 0, 0.005, -0.028, 0.137, 0.128, 0.145)
  shape(head, cream, 0, 0.036, -0.129, 0.032, 0.104, 0.052, -0.43)
  shape(head, cream, 0, -0.045, -0.166, 0.084, 0.066, 0.115, 0.22)
  shape(head, 0x151619, 0, -0.033, -0.256, 0.049, 0.036, 0.035)
  shape(head, grey, 0, -0.092, -0.167, 0.057, 0.027, 0.093)
  const ear = new T.ConeGeometry(1, 2, 7)
  for (const s of [-1, 1]) {
    shape(head, black, 0.091 * s, 0.137, 0.004, 0.064, 0.11, 0.061, -0.19, -s * 0.235, ear)
    shape(head, grey, 0.1 * s, 0.151, -0.014, 0.042, 0.084, 0.027, -0.38, -s * 0.23, ear)
    shape(head, 0xa3581e, 0.069 * s, 0.032, -0.147, 0.022, 0.021, 0.015)
    shape(head, black, 0.069 * s, 0.033, -0.154, 0.013, 0.014, 0.013)
    shape(head, cream, 0.066 * s, 0.041, -0.165, 0.006, 0.005, 0.006)
    shape(head, cream, s * 0.087, -0.071, -0.033, 0.056, 0.084, 0.083, 0.05, s * 0.5)
    for (let i = 0; i < 6; i++)
      shape(
        spine,
        i < 4 ? cream : black,
        s * 0.112,
        0.56 - 0.03 * i,
        -0.26 + 0.066 * i,
        0.034,
        0.09,
        0.09,
        -0.84,
        s * 0.19,
      )
  }
  const tail = joint(spine, 0, 0.543, 0.35)
  shape(tail, black, 0, -0.091, 0.161, 0.063, 0.071, 0.216, 0.56)
  shape(tail, cream, 0, -0.151, 0.4, 0.06, 0.062, 0.141, -0.19)
  const legs = []
  for (const s of [-1, 1])
    for (const rear of [false, true]) {
      const hip = joint(spine, s * 0.103, 0.433, rear ? 0.262 : -0.235)
      const ankle = joint(hip, 0, -0.199, rear ? 0.045 : 0)
      shape(hip, rear ? black : cream, 0, -0.049, 0, 0.062, 0.166, 0.087, rear ? 0.41 : 0)
      shape(hip, rear ? black : cream, 0, -0.138, 0.013, 0.041, 0.108, 0.041, rear ? -0.5 : 0.08)
      shape(ankle, cream, 0, -0.094, 0, 0.029, 0.127, 0.032)
      shape(ankle, cream, 0, -0.194, -0.022, 0.042, 0.036, 0.072)
      legs.push({ hip, ankle, phase: rear ? -s : s })
    }
  return {
    root,
    update(g) {
      const d = g.dog,
        t = g.time
      root.visible = g.active !== 'plane' && g.phase === 'play'
      root.position.set(d.x, 0.032, d.z)
      root.rotation.y = d.yaw
      const gait = Math.sin(d.step * 5.2),
        speed = Math.min(1, d.speed / 3)
      spine.position.y = 0.008 * Math.sin(t * 3) + 0.042 * speed * Math.abs(gait)
      head.rotation.y = (d.speed ? 0.05 : 0.41) * Math.sin(t * 1.9)
      head.rotation.x = (g.called ? 0.38 : 0.01) + 0.071 * Math.sin(t * 2.7)
      tail.rotation.y = Math.sin(t * (g.called ? 12 : 6)) * 0.45
      for (const { hip, ankle, phase } of legs) {
        hip.rotation.x = phase * gait * speed * 0.67
        ankle.rotation.x = Math.max(0, phase * Math.cos(d.step * 5.2)) * 0.67 * speed
      }
    },
  }
}
