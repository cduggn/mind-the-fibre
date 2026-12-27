import * as T from './lib/three.module.min.js'
import { batch } from './land.js'

const seaLevel = -1.4
const half = Math.PI / 2
const tideLine = (z) => 19 + 4 * Math.sin(z * 0.036) + 1.15 * Math.sin(z * 0.092)
const height = (d, z) => (seaLevel * Math.max(0, d - 9)) / (tideLine(z) - 9)
function grain() {
  const size = 256
  const pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const v = 141 + Math.floor((113 * (((Math.sin(i * 81.352) * 19375.7182) % 1) + 1)) / 2)
    pixels.set([v, v, v, 255], i * 4)
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}
const grit = grain()

function surface(group, name, xyz, tints, indices, flat = false) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  const uv = []
  for (let i = 0; i < xyz.length; i += 3) {
    const x = xyz[i],
      y = xyz[i + 1],
      z = xyz[i + 2]
    uv.push(x * (flat ? 0.18 : 0.28) + y * 0.23, z * (flat ? 0.19 : 0.28) + y * 0.17)
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      map: grit,
      roughness: 0.92,
      side: T.DoubleSide,
      flatShading: false,
      bumpMap: grit,
      bumpScale: flat ? 0.16 : 0.014,
    }),
  )
  mesh.name = name
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function strand(group, random) {
  const { put, build } = batch(group)
  const xyz = [],
    tints = [],
    indices = []
  const rows = [0, 1.5, 4, 9, 13, 16, 19, 22, 25, 30, 39]
  for (let i = -430; i <= 430; i++) {
    const z = i + Math.sign(i) * 0.014 * Math.max(0, Math.abs(i) - 80) ** 2
    for (const d of rows) {
      const y = height(d, z)
      const n = xyz.length / 3,
        a = n - rows.length
      xyz.push(-d, y, z)
      const tone = new T.Color(d < 1 ? 0x858f4a : 0xf9dfb1).multiplyScalar(
        (0.89 + random() * 0.2) * (1 + Math.max(-1.4, y) * 0.24),
      )
      tints.push(tone.r, tone.g, tone.b)
      if (i > -430 && d > 0) indices.push(a - 1, a, n - 1, a, n, n - 1)
    }
  }
  surface(group, 'Strand', xyz, tints, indices)
  const stones = [0x4a4741, 0x676863, 0x68665c, 0x7d7a67, 0x756454]
  function rock(d, z, y, r) {
    put(
      stones[Math.floor(random() * stones.length)],
      -d,
      y,
      z,
      r * (1 + random()),
      r,
      r * (0.8 + random()),
      random() * 5,
      'crown',
      random() * 0.4,
    )
  }
  for (let i = 0; i < 880; i++) {
    const z = (random() - 0.5) * 140,
      d = 0.5 + random() * 1.8
    rock(d, z, 0.01, 0.025 + random() * 0.095)
    const p = 1 + random() * 25
    rock(p, z, height(p, z), 0.015 + random() ** 4 * 0.09)
  }
  for (const z0 of [-73, -44, -29, 22, 36, 64])
    for (let i = 0; i < 26; i++) {
      const z = z0 + random() * 11 - 5,
        d = tideLine(z) + random() * 20 - 7
      rock(d, z, Math.max(seaLevel - 0.35, height(d, z)), 0.2 + random() ** 3 * 1.35)
    }
  for (let i = 0; i < 300; i++) {
    const z = (random() - 0.5) * 110,
      d = 1 + random() * 3
    put(0x95886c, -d, 0.015, z, 0.018, 0.03, 0.24, random() * 2)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 26; i++) {
      const z = side * (i * 2.85 + 5.9)
      put(0x665643, -1, 0.58, z, 0.16, 1.23 + random() * 0.13, 0.17, 0, 'box', random() * 0.13 - 0.065)
      if (i) for (const y of [0.44, 0.94]) put(0x766856, -1, y, z - side * 1.425, 0.025, 0.025, 2.85)
    }
  }
  build()
}

function headlands(group, random) {
  const xyz = [],
    tints = [],
    indices = []
  const { put, build } = batch(group)
  function hill(x, z, w, d, h, rocky) {
    const n = 88
    const base = xyz.length / 3
    const rings = rocky
      ? [
          [1.07, -0.32],
          [0.92, 0.17],
          [0.8, 0.72],
          [0.75, 0.79],
          [0.57, 0.96],
          [0.32, 1],
        ]
      : [
          [1.2, -0.25],
          [0.94, 0.07],
          [0.76, 0.46],
          [0.54, 0.8],
          [0.37, 0.96],
          [0.19, 1],
        ]
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n
      const rim = 0.94 + 0.085 * Math.sin(a * 7) + 0.09 * Math.sin(a * 3) + 0.12 * random()
      const rise = rocky
        ? 0.7 + 0.11 * Math.sin(a * 5) + 0.1 * Math.cos(a * 2) + random() * 0.09
        : 0.76 + 0.09 * Math.sin(a * 5) + 0.1 * Math.cos(a * 2) + random() * 0.088
      if (rocky) {
        for (let l = 0; l < 3; l++) {
          const r = h * (0.12 + random() * 0.29)
          const b = rim * (0.86 + random() * 0.17)
          const dx = Math.cos(a) * w * b,
            dz = Math.sin(a) * d * b
          put(
            [0x595854, 0x535553, 0x6a685e][l],
            x + dx,
            seaLevel + r * 0.33,
            z + dz,
            r * 0.66,
            r,
            r * 0.44,
            a * 0.7,
            'crown',
            0.35,
          )
        }
      }
      for (let j = 0; j < rings.length; j++) {
        const [radius, v] = rings[j]
        const scale = rim * radius * (0.94 + 0.08 * random())
        xyz.push(x + Math.cos(a) * w * scale, seaLevel + h * v * rise, z + Math.sin(a) * d * scale)
        const c = new T.Color(rocky && j < 3 ? 0x5d5a50 : rocky ? 0x959b56 : 0x597175).multiplyScalar(
          0.78 + random() * 0.32,
        )
        tints.push(c.r, c.g, c.b)
        const b = base + i * 6 + j,
          next = base + ((i + 1) % n) * 6 + j
        if (j > 0) indices.push(b - 1, b, next - 1, b, next, next - 1)
        if (j === 5) indices.push(b, base + n * 6, next)
      }
    }
    if (rocky) xyz.push(x, seaLevel + h, z)
    else xyz.push(x + w * 0.08, seaLevel + h * 0.91, z - d * 0.06)
    tints.push(0.16, 0.21, 0.068)
  }
  // The headlands overlap in perspective, leaving the western horizon open.
  hill(-540, -340, 240, 314, 79, false)
  hill(-430, 423, 246, 238, 89, false)
  hill(-265, -235, 195, 152, 66, false)
  hill(-188, 223, 135, 90, 54, true)
  hill(-105, -115, 77, 57, 31, true)
  hill(-82, 122, 56, 41, 20, true)
  hill(-99, -20, 16, 33, 12, true)
  hill(-83, -31, 10, 16, 6, true)
  hill(-106, 8, 14, 18, 6, true)
  hill(-77, 24, 7, 11, 3.8, true)
  build(false)
  surface(group, 'Headlands', xyz, tints, indices, true)
}

export function coast(scene) {
  let state = 157
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const group = new T.Group()
  group.name = 'Atlantic'
  group.position.set(-1475, 0, 310)
  scene.add(group)
  strand(group, random)
  headlands(group, random)
  const flock = gulls(group)
  const beacon = lighthouse(group)
  const sea = ocean(group)
  return (g, night) => {
    const a = g.actors[g.active]
    group.visible = a.x < (g.active === 'plane' ? 380 : -490)
    if (!group.visible) return
    flock(g.time)
    sea(g.time, night, beacon(g.time, night))
  }
}

function gulls(group) {
  const wing = new T.BufferGeometry()
  wing.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, -0.17, 0, 0, 0.24, 0.45, 0.16, -0.21, 0.46, 0.17, 0.1, 1.02, 0.04, 0.28],
      3,
    ),
  )
  wing.setIndex([0, 2, 1, 1, 2, 3, 3, 2, 4])
  const flock = new T.InstancedMesh(
    wing,
    new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0xbbc5c6 }),
    14,
  )
  flock.frustumCulled = false
  group.add(flock)
  const pose = new T.Object3D()
  return (time) => {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.19 + time * 0.13
      const beat = 0.22 + Math.sin(time * 7 + i) * 0.52 * Math.max(0, Math.sin(time * 1.58 + i))
      pose.position.set(
        -65 + Math.cos(a) * 25,
        16 + Math.sin(i * 17) * 3 + Math.sin(a * 4),
        10 + Math.sin(a) * 44,
      )
      for (let j = 0; j < 2; j++) {
        pose.rotation.set(0, Math.atan2(25 * Math.sin(a), -44 * Math.cos(a)) + Math.PI * j, beat, 'YXZ')
        pose.scale.z = j ? -1 : 1
        pose.updateMatrix()
        flock.setMatrixAt(i * 2 + j, pose.matrix)
      }
    }
    flock.instanceMatrix.needsUpdate = true
  }
}

function lighthouse(group) {
  const light = new T.Group()
  light.name = 'West light'
  light.position.set(-99, 10, -20)
  group.add(light)
  const { put, build } = batch(light)
  const white = 0xfffaeb,
    iron = 0x202c39,
    red = 0xc03c27
  const wall = new T.MeshStandardMaterial({ color: white, roughness: 0.78, emissive: 0x151d27 })
  const lamp = new T.MeshBasicMaterial({ color: 0xffe6a3 })
  function ring(y, h, r1, r2, material) {
    const mesh = new T.Mesh(new T.CylinderGeometry(r1, r2, h, 32), material)
    mesh.position.y = y
    light.add(mesh)
  }
  const basalt = new T.MeshStandardMaterial({ color: 0x66615b })
  const railing = new T.MeshStandardMaterial({ color: iron })
  const dome = new T.MeshStandardMaterial({ color: red })
  ring(-1.5, 3.8, 7.9, 9.3, basalt)
  ring(1.05, 1.3, 4.55, 4.85, wall)
  ring(11.45, 19.5, 2.77, 4.34, wall)
  ring(1.8, 0.22, 4.43, 4.47, basalt)
  ring(20.64, 0.35, 3.07, 2.96, wall)
  ring(21.22, 0.92, 3.85, 2.98, wall)
  ring(21.76, 0.18, 4, 4, railing)
  ring(22.44, 1.28, 2.64, 2.64, wall)
  ring(23.12, 0.22, 2.83, 2.83, railing)
  ring(24.4, 2.38, 2.38, 2.38, lamp)
  const hearth = new T.MeshBasicMaterial({ color: 0xffbe5b })
  for (const z of [8, 14]) {
    const window = new T.Mesh(new T.BoxGeometry(0.14, 1.31, 1), hearth)
    window.position.set(3.35, 2.23, z)
    light.add(window)
    put(iron, 3.43, 2.23, z, 0.04, 1.3, 0.09)
    put(iron, 3.43, 2.31, z, 0.04, 0.09, 1)
  }
  ring(25.64, 0.27, 2.81, 2.81, railing)
  ring(26.56, 1.64, 0.58, 2.74, dome)
  ring(27.5, 0.4, 0.43, 0.65, railing)
  ring(28.55, 1.7, 0.04, 0.08, railing)
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    const post = (r, y, w, h, d) => put(iron, r * Math.cos(a), y, r * Math.sin(a), w, h, d, -a)
    post(3.84, 22.58, 0.073, 1.5, 0.075)
    for (const y of [22.56, 23.28]) post(3.84, y, 0.085, 0.075, 1.04)
    if (i % 2 === 0) post(2.42, 24.38, 0.13, 2.32, 0.1)
    if (i % 3 === 0) post(3.24, 21.03, 0.8, 1.27, 0.28)
  }
  for (const a of [0, Math.PI, half, -half]) {
    for (let i = 0; i < 4; i++) {
      const r = 4.2 - i * 0.395,
        y = 3.12 + i * 4.77
      put(iron, r * Math.cos(a), y, r * Math.sin(a), 0.31, 1.9, 0.92, -a)
      put(0x516374, (r + 0.15) * Math.cos(a), y, (r + 0.15) * Math.sin(a), 0.12, 1.54, 0.56, -a)
    }
  }
  put(0x746e64, 0, -1.7, 11, 8.5, 4.1, 10.48)
  put(white, 0, 2.1, 11, 6.45, 3.63, 9.54)
  for (let i = 0; i < 10; i++) put(white, 0, 3.92 + i * 0.148, 11, 6.42 - i * 0.64, 0.16, 9.54)
  for (const s of [-1, 1]) {
    put(iron, s * 1.72, 4.63, 11, 10.14, 0.29, 3.85, half, 'box', s * 0.433)
    put(iron, 3.27, 2.23, 11 + s * 3, 0.19, 1.6, 1.24)
    put(white, 1.15, 5.55, 11 + s * 3.93, 0.84, 2.44, 0.85)
    put(iron, 1.15, 6.81, 11 + s * 3.93, 1, 0.22, 1)
  }
  put(0xad3424, 3.27, 1.6, 11, 0.17, 2.53, 1.22)
  put(white, 5.3, -1.18, 7.2, 0.52, 3.46, 19)
  build(false)
  const pixels = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < 4096; i++) {
    const d = Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32
    pixels.set([255, 215, 132, 255 * Math.max(0, 1 - d) ** 3], i * 4)
  }
  const map = new T.DataTexture(pixels, 64, 64)
  map.needsUpdate = true
  const glow = new T.Sprite(
    new T.SpriteMaterial({ map, blending: T.AdditiveBlending, depthWrite: false, fog: false }),
  )
  glow.position.y = 24.44
  glow.name = 'Lantern'
  glow.raycast = () => {}
  light.add(glow)
  return (time, night) => {
    const pulse = 0.23 + 0.77 * (0.5 + 0.5 * Math.cos(time * 1.55)) ** 16
    glow.material.opacity = pulse * (0.44 + night * 0.56)
    wall.emissiveIntensity = night * 6
    glow.scale.setScalar(12 + pulse * 10)
    lamp.color.setRGB(1, 0.58 + pulse * 0.29, 0.16 + pulse * 0.38)
    return pulse
  }
}

function ocean(group) {
  // Dense near the high-water mark, coarser over the open ocean.
  const xyz = [],
    indices = []
  const n = 118,
    m = 96
  for (let i = 0; i <= m; i++) {
    const d = 9 + i * 0.74 + Math.max(0, i - 58) ** 2 * 1.63
    for (let j = -n; j <= n; j++) {
      const z = j * 1.2 + Math.sign(j) * Math.max(0, Math.abs(j) - 64) ** 2 * 1.15
      const k = xyz.length / 3,
        a = k - 2 * n - 1
      xyz.push(-d, seaLevel, z)
      if (i && j > -n) indices.push(a - 1, k - 1, a, k - 1, k, a)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setIndex(indices)
  const uniforms = { time: { value: 0 }, night: { value: 1 }, pulse: { value: 0 } }
  const shader = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
    #include <common>
    #include <logdepthbuf_pars_vertex>
    uniform float time;
    varying vec3 v;
    void main() {
      v=position;
      float swell=sin(v.x*.66-v.z*.09-time*1.25)*.132
        +sin(v.x*.87+v.z*.36-time*1.63)*.074
        +sin(v.x*1.48+v.z*.18-time*2.47)*.044;
      v.y+=swell*(1.-smoothstep(56.,122.,length(v.xz)));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      #include <logdepthbuf_vertex>
    }
    `,
    fragmentShader: `
    #include <common>
    #include <logdepthbuf_pars_fragment>
    uniform float time,night,pulse;
    varying vec3 v;
    float hash(vec2 p) {
      vec3 a=fract(vec3(p.xyx)*.1031);
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 p) {
      vec2 b=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);
    }
    void main(){
      #include <logdepthbuf_fragment>
      vec2 p=v.xz;
      vec2 uv=p*vec2(3.8,1.23);
      vec2 drift=time*vec2(.83,.12);
      float chop=noise(uv*.74-drift)*.57+noise(uv*1.71+drift)*.28+noise(uv*3.47-drift*2.)*.15;
      chop=mix(chop,.56,.77*smoothstep(135.,360.,length(p)));

      vec3 eye=cameraPosition-vec3(-1475.,0.,310.);
      vec3 ray=v-eye;
      vec3 view=normalize(ray);
      vec3 deep=mix(vec3(.018,.215,.334),vec3(.027,.086,.165),night);
      vec3 light=mix(vec3(.45,.736,.814),vec3(.227,.404,.58),night);
      float ripple=chop+(v.y+1.4)*.68;
      float shine=smoothstep(.28,.92,ripple);
      vec3 col=mix(deep,light,shine*(.98-.5*abs(view.y)));
      float gleam=smoothstep(.72,.86,ripple)*smoothstep(.25,.68,noise(p*.28+time*.22));
      col+=gleam*vec3(.25,.31,.32);
      float shore=-p.x-(19.+4.*sin(p.y*.036)+1.15*sin(p.y*.092));
      float wash=shore+sin(p.y*.52+time)*.52+2.2*(chop-.5);
      float lace=noise(p*5.7+drift)*.7+noise(p*10.4-drift)*.3;
      float surf=(1.-smoothstep(-2.,1.4,wash))*.83+smoothstep(.71,.97,sin(wash*.88+time*1.63))*(1.-smoothstep(1.,12.,wash));
      float island=length((p-vec2(-99.,-20.))*vec2(1.,.51))-16.;
      island=min(island,length((p-vec2(-77.,24.))*vec2(1.,.65))-7.);
      island=min(island,length((p-vec2(-106.,8.))*vec2(1.,.75))-14.);
      island=min(island,length((p-vec2(-83.,-31.))*vec2(1.,.62))-10.);
      surf+=1.-smoothstep(-1.,1.5,abs(island)+chop);
      col=mix(col,mix(vec3(.96,1.,1.),vec3(.69,.85,.96),night),min(1.,surf)*smoothstep(.15,.83,lace+chop*.39));
      vec2 path=vec2(-99.,-20.)-eye.xz;
      float line=abs(dot(ray.xz,vec2(path.y,-path.x)/max(.1,length(path))));
      float glitter=step(0.,dot(ray.xz,path))*exp(-line*.66)*smoothstep(.47,.79,ripple)*(1.-smoothstep(.84,1.,length(ray.xz)/max(.1,length(path))));
      col+=glitter*vec3(1.,.57,.14)*pulse*night;
      vec3 fog=mix(vec3(.8,.87,.89),vec3(.259,.392,.533),night);
      gl_FragColor=vec4(mix(col,fog,smoothstep(96.,605.,length(ray))),1.);
    }
    `,
  })
  const water = new T.Mesh(geo, shader)
  water.name = 'Atlantic swell'
  group.add(water)
  return (time, night, pulse) => {
    uniforms.time.value = time
    uniforms.night.value = night
    uniforms.pulse.value = pulse
  }
}
