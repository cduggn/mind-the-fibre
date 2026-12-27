import * as T from './lib/three.module.min.js'
import { places, distance } from './sites.js'
import { driver } from './sim.js'

// Dense tufts near the working areas. Every blade bends from its root in the wind.
export function meadow(scene, random) {
  const clock = { value: 0 }
  const grass = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.96, vertexColors: true })
  grass.onBeforeCompile = (shader) => {
    shader.uniforms.wind = clock
    shader.vertexShader =
      'uniform float wind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
  #include <begin_vertex>
  float sway=sin(wind*1.6+position.x*1.83+position.z*.68)+.6*sin(wind*3.+position.z*2.);
  transformed.x+=position.y*position.y*sway*.38;
  transformed.z+=position.y*sway*.085;
  `,
      )
  }
  const patches = []
  function field(x0, z0, w, d, n, height) {
    const pos = [],
      rgb = []
    function vertex(x, y, z, c, v) {
      pos.push(x, y, z)
      rgb.push(c.r * v, c.g * v, c.b * v)
    }
    for (let i = 0; i < n; i++) {
      const x = x0 + (random() - 0.5) * w,
        z = z0 + (random() - 0.5) * d
      const gap = x0 < -1400 ? Math.abs(z - 310 - Math.sin(x * 0.48) * 0.82) : 10
      const clump = 0.59 + 0.22 * Math.sin(x * 1.41 + z) + 0.21 * Math.sin(z * 1.15 - x * 0.63)
      if (gap < 0.67 && random() > 0.11) continue
      const h = (0.38 + random() * 0.85) * clump * height * Math.min(1, gap / 1.3)
      const tone = new T.Color().setHSL(
        0.182 + 0.097 * random(),
        0.27 + 0.35 * random(),
        0.23 + random() * 0.24,
      )
      const stalk = clump > 0.66 && random() < 0.16
      for (let j = 0; j < 5; j++) {
        const a = random() * 6.28,
          dx = Math.sin(a),
          dz = Math.cos(a),
          r = 0.012 + random() * 0.013
        const px = x + 0.081 * dx,
          pz = z + 0.08 * dz,
          top = h * (0.55 + random() * 0.7)
        vertex(px - dz * r, 0.001, pz + dx * r, tone, 0.31)
        vertex(px + dz * r, 0.001, pz - dx * r, tone, 0.63)
        vertex(px + dx * top * 0.39 + 0.06, top, pz + dz * top * 0.4, tone, 1.66)
      }
      if (stalk) {
        const c = new T.Color(random() > 0.6 ? 0xffedd2 : 0xb997e8)
        for (let k = 0; k < 6; k++) {
          const a = k * 2.39,
            y = h + 0.015 * k
          vertex(x, y, z - 0.025, c, 0.89)
          vertex(x + 0.04 * Math.cos(a), y + 0.036, z + 0.042 * Math.sin(a), c, 1.5)
          vertex(x - 0.018, y + 0.028, z + 0.01, c, 1.8)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geo.computeVertexNormals()
    const plant = new T.Mesh(geo, grass)
    plant.position.set(x0, 0, z0)
    geo.translate(-x0, 0, -z0)
    plant.receiveShadow = true
    scene.add(plant)
    patches.push(plant)
  }
  field(-1464, 310, 24, 49, 36000, 0.57)
  field(84, 23, 35, 27, 13500, 0.24)
  field(111, 75, 49, 10, 6400, 0.18)
  field(-265, 1424, 84, 17, 8500, 0.33)
  field(-1120, 1781, 70, 20, 6600, 0.31)
  field(-92, 143, 152, 8, 9000, 0.32)
  return (g) => {
    clock.value = g.time
    for (const p of patches) p.visible = distance(p.position, driver(g)) < 135
  }
}
