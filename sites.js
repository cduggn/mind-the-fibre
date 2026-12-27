export const places = {
  town: { x: 0, z: 0, name: 'Charlestown', model: 'village' },
  yard: { x: 112, z: 84, name: 'Ray’s yard', model: 'yard' },
  gaa: { x: -92, z: 90, name: 'Fr O’Hara Park', model: 'gaa' },
  airport: { x: -214, z: 515, name: 'Ireland West Airport', model: 'airport', yaw: 0.18 },
  kilkelly: { x: -542, z: 968, name: 'Kilkelly' },
  aghamore: { x: -265, z: 1410, name: 'Aghamore' },
  knock: { x: -1130, z: 1770, name: 'Knock', model: 'knock' },
  croke: { x: 2220, z: 920, name: 'Croke Park', model: 'croke' },
  dublin: { x: 2150, z: 1275, name: 'Dublin quays', model: 'dublin' },
}
export const coastStart = { x: -1460, z: 310 }
export const roads = [
  [
    [-820, -45],
    [-970, -22],
    [-1110, 49],
    [-1295, 64],
    [-1400, 151],
    [-1448, 248],
    [-1449, 315],
    [-1410, 465],
    [-1300, 520],
  ],
  [
    [-820, -45],
    [-328, -10],
    [-112, 0],
    [0, 0],
    [180, 0],
    [560, -75],
  ],
  [
    [65, -430],
    [65, -30],
    [38, 0],
    [38, 93],
    [-7, 240],
    [-82, 300],
    [-498, 370],
    [-555, 654],
    [-534, 760],
    [-542, 968],
    [-651, 1230],
    [-1000, 1550],
    [-1130, 1770],
    [-1340, 2070],
  ],
  [
    [38, 93],
    [112, 93],
    [247, 174],
    [338, 476],
    [288, 902],
  ],
  [
    [-82, 300],
    [-178, 344],
    [-295, 382],
    [-280, 444],
  ],
  [
    [-542, 968],
    [-389, 1090],
    [-265, 1410],
    [-106, 1485],
    [120, 1460],
  ],
  [
    [-265, 1410],
    [-410, 1570],
    [-727, 1647],
    [-1020, 1740],
    [-1130, 1770],
  ],
  [
    [-112, 0],
    [-196, 42],
    [-196, 138],
    [-7, 240],
  ],
  [
    [180, 0],
    [545, 120],
    [736, 315],
    [1142, 420],
    [1497, 653],
    [1835, 1036],
    [2000, 1100],
    [2150, 1275],
    [2460, 1275],
  ],
  [
    [2070, 1181],
    [2070, 816],
    [2400, 816],
    [2400, 1275],
  ],
]
export function offset(anchor, x, z, yaw = 0) {
  return {
    x: anchor.x + x * Math.cos(yaw) + z * Math.sin(yaw),
    z: anchor.z - x * Math.sin(yaw) + z * Math.cos(yaw),
  }
}
export const airport = (x, z) => offset(places.airport, x, z, places.airport.yaw)
export const forward = (anchor, yaw, d, side = 0) => offset(anchor, side, -d, yaw)
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const bearing = (from, to) => Math.atan2(from.x - to.x, from.z - to.z)
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const east = -Math.PI / 2
export const jobs = [
  {
    id: 'clear',
    title: 'The back site',
    at: 'town',
    local: 'Charlestown',
    fee: 1650,
    tool: 'bucket',
    x: 77,
    z: 19,
    yaw: east,
    n: 6,
    step: 2.1,
    difficulty: 1,
    brief:
      'The surveyor is due after dinner. Grub out the briars along the footprint of a new house off the old N5.',
    verb: 'Clear growth',
  },
  {
    id: 'drain',
    title: 'Under the stand',
    at: 'gaa',
    local: 'Fr O’Hara Park',
    fee: 2300,
    tool: 'ditch',
    x: -22,
    z: -38,
    yaw: east,
    n: 9,
    step: 2.6,
    difficulty: 1,
    brief:
      'Water is pooling in front of the Sarsfields stand. Cut a continuous drainage trench along the touchline before training.',
    verb: 'Cut trench',
  },
  {
    id: 'hedge',
    title: 'The school run',
    at: 'aghamore',
    local: 'Aghamore',
    fee: 2100,
    tool: 'flail',
    x: -29,
    z: 12,
    yaw: east,
    n: 8,
    step: 2.65,
    difficulty: 1,
    brief:
      'The school bus can’t see round the bend. Follow the bend and trim the high bank back to the yellow stakes, leaving the stone wall intact.',
    verb: 'Trim hedge',
  },
  {
    id: 'storm',
    title: 'After Éowyn',
    at: 'knock',
    local: 'Knock village',
    fee: 3400,
    tool: 'grab',
    x: 5,
    z: 10,
    yaw: east,
    n: 7,
    step: 3.1,
    difficulty: 2,
    brief:
      'The storm dropped trees by the shrine coach park. Lift the timber clear so the first coaches can get through.',
    verb: 'Lift timber',
  },
  {
    id: 'apron',
    title: 'Stand three',
    at: 'airport',
    local: 'Knock airport',
    fee: 3750,
    tool: 'grader',
    x: -43,
    z: -52,
    yaw: east,
    n: 8,
    step: 3.4,
    difficulty: 2,
    brief:
      'A new parking stand needs a level base. Make two passes to grade the stone in front of the terminal.',
    verb: 'Level stone',
  },
  {
    id: 'extend',
    title: 'Another hundred yards',
    at: 'airport',
    local: 'Knock airport',
    fee: 5800,
    tool: 'bucket',
    x: 224,
    z: 1,
    yaw: east,
    n: 10,
    step: 3.7,
    difficulty: 3,
    brief:
      'The runway crew need a new formation beyond the eastern end of 08. Dig out the peat and leave a strip for the paving crew.',
    verb: 'Excavate peat',
  },
  {
    id: 'snow',
    title: 'Last flight into Knock',
    at: 'airport',
    local: 'Runway 08',
    fee: 6200,
    tool: 'blade',
    x: -95,
    z: 0,
    yaw: east,
    n: 12,
    step: 5.6,
    difficulty: 3,
    brief:
      'A flight from London is in the hold. Push the last drifts off the centreline. The tower will bring her in once you’re clear.',
    verb: 'Plough snow',
  },
  {
    id: 'pitch',
    title: 'Back to grass',
    at: 'croke',
    local: 'Croke Park',
    fee: 7600,
    tool: 'grader',
    x: -35,
    z: -6,
    yaw: east,
    n: 11,
    step: 3.15,
    difficulty: 3,
    brief:
      'The tour trucks have left the Canal End. Lay two strips of replacement turf in front of the Hogan Stand before the next fixture.',
    verb: 'Lay sod',
  },
  {
    id: 'protest',
    title: 'Convoy on the quays',
    at: 'dublin',
    local: 'Dublin quays',
    fee: 4800,
    tool: 'grab',
    x: -38,
    z: 5,
    yaw: east,
    n: 8,
    step: 3.6,
    difficulty: 2,
    brief:
      'The fuel protesters need a barrier line between the convoy and the crowd. Place the sections along the quay and leave the emergency access open.',
    verb: 'Place barrier',
  },
  {
    id: 'shelter',
    title: 'The second bike shed',
    at: 'dublin',
    local: 'Dublin city',
    fee: 5100,
    tool: 'ditch',
    x: 10,
    z: -7,
    yaw: east,
    n: 6,
    step: 2.4,
    difficulty: 2,
    brief:
      'They want a price for another cycle shelter. Dig the post holes. Your invoice is to fit on one page this time.',
    verb: 'Dig footing',
  },
].map((j) => {
  const p = places[j.at]
  return { ...j, origin: offset(p, j.x, j.z, p.yaw), yaw: j.yaw + (p.yaw || 0) }
})
export function point(job, id) {
  const bend =
    job.id === 'hedge' ? Math.sin(id * 0.52) * 2.5 : job.id === 'extend' ? Math.sin(id * 0.85) * 1.8 : 0
  const second = (job.id === 'pitch' || job.id === 'apron') && id >= Math.ceil(job.n / 2)
  const row = second ? job.n - 1 - id : id
  return forward(job.origin, job.yaw, row * job.step, second ? 4.12 : bend)
}
export const tools = {
  bucket: { name: 'Digging bucket', detail: '450 mm · teeth', price: 0 },
  ditch: { name: 'Trenching bucket', detail: '300 mm · deep cut', price: 0 },
  grader: { name: 'Grading bucket', detail: '1,200 mm · tilt', price: 1400 },
  flail: { name: 'Hedge flail', detail: '950 mm · rotary', price: 1250 },
  grab: { name: 'Hydraulic grab', detail: '1,000 mm · twin jaw', price: 2100 },
  blade: { name: 'Snow blade', detail: '2,200 mm · angled', price: 2500 },
}
export const penalty = {
  ...jobs[1],
  id: 'cones',
  title: 'Collect the cones',
  brief:
    'The club has a job for you after training. Stack the cones on the other side of the touchline. Pat’s offered to supervise.',
  verb: 'Stack cones',
  fee: 0,
  tool: 'grab',
  n: 4,
  step: 4,
}
