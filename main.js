import { icon } from './icons.js'
const $ = (id) => document.getElementById(id)
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
import { jobs, tools, places, point, distance, bearing, wrap } from './sites.js'
import {
  start,
  driver,
  initialSave,
  restore,
  name,
  ready,
  tick,
  target,
  scale,
  tip,
  enter,
  nearest,
  hitch,
  loadTrailer,
  flyFromKnock,
  below,
  survey,
  special,
  flash,
  stock,
  owned,
  buy,
} from './sim.js'
const euro = (n) => '€' + n.toLocaleString('en-IE')
const key = 'rays-plant-hire-1'
let s = initialSave()
try {
  s = restore(JSON.parse(localStorage.getItem(key)))
} catch {}
save()
let game,
  world,
  paused = true,
  onClose,
  loading = false
const dialog = $('dialog')
const keys = new Set()
function save() {
  $('balance').textContent = euro(s.cash)
  $('record').textContent = Object.keys(s.best).length + ' / ' + jobs.length + ' jobs complete'
  try {
    localStorage.setItem(key, JSON.stringify(s))
  } catch {}
}
function dismiss() {
  dialog.close()
  onClose = null
  keys.clear()
}
function panel(title, subtitle, html, close = dismiss, small = false) {
  paused = true
  audio(game, true)
  keys.clear()
  onClose = close
  dialog.className = small ? 'small' : ''
  dialog.innerHTML = `<header><div><div class="kicker">${subtitle}</div><h2>${title}</h2></div><button id="close" class="square" aria-label="Close">${icon('close')}</button></header>${html}`
  $('close').onclick = close
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
dialog.oncancel = (e) => {
  e.preventDefault()
  onClose?.()
}
function board(selected = jobs.find((j) => !s.best[j.id]) || jobs[0], close = dismiss) {
  panel(
    'Job board',
    'Dispatch   /   ' + euro(s.cash),
    `
  <div class="jobs"><div id="list">${jobs
    .map(
      (
        j,
        i,
      ) => `<button data-job="${i}"><span class="num">${s.best[j.id] ? '✓' : String(i + 1).padStart(2, '0')}</span>
    <div><b>${j.title}</b><small>${j.local}</small></div><em>${euro(j.fee)}</em></button>`,
    )
    .join('')}</div>
    <div id="detail"></div>
  </div>
  <div class="hint">Follow the numbered route or take any job now.</div>`,
    close,
  )
  function choose(j) {
    const hired = !s.owned.includes(j.tool)
    const bonus = s.seen.includes(j.id)
    const next = jobs.find((row) => !s.best[row.id])
    const tool = tools[j.tool]
    dialog
      .querySelectorAll('[data-job]')
      .forEach((btn) => btn.classList.toggle('selected', jobs[btn.dataset.job] === j))
    $('detail').innerHTML =
      `<div class="kicker">${next === j ? 'Recommended · ' : ''}${['', 'Easy', 'Skilled', 'Expert'][j.difficulty]}</div>
    <h3>${j.title}</h3><p>${j.brief}</p>
    <section>
      <div class="line">Work <b>${j.verb} · ${j.n} sections</b></div>
      <div class="line">Fitted tool <b>${tool.name}</b></div>
      <div class="line">Tool hire <b>${hired ? euro(Math.round(tool.price * 0.15)) : 'Owned'}</b></div>
      ${bonus ? '<div class="line">Aerial survey <strong>+€300</strong></div>' : ''}
      <div class="line">Take home <strong>${euro(j.fee + (bonus ? 300 : 0) - (hired ? Math.round(tool.price * 0.15) : 0))}</strong></div>
      <button id="take" class="wide action primary">Start job ${icon('next')}</button>
    </section>`
    $('take').onclick = () => deploy(j)
  }
  dialog.querySelectorAll('[data-job]').forEach((btn) => (btn.onclick = () => choose(jobs[btn.dataset.job])))
  choose(selected)
  $('list').querySelector('.selected').scrollIntoView({ block: 'nearest' })
}
$('jobs').onclick = () => board()
$('hud').innerHTML = `
 <div id="status" class="glass"><span class="micro" id="location"></span><b id="task" class="display"></b>
 <div id="workTrack"><i></i></div></div>
 <div class="utils">
 <button id="cam" aria-label="Change camera" title="Camera · V">${icon('camera')}</button>
 <button id="map" aria-label="Map" title="Map · M">${icon('map')}</button>
 <button id="switch" aria-label="Vehicles" title="Vehicles · Tab">${icon('wheel')}</button>
 <button id="pause" aria-label="Pause" title="Pause · Escape">${icon('pause')}</button>
 </div>
 <div class="glass" id="hint"></div><div id="msg" hidden></div>
 <div id="speed" class="glass"></div>
 <div id="fps" class="glass" hidden></div>
 <div id="hold" hidden><span>In the hold</span></div><div id="jet"><div class="micro">Ireland West Airport · 08</div><h2>Cleared to land</h2></div>`
let raf = 0,
  last = 0,
  acc = 0
function resume() {
  dismiss()
  paused = false
  last = performance.now()
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(loop)
}
function home() {
  paused = true
  cancelAnimationFrame(raf)
  dismiss()
  $('home').hidden = false
  $('drive').hidden = true
  game = null
}
async function deploy(j, flight = false) {
  if (loading) return
  loading = true
  panel('Starting up', 'Ray’s Plant Hire', '<p>Loading the yard and checking the hydraulics…</p>', home, true)
  try {
    const { createWorld } = await import('./world.js')
    if (!world) world = createWorld($('world'))
    game = start(s, j)
    if (flight) flyFromKnock(game)
    $('drive').className = ''
    $('drive').hidden = false
    $('home').hidden = true
    world.sync(game)
    resume()
  } catch (err) {
    game = null
    console.error(err)
    panel(
      'Couldn’t start 3D',
      'Renderer',
      '<p>This game needs hardware-accelerated WebGL 2. Try a current browser with graphics acceleration enabled.</p>',
      home,
      true,
    )
  } finally {
    loading = false
  }
}
let taps = 0
$('flag').onclick = () => {
  if (++taps % 3) return
  if (!s.finds.includes('99')) s.finds.push('99')
  save()
  panel(
    'The 99 van',
    'Keys are in the yard',
    '<p>It’s parked beside the digger. Pick the van in Vehicles and try the outside camera.</p><p>There’s a match special too. Sound the horn three times in the parked county coach.</p><button class="wide action primary" id="van">Take the van</button>',
    dismiss,
    true,
  )
  $('van').onclick = async () => {
    await deploy(null)
    if (game) {
      enter(game, 'ice')
      game.camera = 1
    }
  }
}
$('roam').onclick = () => deploy(null)
$('fly').onclick = () => deploy(null, true)
function pay() {
  save()
  const { job, pay } = game
  const next = jobs.find((j) => !s.best[j.id])
  panel(
    'Job complete',
    job.local,
    `<h3>${job.title}</h3>
   <div class="line">Agreed fee <b>${euro(job.fee)}</b></div>
   <div class="line">Tool hire <b>−${euro(pay.rent)}</b></div>
   ${pay.bonus ? '<div class="line">Aerial survey <b>€300</b></div>' : ''}
   <div class="line">Earned <strong>${euro(pay.pay)}</strong></div>
   <div class="line">Balance <strong>${euro(s.cash)}</strong></div>
   ${next ? '' : '<p>All ten contracts complete. Ray’s books are full.</p>'}
   <button id="more" class="action primary wide">Job board</button>
   <button id="end" class="action wide">Main menu</button>`,
    home,
    true,
  )
  $('more').onclick = () => {
    home()
    board()
  }
  $('end').onclick = home
}
function pause() {
  if (paused || !game || game.phase === 'paid') return
  panel(
    'Paused',
    game.job?.title || 'Free roam',
    `
   <button id="resume" class="wide action primary">Resume</button>
   <button id="controls" class="wide action">Controls</button>
   <button id="options" class="wide action">Settings</button>
   <button id="reset" class="wide action">Restart ${game.job ? 'job' : 'free roam'}</button>
   <button id="quit" class="wide action">Main menu</button>`,
    resume,
    true,
  )
  $('resume').onclick = resume
  $('reset').onclick = () => deploy(game.job, game.active === 'plane')
  $('quit').onclick = home
  $('controls').onclick = () => help(resume)
  $('options').onclick = () => settings(resume)
}
$('pause').onclick = pause
const held = (...names) => names.some((k) => keys.has(k))
function input() {
  return {
    drive: finger.y || Number(held('KeyW', 'ArrowUp')) - Number(held('KeyS', 'ArrowDown')),
    turn: finger.x || Number(held('KeyA', 'ArrowLeft')) - Number(held('KeyD', 'ArrowRight')),
    lift: Number(held('KeyR')) - Number(held('KeyF')),
    extend: Number(held('KeyI')) - Number(held('KeyK')),
    assist: held('KeyX'),
    work: held('Space'),
  }
}
function camera() {
  if (game.active === 'foot') return
  game.look = null
  game.camera = (game.camera + 1) % 3
}
$('cam').onclick = camera
window.addEventListener('keydown', (e) => {
  if (paused) return
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
  keys.add(e.code)
  if (e.repeat) return
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault()
    pause()
    return
  }
  if (game.phase !== 'play') return
  switch (e.code) {
    case 'KeyH':
      if (s.sound) horn()
      special(game)
      break
    case 'KeyC':
      game.look = null
      break
    case 'KeyV':
      camera()
      break
    case 'KeyE':
      enter(game)
      game.look = null
      break
    case 'KeyT':
      hitch(game)
      break
    case 'KeyB':
      loadTrailer(game)
      break
    case 'KeyL':
      if (game.active === 'plane') game.approach = 0
      break
    case 'Space':
      if (game.active === 'plane') {
        survey(game)
        save()
      }
      break
    case 'KeyJ':
      board(game.scouted, resume)
      break
    case 'KeyM':
      mapPanel()
      break
    case 'Tab':
      switchPanel()
      break
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', pause)
window.addEventListener('resize', () => world?.resize(s.quality))
function touchHint(g) {
  const k = g.active
  updateText('use', k === 'digger' ? 'Work' : k === 'plane' ? 'Survey' : k === 'foot' ? 'Enter' : 'Step out')
  $('lineup').hidden = k !== 'digger' || !g.job
  $('altUp').hidden = $('altDown').hidden = k !== 'plane' && (k !== 'digger' || !!g.job)
  if (k === 'plane') return driver(g).y > 1 ? 'Fly over a job and tap Survey' : 'Hold forward to take off'
  if (k !== 'digger') return k === 'foot' ? 'Walk to a cab to enter' : 'Steer with the pad'
  if (!g.job) return 'Use the wheel icon to change vehicles'
  if (g.tool !== g.job.tool) return 'Fit the ' + tools[g.job.tool].name
  if (ready(g)) return 'Hold Work to ' + (g.carrying ? 'set down' : g.job.verb.toLowerCase())
  return 'Hold Line up to reach the next mark'
}
function instruction(g) {
  const a = driver(g)
  if (g.active === 'plane') {
    if (g.approach != null) return 'Final approach · Runway 08'
    if (a.y === 0) return 'Hold <kbd>W</kbd> for takeoff · <kbd>V</kbd> camera'
    const j = below(g)
    return j
      ? `<kbd>Space</kbd> Survey ${j.title} · <kbd>J</kbd> job board`
      : '<kbd>A D</kbd> bank · <kbd>R F</kbd> altitude · <kbd>L</kbd> return to Knock'
  }
  if (g.active === 'foot') {
    const k = nearest(g)
    return distance(a, g.actors[k]) < 4.7
      ? `<kbd>E</kbd> Enter ${name(g, k)}`
      : 'Walk to a vehicle or press Tab'
  }
  if (g.active !== 'digger') {
    return ['bus', 'ice'].includes(g.active)
      ? 'WASD drive · E step out'
      : `<kbd>T</kbd> ${g.towing === g.active ? 'Unhitch' : 'Couple'} trailer · <kbd>B</kbd> ${g.loaded ? 'Unload' : 'Load'} digger`
  }
  if (!target(g)) return '<kbd>WASD</kbd> Move · <kbd>E</kbd> Step out · <kbd>J</kbd> Jobs'
  if (g.tool !== g.job.tool) return 'Open Vehicles and fit the ' + tools[g.job.tool].name
  if (ready(g))
    return (
      '<strong>In reach</strong> · Hold <kbd>Space</kbd> to ' +
      (g.carrying ? 'set down' : g.job.verb.toLowerCase())
    )
  const p = target(g),
    v = tip(g)
  const diff = wrap(bearing(a, p) - a.yaw + Math.atan2(0.44 * scale(g), distance(a, p)))
  const hint =
    Math.abs(diff) > 0.29
      ? diff > 0
        ? 'Steer left'
        : 'Steer right'
      : distance(a, p) > distance(a, v)
        ? 'Move forward'
        : 'Reverse'
  return `${hint} · ${distance(v, p).toFixed(1)} m · Hold <kbd>X</kbd> to line up`
}
function updateText(id, content) {
  const el = $(id)
  if (el.textContent !== content) el.textContent = content
}
let lastHint
function hud(g) {
  const a = driver(g),
    j = g.job
  if (!g.gpsAt || g.time >= g.gpsAt) {
    mini($('gps'), g)
    markers(g)
    g.gpsAt = g.time + 0.1
  }
  $('hold').hidden = j?.id !== 'snow' || g.active === 'plane'
  $('drive').classList.toggle('cinema', g.phase === 'landing')
  updateText(
    'location',
    j ? j.local + ' · ' + g.done + '/' + j.n : g.active === 'plane' ? 'Aerial survey' : 'Free roam',
  )
  updateText('task', j?.title || name(g))
  $('workTrack').hidden = !j
  if (j) $('workTrack').firstChild.style.width = ((g.done + g.progress) / j.n) * 100 + '%'
  $('msg').hidden = g.time >= g.until
  updateText('msg', g.notice)
  const hint = touch ? touchHint(g) : instruction(g)
  if (hint !== lastHint) {
    $('hint').innerHTML = hint + '<small>WASD to move · Drag to look · Tab for vehicles</small>'
    lastHint = hint
  }
  const speed = Math.round(Math.abs(a.speed) * 3.6)
  const detail =
    g.active === 'plane'
      ? Math.round(a.y) + ' m altitude'
      : g.active === 'digger'
        ? tools[g.tool].name
        : name(g)
  $('speed').innerHTML = `<b class="display">${speed}</b>km/h<small>${detail}</small>`
}
function loop(now) {
  if (paused) return
  const dt = Math.max(0, now - last)
  last = now
  acc += Math.min(0.15, dt / 1000)
  const i = input()
  while (acc >= 1 / 60) {
    tick(game, i, 1 / 60)
    acc -= 1 / 60
  }
  world.render(game)
  audio(game, paused)
  monitor(dt)
  hud(game)
  if (game.phase === 'paid') pay()
  else raf = requestAnimationFrame(loop)
}

function garage() {
  panel(
    'My fleet',
    euro(s.cash) + ' available',
    `
 <p>Ray starts with a 2.7 t Lu Gann, a High Lough 4×4 and a plant trailer. Purchases replace the smaller machine. Tool hire comes out of each job until you own the tool.</p>
 <div class="rows">${stock
   .map((a, i) => {
     const has = owned(s, a),
       locked = a.level > s[a.id] + 1
     const label = has ? 'Owned' : locked ? 'Buy 6 t first' : euro(a.price)
     return `<button class="machine" data-buy="${i}" ${has || locked || s.cash < a.price ? 'disabled' : ''}>
     <div><b>${a.name}</b><small>${a.detail}</small></div><strong>${label}</strong>
   </button>`
   })
   .join('')}</div>
 <div id="confirm"><p class="note">Select an upgrade to review the purchase.</p></div>
 <button class="action primary wide" id="board">Job board</button>`,
  )
  dialog.querySelectorAll('[data-buy]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const item = stock[btn.dataset.buy]
        $('confirm').innerHTML =
          `<button class="action wide" id="purchase">Buy ${item.name} for ${euro(item.price)}</button>`
        $('purchase').onclick = () => {
          if (buy(s, item)) save()
          garage()
        }
        $('purchase').scrollIntoView({ block: 'nearest' })
      }),
  )
  $('board').onclick = () => board()
}
$('garage').onclick = garage
function action(f) {
  if (game.phase !== 'play') return
  f(game)
  game.look = null
  resume()
}
function switchPanel() {
  if (game.phase !== 'play') return
  const g = game,
    a = driver(g)
  const available = Object.keys(g.actors).filter((k) => k !== 'trailer')
  const attachments = [...new Set([...s.owned, g.job?.tool].filter(Boolean))]
  const pulling = ['pickup', 'tractor'].includes(g.active)
  panel(
    'Vehicles',
    name(g),
    `
  <div class="rows">${available
    .map(
      (k) => `<button class="machine" data-vehicle="${k}" ${k === g.active ? 'disabled' : ''}>
  <div><b>${name(g, k)}</b><small>${k === g.active ? 'Current' : k === 'foot' ? 'Step down beside the cab' : Math.round(distance(a, g.actors[k])) + ' m away'}</small></div>
  </button>`,
    )
    .join('')}</div>
  ${g.active === 'digger' ? `<p>Quick hitch</p><div class="rows">${attachments.map((k) => `<button class="machine ${k === g.tool ? 'fitted' : ''}" data-tool="${k}"><b>${tools[k].name}</b>${k === g.job?.tool ? '<strong>Job tool</strong>' : ''}</button>`).join('')}</div>` : ''}
  ${pulling ? `<div class="rows"><button class="action" id="couple">${g.towing === g.active ? 'Unhitch' : 'Couple'} trailer</button><button class="action" id="load">${g.loaded ? 'Unload' : 'Load'} digger</button></div>` : ''}
  ${g.active === 'bus' ? '<button class="action wide" id="hooter">Sound the horn</button>' : ''}
  ${g.active === 'plane' ? '<button class="action wide" id="land">Return to Knock</button>' : ''}
  <button class="wide action" id="dispatch">Job board</button>`,
    resume,
  )
  dialog
    .querySelectorAll('[data-vehicle]')
    .forEach(
      (btn) =>
        (btn.onclick = () =>
          action((g) => enter(g, btn.dataset.vehicle === 'foot' ? null : btn.dataset.vehicle))),
    )
  dialog.querySelectorAll('[data-tool]').forEach(
    (btn) =>
      (btn.onclick = () =>
        action((g) => {
          g.tool = btn.dataset.tool
          g.progress = 0
          flash(g, tools[g.tool].name + ' attached')
        })),
  )
  if (pulling) {
    $('couple').onclick = () => action(hitch)
    $('load').onclick = () => action(loadTrailer)
  }
  if ($('hooter'))
    $('hooter').onclick = () => {
      if (s.sound) horn()
      special(g)
      if (!g.sign) resume()
    }
  if ($('land')) $('land').onclick = () => action((g) => (g.approach = 0))
  $('dispatch').onclick = () => board(g.scouted, resume)
}
$('switch').onclick = switchPanel
let drag
const canvas = $('world')
canvas.onpointerdown = (e) => {
  if (paused) return
  canvas.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: game.look || { x: 0, y: 0 } }
}
canvas.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId || paused) return
  game.look = {
    x: drag.start.x - (e.clientX - drag.x) * 0.006,
    y: Math.max(-0.8, Math.min(0.85, drag.start.y - (e.clientY - drag.y) * 0.006)),
  }
}
canvas.onlostpointercapture = () => (drag = null)
canvas.ondblclick = () => (game.look = null)
import { mini, chart } from './gps.js'
$('hud').insertAdjacentHTML(
  'beforeend',
  '<canvas id="gps" width="276" height="276" aria-label="Local map"></canvas><div id="markers"></div>',
)
$('gps').onclick = $('map').onclick = () => mapPanel()
function mapPanel(city = driver(game).x > 1500) {
  if (game.phase !== 'play') return
  panel(
    'Site map',
    'Survey · North up',
    `
 <div class="mapView">
 <canvas id="chart" width="1030" height="790"></canvas>
 <div><button id="county" class="action wide">${city ? 'View Mayo' : 'View Dublin'}</button>
 <p class="note">Select a number to open the job. The blue dot marks Ray. Roads and distances are compressed for play. Map references © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>.</p>
 ${jobs.map((j, i) => (j.origin.x > 1500 === city ? `<button class="link" data-map="${i}"><strong>${i + 1}</strong> ${j.title}</button>` : '')).join('')}
 <button id="resume" class="wide action primary">Back to cab</button></div></div>`,
    resume,
  )
  const points = chart($('chart'), game, city)
  $('chart').onclick = (e) => {
    const r = e.target.getBoundingClientRect()
    const at = points.find(
      (p) =>
        Math.hypot(
          p.x - ((e.clientX - r.left) * 1030) / r.width,
          p.y - ((e.clientY - r.top) * 790) / r.height,
        ) < 36,
    )
    if (at) board(at.j, resume)
  }
  dialog
    .querySelectorAll('[data-map]')
    .forEach((btn) => (btn.onclick = () => board(jobs[btn.dataset.map], resume)))
  $('county').onclick = () => mapPanel(!city)
  $('resume').onclick = resume
}
function markers(g) {
  const a = driver(g)
  if (g.active !== 'plane' || a.y < 5) {
    $('markers').replaceChildren()
    return
  }
  const distinct = new Set(),
    tags = []
  for (const j of [...jobs].sort((a, b) => distance(a.origin, driver(g)) - distance(b.origin, driver(g)))) {
    if (distinct.has(j.at)) continue
    if (distance(a, j.origin) > 1100) continue
    const p = world.camera.position.clone().set(j.origin.x, 7, j.origin.z).project(world.camera)
    if (p.z < -1 || p.z > 1 || Math.abs(p.x) > 0.86 || Math.abs(p.y) > 0.76) continue
    const x = (p.x + 1) * 50,
      y = (1 - p.y) * 50
    if (tags.some((t) => Math.abs(t.x - x) < 15 && Math.abs(t.y - y) < 8)) continue
    distinct.add(j.at)
    tags.push({ x, y, j })
  }
  $('markers').innerHTML = tags
    .map(
      ({ x, y, j }) =>
        `<div style="left:${x}%;top:${y}%">${j.local} · ${Math.round(distance(j.origin, a))} m</div>`,
    )
    .join('')
}
import { unlock, audio, horn } from './engine.js'
function refreshSound() {
  $('sound').innerHTML = icon(s.sound ? 'sound' : 'mute')
  $('sound').setAttribute('aria-label', s.sound ? 'Mute' : 'Unmute')
}
function mute() {
  s.sound = !s.sound
  save()
  refreshSound()
}
refreshSound()
$('sound').onclick = mute
window.addEventListener('pointerdown', unlock, { once: true })
window.addEventListener('keydown', unlock, { once: true })
$('full').hidden = !document.fullscreenEnabled
$('full').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen().catch(() => ($('full').hidden = true))
}
function help(close = dismiss) {
  panel(
    'How to play',
    'Operator’s handbook',
    `
 <p><strong>In the cab</strong> · WASD or arrows drive and turn. Hold Space to use the tool over the green mark. Advance to each stake. Hold X to line up automatically. The grab needs a second stroke to set down its load. I and K extend and retract the arm. R and F raise and lower it. Drag to look around. C centres the view. V changes camera.</p>
 <p><strong>On the ground</strong> · Stop and press E to get out. Walk up to another vehicle and press E to enter. Tab opens the vehicle and attachment list. T couples the trailer, B loads or unloads nearby plant. H sounds the horn.</p>
 <p><strong>In flight</strong> · Hold W to take off. A and D bank, R and F change height. V switches to the overhead survey view. Press Space above a site for a €300 bonus. J opens jobs and L returns you to Knock.</p>
 <p><strong>On the move</strong> · M opens the map. Escape pauses. On phones use the steering pad, action button and vehicle menu. Progress saves on this browser after each job.</p>
 <button class="action primary wide" id="ok">Got it</button>`,
    close,
    true,
  )
  $('ok').onclick = close
}
function settings(close = dismiss) {
  panel(
    'Settings',
    'Display and audio',
    `
 <p>Render resolution</p>
 ${[
   ['eco', 'Economy', '720p budget · shadows off'],
   ['auto', 'Balanced', '1080p budget · shadows on'],
   ['ultra', 'High', '1440p budget · supersampling'],
 ]
   .map(
     ([value, label, desc]) =>
       `<button data-q="${value}" class="machine wide ${s.quality === value ? 'fitted' : ''}"><div><b>${label}</b><small>${desc}</small></div><strong>${s.quality === value ? 'Selected' : ''}</strong></button>`,
   )
   .join('')}
 <p class="note">The game fits the pixel budget to your screen shape. If frame times climb above 16.7 ms, try a lower setting.</p>
 <button class="wide action" id="stats">Performance display · ${s.stats ? 'On' : 'Off'}</button>
 <button class="wide action" id="volume">Sound · ${s.sound ? 'On' : 'Off'}</button>
 <button class="wide action primary" id="ok">Done</button>`,
    close,
    true,
  )
  dialog.querySelectorAll('[data-q]').forEach(
    (btn) =>
      (btn.onclick = () => {
        s.quality = btn.dataset.q
        save()
        world?.resize(s.quality)
        settings(close)
      }),
  )
  $('stats').onclick = () => {
    s.stats = !s.stats
    save()
    settings(close)
  }
  $('volume').onclick = () => {
    mute()
    settings(close)
  }
  $('ok').onclick = close
}
$('help').onclick = () => help()
$('settings').onclick = () => settings()
let times = [],
  spent = 0
function monitor(dt) {
  $('fps').hidden = !s.stats
  if (!s.stats) return
  times.push(dt)
  spent += dt
  if (spent < 1300) return
  const slow = times.sort((a, b) => a - b)[Math.ceil(times.length * 0.95) - 1]
  const info = world.renderer.info.render
  updateText(
    'fps',
    Math.round((times.length * 1000) / spent) +
      ' FPS · p95 ' +
      slow.toFixed(1) +
      ' ms · ' +
      canvas.width +
      '×' +
      canvas.height +
      ' · ' +
      info.calls +
      ' draws · ' +
      Math.round(info.triangles / 1000) +
      'k tris',
  )
  times = []
  spent = 0
}
const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0
if (touch) document.body.classList.add('touch')
$('hud').insertAdjacentHTML(
  'beforeend',
  `
 <div id="pad" class="glass"><span>▲</span><span>◀</span><span>▶</span><span>▼</span><i></i></div>
 <div id="touchActions"><button id="lineup">Line up</button><button id="altUp">Up</button><button id="altDown">Down</button><button id="use"></button></div>`,
)
const finger = { x: 0, y: 0 }
const pad = $('pad')
function movePad(e) {
  if (finger.id !== e.pointerId) return
  const b = pad.getBoundingClientRect(),
    x = e.clientX - b.left - b.width / 2,
    y = e.clientY - b.top - b.height / 2
  const radius = Math.hypot(x, y)
  const factor = Math.min(1, (b.width * 0.28) / Math.max(radius, 1))
  pad.lastChild.style.transform = `translate(${x * factor}px,${y * factor}px)`
  const dead = Math.max(8, radius * 0.35)
  finger.x = Math.abs(x) > dead ? -Math.sign(x) : 0
  finger.y = Math.abs(y) > dead ? -Math.sign(y) : 0
}
pad.onpointerdown = (e) => {
  finger.id = e.pointerId
  pad.setPointerCapture(e.pointerId)
  movePad(e)
}
pad.onpointermove = movePad
pad.onlostpointercapture = () => {
  finger.id = null
  finger.x = finger.y = 0
  pad.lastChild.style.transform = ''
}
for (const [id, code] of [
  ['lineup', 'KeyX'],
  ['altUp', 'KeyR'],
  ['altDown', 'KeyF'],
  ['use', 'Space'],
]) {
  const btn = $(id)
  btn.onpointerdown = (e) => {
    if (paused) return
    btn.setPointerCapture(e.pointerId)
    if (code === 'Space' && game.active === 'plane') {
      survey(game)
      save()
    } else if (code === 'Space' && game.active !== 'digger') {
      enter(game)
      game.look = null
    } else keys.add(code)
  }
  btn.onlostpointercapture = () => keys.delete(code)
}
