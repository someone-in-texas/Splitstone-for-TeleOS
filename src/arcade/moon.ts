import { K, type Input } from '../input.ts'
import { four, clamp, lerp, seeded, seq } from '../util.ts'
import type { FX, Sound } from '../play/world.ts'
import type { Options } from '../settings.ts'
import type { Crew } from '../play/crew.ts'

export const courts = ['Lantern Lake', 'The ferry', 'High five', 'Crosswind', 'Two moons', 'Summer festival']
export const directions = [
  'Ring all five bells with the seedpod. Follow the landing mark.',
  'The bells drift on their ropes. Lean toward the next bell.',
  'Three bells hang high. Time a leap just before the catch.',
  'Watch the pennants. The wind changes every few seconds.',
  'Two seedpods in play! Pick a side and share the shore.',
  'A different court every 15 seconds. Finish with two pods.',
]
export const duration = 75 * 60
export const feet = 279,
  catchHeight = 237
export const medals = [5, 15, 28]
export const grade = (rings: number, practice = false) =>
  Math.min(practice ? 1 : 3, medals.filter((n) => rings >= n).length)
export type Results = { points: number; rings: number; best: number }
export type Almanac = Record<string, Results>
export const keyFor = (id: number, group: string, count: number | string) =>
  id + '/' + group + '/' + (count === 'mixed' ? count : count + 'p')
export function scores(value: unknown) {
  const results: Almanac = {}
  if (typeof value !== 'object' || !value) return results
  for (const [key, entry] of Object.entries(value)) {
    if (!/^[0-5][/](standard|assist|practice)[/](mixed|[1-4]p)$/.test(key)) continue
    if (
      !entry ||
      ![entry.points, entry.rings, entry.best].every((n) => Number.isSafeInteger(n) && n >= 0 && n < 1e12)
    )
      continue
    results[key] = { points: entry.points, rings: entry.rings, best: entry.best }
  }
  return results
}

const runner = () => ({
  x: 320,
  vx: 0,
  face: 1,
  swing: 0,
  jump: 0,
  catch: 0,
  roll: false,
  was: false,
  id: -1,
  land: 0,
})
const seedpod = (id: number) => ({
  id,
  x: 320,
  y: 72,
  vx: 0,
  vy: 0,
  wait: id ? 152 : 36,
  landing: 320,
  eta: 0,
  hit: -1,
  high: false,
  spin: 0,
  tail: [] as number[][],
  last: -1,
  passes: 0,
})
export type Pod = ReturnType<typeof seedpod>
export type Bell = { x: number; y: number; idx: number; lit: boolean; high: boolean; flash: number }
export type Effect = {
  x: number
  y: number
  age: number
  kind: 'ring' | 'splash' | 'catch' | 'spark' | 'fire'
  hue: number
  value: string
}
const gravity = 0.153
export const range = (opt: Options, up: boolean) => 35 + opt.assist * 7 + (up ? 16 : 0)
export function wind(rule: number, t: number) {
  return rule === 3 ? Math.sin(t * 0.018) * 0.032 : 0
}
export function bellPosition(i: number, stage: number, rule: number, t: number, shift: number) {
  const glide = rule === 1 ? Math.sin(t * 0.023 + i * 1.61 + shift) * 37 : 0
  const high = rule === 2 && (stage + i) % 2 === 0
  return {
    x: 88 + i * 116 + glide,
    y: high ? 75 : rule === 1 ? 125 + 12 * Math.cos(t * 0.037 + i * 2) : i % 2 ? 139 : 117,
    high,
  }
}
function step(b: { x: number; y: number; vx: number; vy: number }, rule: number, t: number) {
  b.vx = clamp(b.vx + wind(rule, t), -5.45, 5.45)
  b.x += b.vx
  if (b.x < 15) {
    b.x = 30 - b.x
    b.vx = Math.abs(b.vx)
  }
  if (b.x > 625) {
    b.x = 1250 - b.x
    b.vx = -Math.abs(b.vx)
  }
  b.y += b.vy
  b.vy += gravity
}
// Forecast the same reflection and wind model used in play. A late catch
// or a bell hit may change the next forecast. No input depends on sound.
function ruleAt(court: number, t: number) {
  return court === 5 ? Math.floor(t / 900) % 5 : court
}
export function predict(b: Pod, id: number, t: number) {
  const future = { x: b.x, y: b.y, vx: b.vx, vy: b.vy }
  let n = 0
  while ((future.y < catchHeight || future.vy < 0) && n < 128) step(future, ruleAt(id, t + n + 1), t + ++n)
  b.landing = future.x
  b.eta = n
}
export class Court {
  id: number
  seed: number
  practice: boolean
  players: number
  assisted: boolean
  changed = false
  frames = 0
  pods = [seedpod(0)]
  hands = four(runner)
  bells: Bell[] = []
  events: Effect[] = []
  fx: FX[] = []
  score = 0
  rings = 0
  songs = 0
  streak = 0
  longest = 0
  team = 0
  high = 0
  drops = 0
  catches = 0
  returns = four(() => 0)
  reset = 0
  party = 0
  reshuffle = 0
  record = false
  finish = false
  shift = 0
  private lastRule = 0
  get rule() {
    return ruleAt(this.id, this.frames)
  }
  get remaining() {
    return Math.max(duration - this.frames, 0)
  }
  get medal() {
    return grade(this.rings, this.practice)
  }
  get key() {
    return keyFor(
      this.id,
      this.practice ? 'practice' : this.assisted ? 'assist' : 'standard',
      this.changed ? 'mixed' : this.players,
    )
  }
  constructor(id: number, seed: number, practice: boolean, crew: Crew, opt: Options) {
    this.id = id
    this.seed = seed
    this.practice = practice
    this.players = crew.count
    this.assisted = !!opt.assist
    this.shift = seeded(seed)(6.28)
    this.lastRule = this.rule
    this.join(crew)
    if (this.rule === 4) this.pods.push(seedpod(1))
    this.bells = seq(5, (idx) => ({
      idx,
      lit: false,
      flash: 0,
      ...bellPosition(idx, 0, this.rule, 0, this.shift),
    }))
    for (const b of this.pods) this.serve(b)
  }
  private sound(sound: Sound, rock = -1, note = 0, pulse = 0) {
    this.fx.push({ sound, rock, note, pulse })
  }
  private effect(x: number, y: number, hue: number, kind: Effect['kind'], value = '') {
    this.events.push({ x, y, hue, age: 0, kind, value })
  }
  private join(crew: Crew) {
    for (const [i, h] of this.hands.entries()) {
      const id = crew.seats[i]
      if (h.id === id) continue
      if (this.frames) this.changed = true
      const position = crew.people.indexOf(i)
      const x = this.frames ? (i + 0.5) * 160 : Math.round(((position + 0.5) * 640) / crew.count)
      Object.assign(h, runner(), { x, id, face: x > 320 ? -1 : 1 })
    }
  }
  private serve(b: Pod) {
    const crew = this.hands.filter((h) => h.id >= 0)
    const next = crew[(b.id + this.drops) % crew.length]
    b.x = clamp(next.x, 40, 600)
    b.y = 73
    b.vx = b.vy = 0
    b.hit = b.last = -1
    b.passes = 0
    b.high = false
    b.tail = []
    // After a splash serve into a gap: a recoverable run for a nearby
    // player and no endless scoring by a row of unattended controllers.
    if (this.drops) {
      const rng = seeded(this.seed + this.drops * 3683 + b.id)
      let nearest = -1,
        spot = b.x
      for (let j = 0; j < 24; j++) {
        b.x = 45 + ((j * 23 + rng(16) + this.shift * 33) % 550)
        predict(b, this.id, this.frames + b.wait)
        const room = Math.min(...crew.map((h) => Math.abs(b.landing - h.x)))
        const score = room > 63 ? 200 - Math.abs(room - 96) : room
        if (score > nearest) {
          nearest = score
          spot = b.x
        }
      }
      b.x = spot
    }
    predict(b, this.id, this.frames + b.wait)
  }
  private run(f: Input, i: number, opt: Options) {
    const p = this.hands[i],
      dir = f.x
    if (p.jump) p.jump--
    if (p.swing) p.swing--
    if (p.catch) p.catch--
    if (p.land) p.land--
    if (p.swing === 1) p.land = 6
    if (f.press & (K.a | K.hit) && !p.jump) {
      // A player may tap early and still reach a high bell. A catch on
      // the ground always returns the pod, even without a timed tap.
      p.swing = 24 + opt.assist * 6
      p.land = 0
      this.sound('jump', p.id, p.id)
    }
    if (opt.toggle) {
      if (f.press & K.roll) p.roll = !p.roll
    } else p.roll = !!(f.held & K.roll)
    if (dir) p.face = Math.sign(dir)
    const speed = p.roll ? 6.5 : 4.65
    p.vx = lerp(p.vx, dir * speed, dir ? 0.32 : 0.52)
    p.x = clamp(p.x + p.vx, 22, 618)
  }
  private returnPod(b: Pod, i: number, lean: number) {
    const p = this.hands[i],
      up = !!p.swing
    if (up) {
      p.jump = 26
      p.swing = 0
      this.high++
    }
    p.catch = 12
    this.returns[p.id]++
    this.catches++
    this.streak++
    this.longest = Math.max(this.streak, this.longest)
    const pass = b.last >= 0 && p.id !== b.last
    if (pass) this.team++
    b.last = p.id
    b.hit = p.id
    b.high = up
    b.passes++
    const base = 20 + (up ? 25 : 0) + (pass ? 20 : 0)
    this.score += base
    b.y = Math.min(catchHeight, b.y)
    // For a descending pod, choose the nearest dark bell in the
    // intended direction. Leaning still matters outside targeting range.
    const apex = up ? 72 : 112
    const steps = Math.max(1, Math.round(Math.sqrt((2 * (b.y - apex)) / gravity)))
    b.vy = -(b.y - apex) / steps - (gravity * (steps - 1)) / 2
    const aim = Math.abs(lean) > 0.3 ? Math.sign(lean) : 0
    const choice = this.bells
      .filter((v) => !v.lit && (!v.high || up))
      .map((v) => {
        const distance = up && !v.high ? steps + Math.round(Math.sqrt((2 * (v.y - apex)) / gravity)) : steps
        const goal = bellPosition(v.idx, this.songs, this.rule, this.frames + distance, this.shift)
        return { dx: goal.x - b.x, distance }
      })
    const cap = up ? 5.25 : 4.4
    const eligible = choice.filter((v) => !aim || aim * v.dx >= -16)
    const best = (eligible.length ? eligible : choice).sort((a, b) => Math.abs(a.dx) - Math.abs(b.dx))[0]
    // Aim for low bells on the way back down after a powerful shot.
    // A neutral catch away from every target sets up the following shot.
    // Keep a deliberate lean when the next bell is behind the player.
    if (best && eligible.length) {
      const stepsTo = best.distance
      b.vx =
        Math.abs(best.dx) > stepsTo * cap + 14
          ? clamp(best.dx / (steps * 2), -cap, cap)
          : clamp(best.dx / stepsTo, -cap, cap)
    } else {
      const forward = aim || Math.sign(320 - b.x) || 1
      const room = forward > 0 ? 625 - b.x : b.x - 15
      b.vx = cap * forward * (room < 141 ? 0.56 : 0.85)
    }
    this.effect(b.x, b.y, p.id, 'catch', up ? (pass ? 'Relay!' : 'High!') : pass ? 'Pass!' : '')
    this.sound('catch', p.id, this.streak % 5, up ? 1 : 0)
  }
  private ring(b: Pod, v: Bell) {
    v.lit = true
    v.flash = 28
    this.rings++
    const pts = 90 + 10 * Math.min(this.streak, 9) + (b.high ? 35 : 0)
    this.score += pts
    this.effect(v.x, v.y, v.idx, 'ring', '+' + pts)
    this.sound('chime', b.hit, v.idx)
    if (this.bells.every((q) => q.lit)) {
      this.songs++
      this.party = 66
      this.reset = 36
      this.score += 350
      this.sound('answer')
      for (let i = 0; i < 5; i++) this.effect(76 + i * 123, 121 + (i % 2) * 44, i, 'fire')
    }
  }
  private flight(b: Pod, pads: Input[], crew: Crew, opt: Options) {
    if (b.wait) {
      if (!--b.wait) {
        this.sound('ping', -1, b.id)
        predict(b, this.id, this.frames)
      }
      return
    }
    if (!opt.reduceMotion) {
      if (b.tail.length > 14) b.tail.shift()
      b.tail.push([b.x, b.y])
    }
    step(b, this.rule, this.frames)
    b.spin += b.vx * 0.024 + 0.066
    if (b.hit >= 0 && !this.reset) {
      for (const v of this.bells) {
        if (v.lit || (v.high && !b.high)) continue
        if ((b.x - v.x) ** 2 + (b.y - v.y) ** 2 < 30 ** 2) this.ring(b, v)
      }
    }
    if (b.vy > 0 && b.y >= 208 && b.y <= 266) {
      let best = Infinity,
        index = -1
      for (const i of crew.people) {
        const h = this.hands[i],
          reach = range(opt, !!h.swing)
        const dx = Math.abs(b.x - h.x)
        if (dx > reach || (!h.swing && b.y < catchHeight)) continue
        const cost = dx - (h.swing ? 28 : 0) + (h.id === b.last ? 2 : 0)
        if (cost < best) {
          best = cost
          index = i
        }
      }
      if (index >= 0) this.returnPod(b, index, pads[index].x)
    }
    if (b.y > 295) {
      this.sound('splash')
      this.effect(b.x, 288, b.id, 'splash')
      this.streak = 0
      this.drops++
      b.wait = 48
      this.serve(b)
      return
    }
    predict(b, this.id, this.frames)
  }
  tick(pads: Input[], crew: Crew, opt: Options) {
    if (this.finish || !crew.count) return
    this.frames++
    if (opt.assist) this.assisted = true
    this.join(crew)
    if (this.lastRule !== this.rule) {
      this.lastRule = this.rule
      this.reshuffle = 107
      if (this.rule === 4) {
        const b = seedpod(1)
        b.wait = 64
        this.serve(b)
        this.pods.push(b)
      } else this.pods.length = 1
      this.sound('whistle')
    }
    if (this.reshuffle) this.reshuffle--
    if (this.party) this.party--
    if (this.reset && !--this.reset) for (const v of this.bells) v.lit = false
    this.events = this.events.filter((v) => ++v.age < (v.kind === 'fire' ? 55 : 33))
    for (const [i, v] of this.bells.entries()) {
      if (v.flash) v.flash--
      if (!this.reset) Object.assign(v, bellPosition(i, this.songs, this.rule, this.frames, this.shift))
    }
    for (const i of crew.people) this.run(pads[i], i, opt)
    for (const b of this.pods) this.flight(b, pads, crew, opt)
    if (!this.practice) {
      if (this.remaining > 0 && this.remaining <= 300 && this.remaining % 60 === 0)
        this.sound('ping', -1, 5 - this.remaining / 60)
      if (!this.remaining) this.finish = true
    }
  }
  bank(book: Almanac) {
    const was = book[this.key]
    this.record = this.score > (was?.points || 0)
    if (this.score > 0)
      book[this.key] = {
        points: Math.max(this.score, was?.points || 0),
        rings: Math.max(this.rings, was?.rings || 0),
        best: Math.max(this.longest, was?.best || 0),
      }
  }
}
