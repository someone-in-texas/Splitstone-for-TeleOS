import type { Bubble } from './story.ts'
import type { Crossing } from './follow.ts'
import { four, seq } from '../util.ts'
import type { RoomDef } from './levels.ts'
import type { Look } from '../looks.ts'
import type { Pose } from '../art/rock.ts'

export type Hero = { id: number; name: string; look: Look; perks: string[] }
export type Body = {
  id: number
  lane: number
  x: number
  y: number
  vx: number
  vy: number
  lastX: number
  lastY: number
  face: number
  ground: boolean
  coyote: number
  buffer: number
  roll: boolean
  brace: boolean
  pound: boolean
  job: string
  park: boolean
  land: number
  hit: number
  hurt: number
  inv: number
  air: number
  stride: number
  hp: number
  blink: number
  carry: number
  launch: number
}
export function body(i: number, lane: number, x: number, y: number): Body {
  return {
    id: i,
    lane,
    x,
    y,
    vx: 0,
    vy: 0,
    lastX: x,
    lastY: y,
    face: 1,
    ground: true,
    coyote: 6,
    buffer: 0,
    roll: false,
    brace: false,
    pound: false,
    job: '',
    park: false,
    land: 0,
    hit: 0,
    hurt: 0,
    inv: 0,
    air: 0,
    stride: 0,
    hp: 2,
    blink: 0,
    carry: -1,
    launch: 0,
  }
}
export function pose(r: Body): Pose {
  return r.hurt
    ? 'ouch'
    : r.pound
      ? 'pound'
      : r.hit
        ? 'hit'
        : r.job || r.brace
          ? 'brace'
          : r.land
            ? 'land'
            : r.roll
              ? 'roll'
              : !r.ground
                ? r.vy < 0
                  ? 'jump'
                  : 'fall'
                : Math.abs(r.vx) > 0.34
                  ? r.stride < 24
                    ? 'step'
                    : 'run'
                  : 'idle'
}
export type Sound =
  | 'answer'
  | 'move'
  | 'select'
  | 'vote'
  | 'medal'
  | 'back'
  | 'switch'
  | 'jump'
  | 'land'
  | 'thump'
  | 'hit'
  | 'tink'
  | 'splash'
  | 'catch'
  | 'job'
  | 'release'
  | 'no'
  | 'yes'
  | 'clear'
  | 'call'
  | 'ping'
  | 'roll'
  | 'chime'
  | 'whistle'
  | 'bell'
  | 'hurt'
  | 'rescue'
  | 'spark'
export type FX = { sound: Sound; rock: number; note: number; pulse: number }
export type Spark = {
  x: number
  y: number
  lane: number
  kind: string
  t: number
  life: number
  dx: number
  dy: number
}
export function roomState(def: RoomDef, variant = 0) {
  const rocks = four((i) =>
    body(i, i % def.lanes, def.lanes === 1 ? 54 + i * 34 : 48 + Math.floor(i / def.lanes) * 36, 136),
  )
  return {
    id: def.id,
    t: 0,
    variant,
    rocks,
    step: 0,
    solved: false,
    reunion: 0,
    celebrate: 0,
    delay: 0,
    hints: 0,
    deaths: 0,
    crossings: [] as Crossing[],
    bar: false,
    coins: [] as number[],
    xp: 0,
    // Position, height, switch detents and electrical latches use integer ticks.
    slots: four(() => 0),
    target: four(() => 0),
    on: four(() => false),
    marked: four(() => -1),
    route: '' as '' | 'graphite' | 'diamond',
    power: {
      tested: [false, false],
      live: false,
      ink: false,
      circuit: false,
      trace: seq(20, () => -1),
      length: 0,
    },
    balance: { deck: seq(6, () => 0), moving: -1, t: 0, hold: 0 },
    enemy: { x: 432, y: 120, vx: 0, phase: 0, timer: 0, hp: 2, open: false, target: -1 },
    parcel: { x: 0, y: 0, vx: 0, t: 0, shape: 0, to: 0, lane: 0, holder: -1, delivered: 0 },
    cart: {
      distance: 0,
      speed: 2.1,
      height: 0,
      vy: 0,
      duck: false,
      stop: 0,
      cleared: -1,
      bumps: 0,
      finish: 0,
      buffer: 0,
    },
    trains: seq(2, () => ({
      point: 1,
      brake: true,
      position: 0,
      index: 0,
      fault: 0,
      arrived: false,
      swapped: false,
    })),
    sorter: { x: 213, target: -1, slot: -1, clock: 0, after: 0, finale: 0, miss: false },
    mill: { level: 0, wet: 0, weight: 0, hits: 0 },
    river: {
      pip: 263,
      dx: 0,
      bounces: 0,
      pod: 300,
      height: 109,
      vx: -1.8,
      vy: -4,
      claw: 0,
      call: 0,
      knocks: 0,
    },
    track: { time: 0, fault: -1, locked: false, glow: 0 },
    glass: { angle: 0, away: false, ink: 4, stamp: 0, bad: 0, marked: -1, star: 0 },
    dialogue: [] as Bubble[],
    chatTime: 0,
    flags: [] as string[],
    ping: { from: -1, to: -1, time: 0, symbol: 0, note: '' },
    pin: '',
  }
}
export type World = ReturnType<typeof roomState>
export type Platform = { x: number; end: number; y: number; rise: number; kind: string; safe: boolean }
export const slab = (x: number, end: number, y = 136, kind = 'ground', rise = 0, safe = true): Platform => ({
  x,
  end,
  y,
  rise,
  kind,
  safe,
})
export function top(p: Platform, x: number) {
  return p.y + p.rise * Math.max(0, Math.min(1, (x - p.x) / (p.end - p.x)))
}
export const near = (r: Body, x: number, reach = 25) => Math.abs(r.x - x) <= reach
export function station(w: World, lane: number) {
  return w.rocks.find((r) => r.lane === lane && !!r.job)
}
export function job(r: Body, name: string, x = r.x, y = r.y) {
  r.job = name
  r.park = false
  r.x = x
  r.y = y
  r.vx = r.vy = 0
  r.ground = true
  r.roll = r.pound = r.brace = false
}
export function spawnFX(lane: number, x: number, y: number, kind: string, n: number, life = 24) {
  return seq(n, (i) => ({
    lane,
    x,
    y,
    kind,
    t: 0,
    life: life + (i % 7),
    dx: Math.sin(724 * i + 1) * (1 + (i % 4) * 0.42),
    dy: -1 - ((i * 7) % 11) * 0.21,
  }))
}
