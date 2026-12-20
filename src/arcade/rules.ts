import type { Ledger } from './dash.ts'
import type { Almanac } from './moon.ts'
import { four, wrap } from '../util.ts'
import type { RoomDef, Scene } from '../play/levels.ts'
import type { Run } from '../play/run.ts'
export const families = ['Special Delivery', 'The Floor Is Basalt', 'Crystal Radio']
export const instructions = [
  'Get the geodes into the matching carts.',
  'Raise a path for the next rock.',
  'Pass the pulse through every crystal.',
]
export const units = ['loads', 'steps', 'songs']
export const quantity = (family: number, n: number) =>
  n + ' ' + (n === 1 ? units[family].slice(0, -1) : units[family])
export const medals = ['No medal', 'Bronze', 'Silver', 'Gold']
export const specimens = [
  'Ribbon agate',
  'Satin spar',
  'Blue spinel',
  'Olivine',
  'Thunderegg',
  'Fire opal',
  'Clear quartz',
  'Sunstone',
  'Ametrine',
]
export const boardNames = [
  'Parcel Falls',
  'Reversing Yard',
  'Twin Tunnels',
  'Warm Updraft',
  'Switchback',
  'Crater Relay',
  'First Light',
  'Forked Beam',
  'Echo Chamber',
]
export const Rule = {
  classic: 0,
  gold: 1,
  lights: 2,
  rush: 3,
  air: 4,
  chain: 5,
  duo: 6,
  shuffle: 7,
  time: 8,
} as const
export const twists = [
  'Classic',
  'Gold Rush',
  'Night Lights',
  'Rush Hour',
  'Low Gravity',
  'Chain Reaction',
  'Double Shift',
  'Switcheroo',
  'Borrowed Time',
]
const variants = [
  ['Standard rules'],
  ['Every fourth delivery, step or song scores twice.'],
  ['Score while the marquee shines for double points.'],
  [
    'Faster belts, more drops. Keep the chutes clear!',
    'The foam rises faster. Land on the bright columns.',
    'Fast pulses! Watch for a red cross on a bad turn.',
  ],
  [
    'Geodes float and bounce higher. Catch in the air for a bonus.',
    'Big floaty jumps. Pound for bonus points.',
    'Fly higher. Route each beam around an extra bend.',
  ],
  [
    'Pass every geode through a chute before loading.',
    'Pound the gold pillar. A plain landing lets you try again.',
    'Each turn flips the NEXT mirror too. Work left to right.',
  ],
  [
    'Geodes arrive in pairs. Split the load.',
    'Land on both gold pillars to reveal the next pair.',
    'Two pulses! A feeds B while D feeds C.',
  ],
  [
    'Carts change decks every three loads. Check the flags.',
    'The stones drift and the lead changes every two pairs.',
    'Towers take turns sending FIRST. Watch the arrows.',
  ],
  [
    'Earn 3 seconds per load, up to 150 seconds of play.',
    'Earn 2 seconds per step, up to 150 seconds of play.',
    'Earn 8 seconds per song, up to 150 seconds of play.',
  ],
]
export const twistText = (twist: number, family: number, practice = false) =>
  practice && twist === Rule.time
    ? 'Untimed. Earn a bonus with every successful move.'
    : variants[twist][family] || variants[twist][0]
export const boardTime = (id: number, twist: number) => (twist === Rule.time ? 60 : roundSeconds[id])
export const themes: Scene[] = [
  'office',
  'graphite',
  'mine',
  'basalt',
  'night',
  'river',
  'diamond',
  'night',
  'gallery',
]
export const flavor = [
  'Pass through the center chute.',
  'Belts reverse. Watch for cart swaps!',
  'Two chutes lead to four decks.',
  'Land on lit stones to lift the other lane.',
  'The higher ledges trade sides.',
  'Twin peaks. Look out for moving ledges!',
  'Turn mirrors to connect both sockets.',
  'Split the light at the prism.',
  'Guide the echo back through the gate.',
]
export const roundSeconds = [80, 90, 95, 80, 90, 100, 90, 100, 110]
export const defaultBook = () => ({
  version: 1,
  moon: {} as Almanac,
  dash: {} as Ledger,
  medals: boardNames.map(() => 0),
  bests: {} as Record<string, number>,
  marks: {} as Record<string, number>,
  times: {} as Record<string, number>,
  played: 0,
  stars: 0,
})
export type Book = ReturnType<typeof defaultBook>
export const unlocked = (book: Book, id: number) =>
  id >= 0 && id < 9 && (id % 3 === 0 || book.medals[id - 1] > 0)
export function board(id: number): RoomDef {
  const family = Math.floor(id / 3),
    index = id % 3
  return {
    id: 'round.' + id,
    stage: 0,
    kind: (['delivery', 'basalt', 'radio'] as const)[family],
    name: boardNames[id],
    scene: themes[id],
    length: family === 0 && index === 1 ? 360 : 320,
    lanes: (family === 0 && index === 2) || family === 2 ? 4 : 2,
    next: '',
    goal: instructions[family],
    hints: [],
  }
}
export type Package = {
  id: number
  color: number
  lane: number
  x: number
  y: number
  vx: number
  vy: number
  age: number
  held: number
  loadUntil: number
  pipe: number
  to: number
  exit: number
  passed: number
  parked: boolean
  bonus: boolean
}
export type Relay = {
  points: number[][]
  mirrors: number[][]
  target: number[]
  angles: number[]
  fork: number[][]
  cursor: number
  powered: boolean
  reflection: number
  cooldown: number
  mistakes: number
}
export function arcState(id: number, count: number, practice = false, variant = 0, twist = 0) {
  const family = Math.floor(id / 3),
    index = id % 3
  const total = boardTime(id, twist) * 60
  return {
    id,
    family,
    index,
    practice,
    variant,
    twist,
    players: count,
    changed: false,
    assisted: practice,
    total,
    remaining: total,
    score: 0,
    progress: 0,
    perfect: 0,
    misses: 0,
    streak: 0,
    longest: 0,
    finish: false,
    record: false,
    help: 0,
    flash: 0,
    lastPoints: 0,
    lastBy: -1,
    quiet: 0,
    shine: four(() => ({ loads: 0, air: 0, passes: 0, steps: 0, pounds: 0, mirrors: 0, lights: 0 })),
    extra: 0,
    loads: [] as Package[],
    loadId: 0,
    wait: 0,
    passes: 0,
    air: 0,
    saves: 0,
    flips: 0,
    flipped: false,
    steps: [0, 0],
    lifts: [1, twist === Rule.duo ? 1 : 0],
    start: [0, 0],
    rise: [0, 0],
    foam: [-1, -1],
    bubbles: four(() => 0),
    swapped: false,
    led: false,
    relays: [] as Relay[],
    current: -1,
    twin: -1,
    route: [0, 1, 2, 3],
    beam: four(() => 0),
    countdown: 0,
    pending: 0,
    clean: true,
    starts: 0,
    combo: 0,
  }
}
export type Round = ReturnType<typeof arcState>
export function thresholds(a: Round) {
  const multi = a.players > 1
  const bronze = [3, 3, 3, 7, 8, 9, 1, 1, 1][a.id]
  const silver = [8, 8, 7, 16, 18, 19, 3, 2, 2][a.id] + (multi ? [2, 6, 1][a.family] : 0)
  const gold = [16, 15, 13, 27, 30, 31, 6, 4, 3][a.id] + (multi ? [4, 10, 2][a.family] : 0)
  return [bronze, silver, gold]
}
export const targetChain = (a: Round) => (a.family === 2 ? [1, 2] : a.family === 1 ? [4, 8] : [3, 5])
export function award(a: Round) {
  const [bronze, silver, gold] = thresholds(a),
    [silverCombo, goldCombo] = targetChain(a)
  if (a.progress < bronze) return 0
  if (a.practice || a.progress < silver || a.longest < silverCombo) return 1
  return a.progress >= gold && a.longest >= goldCombo ? 3 : 2
}
// Progress and best chain are independent. Once the chain is earned, losing
// a geode or missing a landing cannot take that part of the target away.
export function nextMedal(a: Round) {
  const earned = award(a)
  if (earned === (a.practice ? 1 : 3)) return
  return {
    medal: medals[earned + 1],
    goal: thresholds(a)[earned],
    chain: earned ? targetChain(a)[earned - 1] : 0,
  }
}
export function medalHint(a: Round) {
  const next = nextMedal(a)
  if (!next) return a.practice ? 'Try a timed round for Silver and Gold.' : 'Gold! Every target cleared.'
  const needs = []
  if (a.progress < next.goal) needs.push(quantity(a.family, next.goal))
  if (a.longest < next.chain) needs.push('a ' + next.chain + 'x chain')
  return next.medal + ' needs ' + needs.join(' and ')
}
export function recordId(a: Round) {
  return [
    a.id,
    a.practice ? 'practice' : a.assisted ? 'assist' : 'standard',
    a.twist,
    a.changed ? 'mixed' : a.players + 'p',
  ].join('/')
}
export function bankResult(a: Round, b: Book) {
  const k = recordId(a)
  b.played++
  a.record = a.score > (b.bests[k] || 0)
  if (a.record) b.bests[k] = a.score
  const earned = award(a),
    old = b.medals[a.id]
  b.medals[a.id] = Math.max(b.medals[a.id], earned)
  b.stars += Math.max(0, b.medals[a.id] - old)
  const mark = a.id + '/' + a.twist
  b.marks[mark] = Math.max(b.marks[mark] || 0, earned)
}
export function scoreEvent(g: Run, base: number, id: number, clean = true) {
  const a = g.arc!
  a.progress++
  a.streak = clean ? a.streak + 1 : 0
  if (clean) a.perfect++
  a.longest = Math.max(a.streak, a.longest)
  const bonus = 1 + Math.min(a.streak, 8) * 0.1
  a.lastPoints = Math.round(
    base * bonus * ((a.twist === 1 && a.progress % 4 === 0) || (a.twist === 2 && marquee(g)) ? 2 : 1),
  )
  if (a.twist === Rule.time) {
    const bonus = [3, 2, 8][a.family]
    const delta = Math.max(
      0,
      Math.min(60 * bonus, a.total - a.remaining, 9000 - g.w.t - a.remaining + (a.family === 2 ? 0 : 1)),
    )
    if (a.practice) a.lastPoints += bonus * 25
    else if (delta && !a.finish) {
      a.remaining += delta
      a.extra = delta
    }
  }
  a.score += a.lastPoints
  a.flash = 46
  a.lastBy = id
  g.fx('chime', g.w.rocks[id], wrap(a.streak - 1, 5), 1)
}
export function timer(g: Run) {
  const a = g.arc!
  if (a.finish) return
  if (a.players !== g.crew.count) a.changed = true
  if (g.opt.assist) a.assisted = true
  if (a.flash) {
    a.flash--
    if (!a.flash) a.extra = 0
  }
  if (!a.practice && --a.remaining <= 0) {
    a.finish = true
    g.fx('bell', undefined, 4)
  }
  const t = a.remaining
  if (!a.practice && t > 0 && t <= 300 && t % 60 === 0) g.fx('ping', undefined, 5 - t / 60)
  if (a.quiet) a.quiet--
}

export const marquee = (g: Run) => g.w.t % 240 < 90

export function contribution(n: number, singular: string, plural = singular + 's') {
  return n ? n + ' ' + (n === 1 ? singular : plural) : ''
}
// Each rock gets a moment on the podium, even if it only caught one pass.
export function highlights(a: Round) {
  return a.shine.map((s) => {
    if (a.family === 0) {
      if (s.passes > s.loads) return contribution(s.passes, 'pass', 'passes')
      return contribution(s.loads, 'load') || contribution(s.air, 'air catch', 'air catches')
    }
    if (a.family === 1) return contribution(s.pounds, 'stomp') || contribution(s.steps, 'step')
    return contribution(s.lights, 'tower lit', 'towers lit') || contribution(s.mirrors, 'turn')
  })
}
