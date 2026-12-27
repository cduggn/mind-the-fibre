import { createPlan } from './plan.js'
import { icon } from './icons.js'
const $ = (id) => document.getElementById(id)
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
import { jobs, tools, places, penalty, distance, bearing, wrap } from './sites.js'
import {
  start,
  driver,
  initialSave,
  review,
  atCoast,
  inspect,
  dump,
  breakable,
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
  finger.x = finger.y = 0
  finger.id = null
  drag = null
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
function board(selected = jobs.find((j) => !(j.id in s.best)) || jobs[0], close = dismiss) {
  panel(
    'Job board',
    (s.owed ? 'Next job unpaid   /   ' : 'Dispatch   /   ') + euro(s.cash),
    `
  <div class="jobs"><div id="list">${(s.owed ? [penalty, ...jobs] : jobs)
    .map(
      (
        j,
        i,
      ) => `<button data-job="${jobs.indexOf(j)}"><span class="num">${j.id in s.best ? '✓' : j === penalty ? '★' : String(jobs.indexOf(j) + 1).padStart(2, '0')}</span>
    <div><b>${j.title}</b><small>${j.local}</small></div><em>${s.owed ? 'Unpaid' : euro(j.fee)}</em></button>`,
    )
    .join('')}</div>
    <div id="detail"></div>
  </div>
  <div class="hint">${s.owed ? 'One unpaid job due. Collect the club cones or finish any other job.' : 'Follow the numbered route or take any job now.'}</div>`,
    close,
  )
  function choose(j) {
    const hired = !s.owed && !s.owned.includes(j.tool)
    const bonus = !s.owed && s.seen.includes(j.id)
    const next = jobs.find((row) => !(row.id in s.best))
    const tool = tools[j.tool]
    dialog
      .querySelectorAll('[data-job]')
      .forEach((btn) => btn.classList.toggle('selected', (jobs[btn.dataset.job] || penalty) === j))
    $('detail').innerHTML =
      `<div class="kicker">${next === j ? 'Recommended · ' : ''}${['', 'Easy', 'Skilled', 'Expert'][j.difficulty]}</div>
    <h3>${j.title}</h3><p>${j.brief}</p>
    <section>
      <div class="line">Work <b>${j.verb} · ${j.n} sections</b></div>
      <div class="line">Fitted tool <b>${tool.name}</b></div>
      <div class="line">Tool hire <b>${s.owed ? 'Covered' : hired ? euro(Math.round(tool.price * 0.15)) : 'Owned'}</b></div>
      ${bonus ? '<div class="line">Aerial survey <strong>+€300</strong></div>' : ''}
      <div class="line">Take home <strong>${euro(s.owed ? 0 : j.fee + (bonus ? 300 : 0) - (hired ? Math.round(tool.price * 0.15) : 0))}</strong></div>
      <button id="take" class="wide action primary">Start job ${icon('next')}</button>
    </section>`
    $('take').onclick = () => deploy(j)
  }
  dialog
    .querySelectorAll('[data-job]')
    .forEach((btn) => (btn.onclick = () => choose(jobs[btn.dataset.job] || penalty)))
  choose(s.owed && selected === jobs.find((j) => !(j.id in s.best)) ? penalty : selected)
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
 <div id="belt">
 <button id="exit">Step out · E</button><button id="dig">Dig · Q</button><button id="tip">Tip soil · G</button><button id="hydraulics">Arm controls</button><button id="align"></button>
 <button id="inspect">Inspect · F</button><button id="moss">Call Moss</button><button id="radio">Radio</button><button id="day"></button><button id="light"></button><button id="steer">Steering pad</button></div>
 <div id="levers" class="glass" hidden></div><div id="caption" hidden><b>Ray</b> <span id="line"></span></div>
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
  document.body.classList.remove('clean', 'steer')
}
const overhead = new URLSearchParams(location.search).get('view') === 'plan'
function usePlan(reason, err) {
  if (err) console.warn(reason, err)
  // A canvas that has held a WebGL context cannot switch to Canvas 2D.
  const next = canvas.cloneNode(false)
  canvas.replaceWith(next)
  canvas = next
  bindControls()
  world?.renderer?.dispose()
  world = createPlan(canvas, reason)
}
async function openWorld() {
  if (overhead) return usePlan('Overhead view')
  let gl
  try {
    gl =
      canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance', alpha: true }) ||
      canvas.getContext('webgl2')
  } catch (err) {
    return usePlan('WebGL 2 unavailable', err)
  }
  if (!gl || gl.isContextLost()) return usePlan('WebGL 2 unavailable')
  let module
  try {
    module = await import('./world.js')
  } catch (err) {
    return usePlan('3D files unavailable', err)
  }
  try {
    world = module.createWorld(canvas, gl)
  } catch (err) {
    usePlan('3D could not start', err)
  }
}
function recover(reason, err) {
  usePlan(reason, err)
  world.sync(game)
  flash(game, reason + ' · Continuing overhead', 4)
  world.render(game)
}
async function deploy(j, flight = false) {
  if (loading) return
  loading = true
  panel('Starting up', 'Mind the Fibre', '<p>Loading the yard and checking the hydraulics…</p>', home, true)
  try {
    if (!world) await openWorld()
    if (!dialog.open) return
    game = start(s, j)
    belt.dataset.kind = ''
    if (flight === 'coast') atCoast(game)
    else if (flight) flyFromKnock(game)
    $('drive').className = ''
    $('drive').hidden = false
    $('home').hidden = true
    try {
      world.sync(game)
      if (world.plan && !overhead) flash(game, world.plan + ' · Playing overhead', 3)
    } catch (err) {
      if (world.plan) throw err
      recover('3D scene unavailable', err)
    }
    resume()
  } catch (err) {
    console.error(err)
    home()
    panel(
      'Couldn’t open the site',
      'Mind the Fibre',
      '<p id="startupError"></p><button id="retry" class="wide action primary">Try again</button>',
      home,
      true,
    )
    $('startupError').textContent = err.message || 'The game did not finish loading.'
    $('retry').onclick = () => deploy(j, flight)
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
$('shore').onclick = () => deploy(null, 'coast')
$('roam').onclick = () => deploy(null)
$('fly').onclick = () => deploy(null, true)
function pay() {
  save()
  const { job, pay } = game
  const next = jobs.find((j) => !(j.id in s.best))
  panel(
    'Job complete',
    job.local,
    `<h3>${job.title}</h3>
   ${game.free ? '<p>Community work completed. The club has signed off your unpaid shift.</p>' : '<div class="line">Agreed fee <b>' + euro(job.fee) + '</b></div>'}
   ${game.fine ? '<div class="line">Fines already paid <b>' + euro(game.fine) + '</b></div>' : ''}
   ${s.owed ? '<p>Property damage reported. Your next job is unpaid.</p>' : ''}
   <div class="line">Tool hire <b>−${euro(pay.rent)}</b></div>
   ${pay.bonus ? '<div class="line">Aerial survey <b>€300</b></div>' : ''}
   <div class="line">Earned <strong>${euro(pay.pay)}</strong></div>
   <div class="line">Balance <strong>${euro(s.cash)}</strong></div>
   ${next ? '' : '<p>All ten contracts complete. Ray’s books are full.</p>'}
   <button id="more" class="action primary wide">Job board</button>
   <button id="checkWork" class="action wide">Walk the finished site</button>
   <button id="end" class="action wide">Main menu</button>`,
    home,
    true,
  )
  $('more').onclick = () => {
    home()
    board()
  }
  $('checkWork').onclick = () => {
    review(game)
    resume()
  }
  $('end').onclick = home
}
function pause() {
  if (paused || !game || game.phase === 'paid') return
  panel(
    'Paused',
    game.job?.title || 'Free roam',
    `
   ${world.plan ? '<p class="note">' + world.plan + (overhead ? '' : ' · Overhead view') + '</p>' : ''}
   <button id="resume" class="wide action primary">Resume</button>
   <button id="controls" class="wide action">Controls</button>
   <button id="options" class="wide action">Settings</button>
   <button id="reset" class="wide action">Restart ${game.job ? 'job' : 'free roam'}</button>
   <button id="quit" class="wide action">Main menu</button>`,
    resume,
    true,
  )
  $('resume').onclick = resume
  $('reset').onclick = () => deploy(game.job, game.coastal ? 'coast' : game.active === 'plane')
  $('quit').onclick = home
  $('controls').onclick = () => help(resume)
  $('options').onclick = () => settings(resume)
}
$('pause').onclick = pause
const held = (...names) => names.some((k) => keys.has(k))
function input() {
  const g = game,
    a = driver(g),
    walking = g.active === 'foot'
  const axis = (positive, negative) => Number(held(positive)) - Number(held(negative))
  let drive = finger.y || Number(held('KeyW', 'ArrowUp')) - Number(held('KeyS', 'ArrowDown'))
  let turn = finger.x || axis('ArrowLeft', 'ArrowRight') || (walking ? 0 : axis('KeyA', 'KeyD'))
  const strafe = walking ? axis('KeyD', 'KeyA') : 0
  if (drive || turn || strafe || (g.blocked && g.pathStarted < g.time - 0.25)) g.walkTo = null
  if (walking && g.walkTo) {
    const diff = wrap(bearing(a, g.walkTo) - a.yaw)
    turn = Math.max(-1, Math.min(1, diff * 4))
    if (distance(a, g.walkTo) < 0.47) {
      g.walkTo = null
      turn = 0
    } else drive = Math.abs(diff) < 0.34 ? 1 : 0
  }

  return {
    drive,
    turn,
    strafe,
    run: held('ShiftLeft', 'ShiftRight'),
    jump: held('Space'),
    swing: axis('KeyU', 'KeyO'),
    curl: axis('BracketRight', 'BracketLeft'),
    lift: axis('KeyR', 'KeyF'),
    extend: axis('KeyI', 'KeyK'),
    assist: held('KeyX'),
    dig: held('KeyQ') || g.autoDig === 'dig',
    work: held('Space') || g.autoDig === 'work',
  }
}
function stepOut() {
  enter(game)
  game.autoDig = null
  game.walkTo = null
  game.look = null
  game.zoom = 1
  keys.clear()
}
function tapTool(manual = false) {
  if (game.active !== 'digger') return
  if (game.soil && !breakable(game) && (!ready(game) || manual)) {
    dump(game)
    return
  }
  game.autoDig = !manual && ready(game) ? 'work' : 'dig'
  game.autoStop = game.time + 2.5
  game.latched = false
}
function callDog() {
  game.called = !game.called
  game.say = 'dog'
  game.fx = 'whistle'
  flash(game, game.called ? 'Moss · Here' : 'Moss · Heel')
}
function radio() {
  s.sound = true
  s.radio = (s.radio + 1) % 3
  refreshSound()
  save()
  flash(game, ['Radio off', 'West FM · 80s synth pop', 'Atlantic · 90s guitar'][s.radio])
}
function sun() {
  game.night = !game.night
  game.lights = game.night
  flash(game, game.night ? 'Blue hour · Lights on' : 'Daylight')
}
function lamp() {
  game.lights = !game.lights
  flash(game, game.lights ? 'Lights on' : 'Lights off', 1.25)
}
function camera() {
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
    case 'KeyG':
      game.autoDig = null
      dump(game)
      break
    case 'KeyF':
      inspect(game)
      break
    case 'KeyN':
      radio()
      break
    case 'KeyY':
      sun()
      break
    case 'KeyZ':
      document.body.classList.toggle('clean')
      break
    case 'KeyH':
      if (game.active === 'foot') {
        callDog()
        break
      }
      if (s.sound) horn()
      special(game)
      break
    case 'KeyC':
      game.look = null
      game.zoom = game.lens = 1
      game.align = true
      break
    case 'KeyV':
      camera()
      break
    case 'KeyE':
      stepOut()
      break
    case 'KeyT':
      hitch(game)
      break
    case 'KeyB':
      loadTrailer(game)
      break
    case 'KeyL':
      if (game.active === 'plane') game.approach = 0
      else lamp()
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
  updateText('use', k === 'digger' ? 'Work' : k === 'plane' ? 'Survey' : k === 'foot' ? 'Jump' : 'Step out')
  $('lineup').hidden = k !== 'digger' || !target(g)
  $('altUp').hidden = $('altDown').hidden = k !== 'plane' && (k !== 'digger' || !!g.job)
  if (k === 'plane') return driver(g).y > 1 ? 'Fly over a job and tap Survey' : 'Hold forward to take off'
  if (k !== 'digger') return k === 'foot' ? 'Walk to a cab to enter' : 'Steer with the pad'
  if (!target(g)) return 'Dig anywhere · Open Arm controls to swing'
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
      : 'Click to walk · Shift to run · F to inspect'
  }
  if (g.active !== 'digger') {
    return ['bus', 'ice'].includes(g.active)
      ? 'WASD drive · E step out'
      : `<kbd>T</kbd> ${g.towing === g.active ? 'Unhitch' : 'Couple'} trailer · <kbd>B</kbd> ${g.loaded ? 'Unload' : 'Load'} digger`
  }
  if (breakable(g)) return breakable(g).label + ' · <kbd>Q</kbd> demolish · €750 fine'
  if (g.soil) return '<kbd>U O</kbd> Swing · Right-click to tip'
  if (!target(g)) return 'Click to dig · Scroll for reach · <kbd>U O</kbd> Swing'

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
const belt = $('belt')
function syncBelt(g) {
  const k = g.active
  if (belt.dataset.kind !== k) {
    belt.dataset.kind = k
    const foot = k === 'foot'
    $('exit').hidden = k === 'plane' && driver(g).y > 1
    $('inspect').hidden = $('moss').hidden = !foot
    $('radio').hidden = foot
    $('dig').hidden = $('tip').hidden = k !== 'digger'
    $('levers').hidden = true
    $('hydraulics').hidden = k !== 'digger'
    $('speed').hidden = foot
    if (foot) $('msg').hidden = true
  }
  $('exit').hidden = k === 'plane' && driver(g).y > 1
  const walk = k === 'foot'
  updateText(
    'exit',
    walk ? (distance(driver(g), g.actors[nearest(g)]) < 4.7 ? 'Enter · E' : 'Find a cab') : 'Step out · E',
  )
  updateText(
    'radio',
    !s.sound ? 'Sound off' : s.radio === 1 ? 'West FM · 80s' : s.radio === 2 ? 'Atlantic · 90s' : 'Radio off',
  )
  updateText('dig', k === 'digger' && breakable(g) ? 'Demolish' : 'Dig · Q')
  $('tip').disabled = !g.soil
  $('align').hidden = k !== 'digger' || Math.abs(g.swing) < 0.04
  if (!$('align').hidden)
    updateText(
      'align',
      'Centre ' + Math.round((Math.abs(g.swing) * 180) / Math.PI) + '° ' + (g.swing > 0 ? 'L' : 'R'),
    )
  updateText('tip', g.soil ? 'Tip soil · G' : 'Empty')
  updateText('light', g.lights ? 'Lights off' : 'Lights on')
  updateText('day', g.night ? 'Daylight' : 'Blue hour')
}
$('exit').onclick = () => {
  if (game.active === 'foot' && distance(driver(game), game.actors[nearest(game)]) >= 4.7) switchPanel()
  else stepOut()
}
$('radio').onclick = radio
$('moss').onclick = callDog
$('inspect').onclick = () => inspect(game)
$('dig').onclick = () => tapTool(true)
$('tip').onclick = () => dump(game)
$('light').onclick = lamp
$('align').onclick = () => {
  game.align = true
  game.look = null
}
$('day').onclick = sun
$('hydraulics').onclick = () => {
  $('levers').hidden = !$('levers').hidden
}
$('steer').onclick = () => document.body.classList.toggle('steer')
$('levers').innerHTML = [
  ['Swing left', 'U'],
  ['Swing right', 'O'],
  ['Raise', 'R'],
  ['Lower', 'F'],
  ['Extend', 'I'],
  ['Retract', 'K'],
  ['Curl', ']'],
  ['Open', '['],
  ['Work', 'Space'],
  ['Line up', 'X'],
]
  .map(([label, key]) => `<button data-hold="${key}">${label}<kbd>${key}</kbd></button>`)
  .join('')
for (const btn of $('levers').children) {
  const name = btn.dataset.hold
  const key = { '[': 'BracketLeft', ']': 'BracketRight', Space: 'Space' }[name] || 'Key' + name
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId)
    keys.add(key)
  }
  btn.onlostpointercapture = () => keys.delete(key)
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
  syncBelt(g)
  $('caption').hidden = !g.caption || !(g.time < g.quietUntil)
  updateText('line', g.caption || '')
  if (g.dirty) {
    save()
    g.dirty = false
  }
  $('hold').hidden = j?.id !== 'snow' || g.active === 'plane' || !!g.pay
  $('drive').classList.toggle('cinema', g.phase === 'landing')
  updateText(
    'location',
    j
      ? j.local + ' · ' + g.done + '/' + j.n
      : g.active === 'plane'
        ? 'Aerial survey'
        : g.coastal
          ? 'Atlantic coast'
          : 'Free roam',
  )
  updateText('task', g.active === 'foot' ? 'On foot' : j?.title || name(g))
  $('workTrack').hidden = !j || !!g.pay
  if (j) $('workTrack').firstChild.style.width = ((g.done + g.progress) / j.n) * 100 + '%'
  $('msg').hidden = g.time >= g.until
  updateText('msg', g.notice)
  const hint = touch || document.body.classList.contains('steer') ? touchHint(g) : instruction(g)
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
  if (
    game.autoDig &&
    (game.latched ||
      game.autoStop < game.time ||
      (game.autoDig === 'work' && !ready(game)) ||
      (game.carrying && game.autoDig === 'dig'))
  )
    game.autoDig = null
  if (world.plan) world.render(game)
  else if (world.renderer.getContext().isContextLost()) recover('3D connection lost')
  else {
    try {
      world.render(game)
    } catch (err) {
      recover('3D scene interrupted', err)
    }
  }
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
let canvas = $('world')
bindControls()
function bindControls() {
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerdown = (e) => {
    if (paused || game.phase !== 'play') return
    if (e.button === 2) {
      if (game.active === 'digger') {
        game.autoDig = null
        dump(game)
      }
      if (game.active === 'foot') inspect(game)
      return
    }
    canvas.setPointerCapture(e.pointerId)
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: game.time,
      yaw: driver(game).yaw,
      start: game.look || { x: 0, y: 0 },
    }
  }
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId || paused) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (Math.hypot(dx, dy) < 5 && !drag.moved) return
    drag.moved = true
    const foot = game.active === 'foot'
    game.walkTo = null
    if (foot) driver(game).yaw = wrap(drag.yaw - dx * 0.006)
    game.look = {
      x: foot ? 0 : drag.start.x - dx * 0.006,
      y: Math.max(-0.85, Math.min(0.78, drag.start.y - dy * 0.006)),
    }
  }
  canvas.onpointerup = (e) => {
    if (!drag || paused || !game || drag.id !== e.pointerId || drag.moved) return
    const k = game.active
    if (k === 'digger') tapTool()
    if (k === 'foot') {
      if (world.plan) {
        game.walkTo = world.destination(e.clientX, e.clientY)
        game.pathStarted = game.time
        game.inspectUntil = 0
        return
      }
      const c = world.camera
      const p = c.position
        .clone()
        .set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, 0.55)
        .unproject(c)
        .sub(c.position)
        .normalize()
      if (p.y < -0.01) {
        const dest = c.position.clone().addScaledVector(p, -c.position.y / p.y)
        game.walkTo = dest
        game.pathStarted = game.time
        game.inspectUntil = 0
      }
    }
  }
  canvas.onlostpointercapture = () => (drag = null)
  canvas.onwheel = (e) => {
    e.preventDefault()
    if (paused) return
    const d = Math.sign(e.deltaY)
    if (game.active === 'digger' && !e.shiftKey) game.reach = Math.min(1, Math.max(0, game.reach - d * 0.09))
    else if (game.camera === 0 && game.active !== 'foot')
      game.lens = Math.max(1, Math.min(2.1, (game.lens || 1) - d * 0.1))
    else game.zoom = Math.max(0.56, Math.min(2, (game.zoom || 1) + d * 0.11))
  }
}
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
    const p = world.plan
      ? world.project(j.origin)
      : world.camera.position.clone().set(j.origin.x, 7, j.origin.z).project(world.camera)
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
window.addEventListener('pointerdown', unlock)
window.addEventListener('keydown', unlock)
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
 <p><strong>Mouse or touch</strong> · Drag to look. Click the ground to walk. In the digger, scroll to change reach, click to use the bucket and right-click to tip. Open Steering pad to drive or Arm controls to move individual levers.</p>
 <p><strong>In the cab</strong> · WASD or arrows move the tracks. Turn the cab with U and O, then press C to face forward. R and F lift and lower the boom. I and K change reach. The bracket keys open and curl the bucket.</p>
 <p><strong>On contract</strong> · Hold Space to work on green. Hold X to line up. The grab needs a second stroke at the drop point. Q digs off the plan. Swing away and press G to tip the soil. Knock down a structure and you’ll pay up to €750 and owe a free job.</p>
 <p><strong>On foot</strong> · E gets you out or into a nearby vehicle. WASD to walk, Shift to run, Space to jump. Right-click or press F to inspect. Press H to call Moss. Tab opens Vehicles. T couples the trailer and B loads or unloads the digger.</p>
 <p><strong>In flight</strong> · Hold W to take off. A and D bank, R and F change height. Press V for an aerial view, Space to survey a site and J to take the job. L returns you to Knock.</p>
 <p><strong>Out and about</strong> · V changes camera. Y switches daylight and blue hour. L toggles lights on the ground. N changes the radio and H sounds the horn. M opens the map. Z hides or shows the display. Escape pauses.</p>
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
 ${game ? '' : '<button id="mode" class="wide action">' + (overhead ? 'Try automatic 3D' : 'Use overhead view without WebGL') + '</button>'}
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
 <button class="wide action" id="speech">Ray’s voice · ${s.voice ? 'On' : 'Off'}</button>
 <button class="wide action" id="volume">Sound · ${s.sound ? 'On' : 'Off'}</button>
 <button class="wide action primary" id="ok">Done</button>`,
    close,
    true,
  )
  if ($('mode'))
    $('mode').onclick = () => {
      location.search = overhead ? '?view=auto' : '?view=plan'
    }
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
  $('speech').onclick = () => {
    s.voice = !s.voice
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
  const info = world.renderer?.info.render
  updateText(
    'fps',
    Math.round((times.length * 1000) / spent) +
      ' FPS · p95 ' +
      slow.toFixed(1) +
      ' ms · ' +
      canvas.width +
      '×' +
      canvas.height +
      (info
        ? ' · ' + info.calls + ' draws · ' + Math.round(info.triangles / 1000) + 'k tris'
        : ' · Overhead'),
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
    } else if (code === 'Space' && game.active !== 'digger' && game.active !== 'foot') {
      stepOut()
    } else keys.add(code)
  }
  btn.onlostpointercapture = () => keys.delete(code)
}
