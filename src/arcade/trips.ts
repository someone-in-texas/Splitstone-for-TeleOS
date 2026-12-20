import type { Run } from '../play/run.ts'
import { findRoom } from '../play/levels.ts'
import { pad } from '../util.ts'
import type { Book } from './rules.ts'
export const trips = [
  [
    'carbon.midnight',
    'Match the rails and send the lantern around four stations.',
    'Each rock holds a lever. Look one station clockwise.',
  ],
  [
    'river.mill',
    'Lift a lake and turn the broken wheel.',
    'Jump above, leave someone on the piston and cross below.',
  ],
  [
    'invoice.double',
    'Spot the real ink. Then line up the star.',
    'Turn or slide the window and stamp the fixed dot below.',
  ],
  [
    'pipes.reeds',
    'Trade notes across two banks of organ pipes.',
    'Look across the split. Jump and pound the matching shape.',
  ],
  [
    'invoice.scales',
    'Get the same weight on both scales.',
    'Pass crates across the split to balance the two readings.',
  ],
  [
    'night.relief',
    'Route two trains, swap jobs and bring them back.',
    'Brace both ends. Match the bright rail, then lift the brake.',
  ],
  [
    'night.rooftops',
    'Clear the freight and catch every lantern.',
    'Jump the boxes. Duck under signs. Lean right for speed.',
  ],
] as const
export const tripRoom = (id: number) => findRoom(trips[id][0])!
export const lapTime = (t: number) =>
  Math.floor(t / 3600) + ':' + pad(Math.floor(t / 60) % 60) + '.' + pad(Math.floor(((t % 60) * 100) / 60))
export type Outing = {
  id: number
  players: number
  practice: boolean
  assisted: boolean
  changed: boolean
  seed: number
  time: number
  lamps: number
  bumps: number
  record: boolean
}
export const outingKey = (o: Outing) =>
  [
    o.id,
    o.seed ? 'remix' : 'classic',
    o.practice ? 'practice' : o.assisted ? 'assist' : 'standard',
    o.changed ? 'mixed' : o.players + 'p',
  ].join('/')
export function tripInfo(id: number, count: number, seed: number, practice: boolean, assist: number): Outing {
  return {
    id,
    players: count,
    seed,
    changed: false,
    practice,
    assisted: !!assist,
    time: 0,
    lamps: 0,
    bumps: 0,
    record: false,
  }
}
export function tripTick(g: Run, book: Book) {
  const o = g.outing!
  if (g.crew.count !== o.players) o.changed = true
  if (g.opt.assist) o.assisted = true
  if (!g.w.solved) return false
  if (!o.time) o.time = g.w.t
  if (g.next === null && g.w.celebrate) return false
  const key = outingKey(o)
  o.lamps = g.w.coins.length
  o.bumps = g.w.cart.bumps
  o.record = !book.times[key] || o.time < book.times[key]
  if (o.record) book.times[key] = o.time
  return true
}
