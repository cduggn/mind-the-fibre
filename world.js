import * as T from './lib/three.module.min.js'
import { places, roads, offset, distance, jobs, point } from './sites.js'
import { landmark } from './landmarks.js'
import { works } from './works.js'
import { countryside, quays } from './land.js'
import { makeVehicle } from './machinery.js'
import { driver, scale, tier, passenger } from './sim.js'

export const vec = (x, y, z) => new T.Vector3(x, y, z)
export function seed(s) {
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function terrainTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  const r = seed(91)
  c.fillStyle = '#84934d'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 42000; i++) {
    const x = r() * 512,
      y = r() * 512
    c.fillStyle = i % 3 ? '#1e450f30' : '#f0eb9335'
    c.fillRect(x, y, 0.5 + r() * 2, 1 + r() * 4)
  }
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(340, 340)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  return map
}
function backdrop(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(1950, 44, 20),
    new T.ShaderMaterial({
      uniforms: { winter: { value: 0 } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
    varying vec3 v;
    void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
      fragmentShader: `
   uniform float winter;
   varying vec3 v;
   float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
   float noise(vec2 p){vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);}
   void main(){
    vec3 n=normalize(v);
    float h=max(.0,n.y);
    vec2 p=n.xz/(h+.12)*2.1;
    float f=.5*noise(p)+.25*noise(2.1*p)+.125*noise(4.3*p)+.0625*noise(8.7*p)+.03125*noise(17.5*p);
    float sun=max(dot(n,normalize(vec3(-.69,.79,.53))),.0);
    vec3 sky=mix(vec3(.84,.9,.9),vec3(.17,.48,.75),pow(h,.47));
    vec3 cloud=mix(vec3(.63,.7,.76),vec3(1.,.992,.95),smoothstep(.42,.71,f));
    sky=mix(sky,cloud,smoothstep(.35,.55,f)*smoothstep(.0,.13,h));
    sky+=vec3(1.,.87,.57)*(.4*pow(sun,15.)+pow(sun,500.));
    gl_FragColor=vec4(mix(sky,vec3(.59,.66,.72)+f*.26,winter),1.);
   }`,
    }),
  )
  sky.renderOrder = -2
  scene.add(sky)
  return sky
}
export function createWorld(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    logarithmicDepthBuffer: true,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(68, 1, 0.035, 2130)
  scene.background = new T.Color(0xc9dce6)
  scene.fog = new T.FogExp2(0xcbdfe4, 0.0028)
  const sky = backdrop(scene)
  const random = seed(100)
  const flakes = new T.BufferGeometry()
  const positions = new T.BufferAttribute(
    Float32Array.from({ length: 3900 }, () => random() * 58 - 29),
    3,
  )
  flakes.setAttribute('position', positions)
  const snow = new T.Points(
    flakes,
    new T.PointsMaterial({ color: 0xffffff, size: 0.048, transparent: true, opacity: 0.83 }),
  )
  scene.add(snow)
  const sun = new T.DirectionalLight(0xffedcc, 2.52)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -41, right: 41, top: 41, bottom: -41, near: 1, far: 300 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00015
  sun.shadow.normalBias = 0.021
  scene.add(sun, sun.target, new T.HemisphereLight(0xd8efff, 0xb5a481, 1.92))
  const ground = new T.Mesh(
    new T.PlaneGeometry(6400, 6400),
    new T.MeshStandardMaterial({ map: terrainTexture(), roughness: 1 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.set(380, -0.02, 820)
  ground.receiveShadow = true
  scene.add(ground)
  const blocks = [],
    sites = []
  for (const p of Object.values(places)) {
    if (!p.model) continue
    const model = landmark(p.model)
    model.position.set(p.x, 0, p.z)
    model.rotation.y = p.yaw || 0
    scene.add(model)
    sites.push({ model, p })
    for (const b of model.userData.blocks) blocks.push({ ...b, ...offset(p, b.x, b.z, p.yaw) })
  }
  countryside(scene, seed(394), blocks)
  const city = new T.Group()
  quays(city, seed(892), blocks)
  scene.add(city)
  const fleet = {}
  const tracking = new T.PerspectiveCamera(42, 1.8, 0.5, 2100)
  const feed = new T.Scene()
  const clouds = backdrop(feed)
  clouds.material.uniforms.winter.value = 1
  const airliner = makeVehicle('jet').root
  const light = new T.DirectionalLight(0xffefd0, 1.85)
  light.position.set(-5, 9, 6)
  feed.add(airliner, light, new T.HemisphereLight(0xe4f6ff, 0xa0b0c2, 1.85))
  renderer.info.autoReset = false
  function vehicle(k, g) {
    const t = tier(g.save, k)
    const prev = fleet[k]
    if (!prev || prev.tier !== t) {
      if (prev) scene.remove(prev.root)
      const v = makeVehicle(k, t)
      v.tier = t
      scene.add(v.root)
      fleet[k] = v
    }
    return fleet[k]
  }
  function resize(quality = 'auto') {
    const pixels = innerWidth * innerHeight
    const area = { eco: 1280 * 720, auto: 1920 * 1080, ultra: 2560 * 1440 }[quality]
    const ratio = Math.min(quality === 'ultra' ? 2 : devicePixelRatio, Math.sqrt(area / pixels))
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    sun.castShadow = quality !== 'eco'
  }
  let site
  function sync(g) {
    const winter = g.job?.id === 'snow'
    snow.visible = winter
    sky.material.uniforms.winter.value = Number(winter)
    sun.intensity = winter ? 1.5 : 2.52
    scene.fog.color.set(winter ? 0xc0ced9 : 0xcbdfe4)
    if (winter) ground.material.color.setRGB(3.9, 3.8, 14)
    else ground.material.color.setRGB(1, 1, 1)
    site?.dispose()
    site = works(scene, g, seed(583))
    g.blocks = blocks
    resize(g.save.quality)
    for (const v of Object.values(fleet)) v.root.visible = false
    for (const k of Object.keys(g.actors)) if (k !== 'foot') vehicle(k, g)
    if (g.job?.id === 'snow') vehicle('jet', g)
  }
  function render(g) {
    const k = g.active,
      a = driver(g),
      fly = k === 'plane',
      cinema = g.phase === 'landing' || g.cutscene > 0
    const jet = g.job?.id === 'snow' ? passenger(g) : null
    const inside = !g.camera && !cinema
    for (const [key, v] of Object.entries(fleet)) {
      const pos = key === 'jet' ? jet : g.actors[key]
      v.root.visible =
        !!pos && (!cinema || key === 'jet' || key === 'digger') && distance(a, pos) < (fly ? 1500 : 670)
      if (!v.root.visible) continue
      const load = key === 'digger' && g.loaded
      if (key === 'trailer') v.root.scale.setScalar(g.loaded ? scale(g) : 1)
      v.root.position.set(pos.x, 0.085 + pos.y + (load ? 0.65 * scale(g) : 0), pos.z)
      v.root.rotation.set(pos.pitch || 0, pos.yaw, pos.bank || 0, 'YXZ')
      v.update({
        time: g.time,
        speed: pos.speed,
        inside: inside && key === k,
        tool: g.tool,
        reach: load ? 0 : g.reach,
        lift: load ? 0.25 : g.lift,
        curl: load ? 0.8 : g.curl,
        load: g.time - g.loadedAt < 0.6 && g.tool !== 'grab',
      })
    }
    const gaze = g.look || { x: 0, y: 0 }
    const look = a.yaw + gaze.x
    const rig = fleet[k]
    if (cinema) {
      camera.position.set(jet.x + 17, jet.y + 7, jet.z + 28)
      camera.lookAt(jet.x, jet.y + 2.6, jet.z)
    } else if (k === 'foot') {
      camera.position.set(a.x, 1.72 + Math.sin(g.time * 10) * a.speed * 0.006, a.z)
      camera.rotation.set(gaze.y, look, 0, 'YXZ')
    } else if (inside) {
      camera.position.copy(rig.root.localToWorld(rig.eye.clone()))
      camera.rotation.set((k === 'digger' ? -0.245 : -0.085) + gaze.y + (a.pitch || 0), look, a.bank, 'YXZ')
    } else {
      const r = fly ? 22 : k === 'digger' ? 7 * scale(g) : g.towing === k ? 16 : 9
      const angle = look + (k === 'digger' ? 0.76 : 0)
      const height = fly ? 8 : r * 0.58
      camera.position.set(a.x + r * Math.sin(angle), a.y + height - gaze.y * 7, a.z + r * Math.cos(angle))
      if (g.camera === 2) {
        camera.position.set(a.x, a.y + (fly ? 87 : 21), a.z + 0.01)
        camera.lookAt(a.x, 0, a.z)
      } else camera.lookAt(a.x - Math.sin(a.yaw) * 2, a.y + 1, a.z - Math.cos(a.yaw) * 2)
    }
    sky.position.copy(camera.position)
    scene.fog.density = fly ? 0.00078 : snow.visible ? 0.005 : 0.0025
    if (snow.visible) {
      snow.position.copy(camera.position)
      for (let i = 0; i < positions.count; i++) {
        const fall = g.time * (2 + (i % 4) * 0.7)
        positions.setY(i, 29 - ((i * 7.319 + fall) % 58))
        positions.setX(i, ((i * 17.113 + g.time * 0.85) % 58) - 29)
      }
      positions.needsUpdate = true
    }
    city.visible = distance(a, places.dublin) < (fly ? 1550 : 595)
    for (const { model, p } of sites) model.visible = distance(a, p) < (fly ? 1790 : 770)
    const focus = cinema ? jet : a
    sun.position.set(focus.x - 70, 88, focus.z + 55)
    sun.target.position.set(focus.x, 0, focus.z)
    site.update()
    renderer.info.reset()
    renderer.render(scene, camera)
    if (jet && !cinema && k !== 'plane') {
      const width = Math.round(Math.min(243, Math.max(145, innerWidth * 0.165)))
      const height = Math.round(width / 1.8)
      const left = innerWidth - width - Math.round(Math.min(30, Math.max(8, innerWidth * 0.02)))
      const bottom = innerHeight - height - (innerHeight < 510 ? 55 : 82)
      const frame = [left, bottom, width, height]
      const border = document.getElementById('hold')
      if (border)
        border.style.cssText =
          'left:' + left + 'px;bottom:' + bottom + 'px;width:' + width + 'px;height:' + height + 'px'
      airliner.rotation.copy(fleet.jet.root.rotation)
      tracking.position.set(17, -9, 32)
      tracking.lookAt(0, 2, 0)
      clouds.position.copy(tracking.position)
      renderer.setScissorTest(true)
      renderer.setScissor(...frame)
      renderer.setViewport(...frame)
      renderer.render(feed, tracking)
      renderer.setScissorTest(false)
      renderer.setViewport(0, 0, innerWidth, innerHeight)
    }
  }
  return { renderer, scene, camera, render, sync, resize }
}
