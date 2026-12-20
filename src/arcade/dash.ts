import { K, type Input } from '../input.ts'
import type { FX, Sound } from '../play/world.ts'
import type { Crew } from '../play/crew.ts'
import type { Options } from '../settings.ts'
import { four, pick, seeded, wrap } from '../util.ts'

export const lines = [
  'Orchard Run',
  'Low Bridges',
  'Bell Canyon',
  'Return Ticket',
  'Night Mail',
  'Full Steam',
]
export const instructions = [
  'A one-button trip. Jump as each basket reaches your rock.',
  'Jump baskets and duck the hanging signs. One tap per sign.',
  'Jump the baskets. Strike each bell as it passes you.',
  'Jump or duck. Watch for the arrow to change direction.',
  'Jump, duck and ring the bells in short bursts.',
  'All three moves. The train switches ends every eight bars.',
]
export const moveNames = ['Jump', 'Duck', 'Ring']
export const prompts = ['{a}', '{roll}', '{hit}']
export const routes = [[0], [0, 1], [0, 2], [0, 1], [0, 1, 2], [0, 1, 2]]
export const roundTicks = 80 * 60
export const reverses = (id: number) => id === 3 || id === 5
export const speed = (id: number) => (id === 5 ? 5 : 4)
export const front = (id: number) => (reverses(id) ? 320 + Math.floor(22.5 * speed(id)) : 323)
export const seatX = (id: number, hero: number) => front(id) - hero * 15 * speed(id)

// Two bars per strip, one character per eighth. The 15-frame spacing of
// the crew turns each obstacle into a four-note traveling handoff at 120 bpm.
// Leave space at both ends of a reversal for the last player's answer.
const patterns = [
  ['J.......J.......', 'J.....J.....J...', 'J.......J...J...', 'J...J.......J...'],
  ['J.......D.......', 'D.....J.....D...', 'J...D...J...D...', 'D...D...J...J...'],
  ['J.......R.......', 'R...R...J.......', 'J.....R...R.....', 'R...J...R...J...'],
  ['D.......J.......', 'J...D.......D...', 'D.....J...J.....', 'J...D...D...J...'],
  ['J...D...R.......', 'R...J...R...D...', 'J.....R..R..D...', 'D...D..J..R..R..'],
  ['J...D...R...D...', 'D..R..J..D..R...', 'R..J..D..J..R...', 'R...D..J..R..J..'],
]
export type Sign = {
  time: number
  direction: number
  kind: number
  serial: number
  marks: number[]
  queued: number[]
  banked: boolean
}
export const arrival = (s: Sign, rock: number) => s.time + 15 * (s.direction > 0 ? rock : 3 - rock)
export const signX = (id: number, s: Sign, t: number) =>
  seatX(id, 0) + (arrival(s, 0) - t) * speed(id) * s.direction
const arrangement = [0, 0, 1, 0, 2, 1, 2, 3, 1, 2, 3, 2, 1, 2, 3, 3, 2, 3, 3, 1]
export function chart(id: number, seed: number) {
  const rng = seeded(seed * 391 + 1481),
    all: Sign[] = []
  for (const [i, phrase] of arrangement.entries()) {
    const part = Math.floor(i / 4),
      direction = reverses(id) && part % 2 ? -1 : 1
    const strip = patterns[id][phrase]
    const kinds = routes[id]
    // Shuffle which hand leads a phrase, never its scoring opportunities.
    const offset = i < 2 ? 0 : Math.floor(rng(kinds.length))
    const events = [...strip].flatMap((n, j) => {
      if (n === '.') return []
      const time = (i * 16 + j) * 15,
        phase = time % 960
      if (time < 120 || time > roundTicks - 120) return []
      if (reverses(id) && (phase < 60 || phase > 870)) return []
      const k = kinds.indexOf('JDR'.indexOf(n))
      return [{ time, kind: kinds[wrap(k + offset, kinds.length)] }]
    })
    for (const [j, event] of events.entries()) {
      let { time, kind } = event
      if (j > 0 && j < events.length - 1 && i > 1) {
        const choices = [-15, 0, 15].filter(
          (n) => time + n - all.at(-1)!.time >= 45 && events[j + 1].time - time - n >= 45,
        )
        time += pick(choices, rng)
      }
      all.push({
        time,
        direction,
        kind,
        serial: all.length,
        marks: four(() => 0),
        queued: four(() => 0),
        banked: false,
      })
    }
  }
  return all
}
export const counts = lines.map((_, id) => chart(id, 0).length)
export function goals(count: number) {
  return [0.24, 0.58, 0.86].map((x) => Math.ceil(count * x))
}
export type Ledger = Record<
  string,
  { points: number; lit: number; chain: number; perfect: number; medal: number }
>
export function ledger(o: unknown): Ledger {
  const out: Ledger = {}
  if (typeof o !== 'object' || !o) return out
  for (const [k, v] of Object.entries(o)) {
    if (!/^[0-5][/](standard|assist|practice)[/](mixed|[1-4]p)$/.test(k)) continue
    if (
      v &&
      [v.points, v.lit, v.chain, v.perfect, v.medal].every(
        (n) => Number.isSafeInteger(n) && n >= 0 && n < 1e10,
      ) &&
      v.medal <= 3
    ) {
      const { points, lit, chain, perfect, medal } = v
      out[k] = { points, lit, chain, perfect, medal }
    }
  }
  return out
}

const rider = () => ({
  joined: false,
  joinedAt: -1,
  action: -1,
  started: -100,
  perfect: 0,
  hits: 0,
  points: 0,
  flash: 0,
  stamp: '',
})
export type Rider = ReturnType<typeof rider>
export const early = (assist: number) => 24 + assist * 3
export const late = (assist: number) => 7 + assist * 3
export function tap(k: number) {
  const actions = [K.a, K.down | K.roll, K.hit].map((mask) => !!(k & mask))
  return actions.filter(Boolean).length === 1 ? actions.indexOf(true) : -1
}

export class Roof {
  id: number
  practice: boolean
  players: number
  seed: number
  assisted: boolean
  changed = false
  finish = false
  fx: FX[] = []
  riders = four(rider)
  signs: Sign[]
  total: number
  ticks = 0
  clock = 0
  rounds = 0
  first = 0
  score = 0
  chain = 0
  longest = 0
  lit = 0
  clean = 0
  settled = 0
  burst = 0
  held = -1
  record = false
  constructor(id: number, seed: number, practice: boolean, crew: Crew, opt: Options) {
    this.id = id
    this.seed = seed
    this.practice = practice
    this.players = crew.count
    this.assisted = !!opt.assist
    this.signs = chart(id, seed)
    this.total = this.signs.length
    for (const i of crew.seats) if (i >= 0) this.riders[i].joined = true
  }
  get direction() {
    return reverses(this.id) && Math.floor(this.ticks / 960) % 2 ? -1 : 1
  }
  get category() {
    return this.practice ? 'practice' : this.assisted ? 'assist' : 'standard'
  }
  get key() {
    return [this.id, this.category, this.changed ? 'mixed' : this.players + 'p'].join('/')
  }
  get medal() {
    return Math.min(this.practice ? 1 : 3, goals(this.total).filter((n) => this.lit >= n).length)
  }
  get perfect() {
    return this.riders.reduce((n, r) => n + r.perfect, 0)
  }
  get next() {
    return this.signs[this.first]
  }
  upcoming(rock: number) {
    for (let j = this.first; j < Math.min(this.first + 5, this.total); j++) {
      const s = this.signs[j]
      if (!s.marks[rock]) return s
    }
    return undefined
  }
  preview() {
    const ahead: Sign[] = []
    for (let j = this.first; j < this.total && ahead.length < 3; j++) {
      const s = this.signs[j]
      if (this.riders.some((r, i) => r.joined && !s.marks[i])) ahead.push(s)
    }
    return ahead
  }
  bank(book: Ledger) {
    const prior = book[this.key]
    this.record = this.score > (prior?.points || 0)
    book[this.key] = {
      points: Math.max(prior?.points || 0, this.score),
      lit: Math.max(prior?.lit || 0, this.lit),
      chain: Math.max(prior?.chain || 0, this.longest),
      perfect: Math.max(prior?.perfect || 0, this.perfect),
      medal: Math.max(prior?.medal || 0, this.medal),
    }
  }
  private sound(sound: Sound, rock = -1, note = 0, pulse = 0) {
    this.fx.push({ sound, rock, note, pulse })
  }
  private resolve(s: Sign, i: number, value: number) {
    const r = this.riders[i]
    s.marks[i] = value
    if (value === -2) return
    r.flash = 26
    if (value > 0) {
      const bonus = value === 2
      const points = bonus ? 95 : 65
      this.score += points
      r.points += points
      r.hits++
      if (bonus) r.perfect++
      r.stamp = bonus ? 'Perfect!' : 'Nice!'
      this.sound('spark', i, s.direction > 0 ? i : 3 - i)
    } else {
      r.stamp = 'Next one!'
      r.action = 3
      r.started = this.clock
      this.sound('release', i)
    }
  }
  private settle(s: Sign) {
    s.banked = true
    this.settled++
    const active = s.marks.filter((n) => n !== -2),
      hits = active.filter((n) => n > 0).length
    if (!active.length) return
    if (hits * 2 >= active.length) {
      this.lit++
      if (hits === active.length) {
        this.clean++
        this.chain++
        this.longest = Math.max(this.longest, this.chain)
        this.score += 35 + 5 * Math.min(this.chain, 12)
        if (this.chain % 4 === 0) {
          this.burst = 37
          this.sound('chime', -1, 4, 1)
        }
      } else this.chain = 0
    } else this.chain = 0
  }
  private act(i: number, button: number, assist: number) {
    const r = this.riders[i]
    if (button === -1) return
    for (let n = this.first; n < this.signs.length; n++) {
      const s = this.signs[n],
        offset = arrival(s, i) - this.ticks
      if (offset > early(assist)) break
      if (s.marks[i] || offset < -late(assist)) continue
      if (s.queued[i]) return
      if (button === s.kind) s.queued[i] = offset >= 3 && offset <= 16 ? 2 : 1
      break
    }
    r.action = button
    r.started = this.clock
    this.sound(button === 0 ? 'jump' : button === 1 ? 'roll' : 'tink', i, i)
  }
  tick(pads: Input[], crew: Crew, opt: Options) {
    if (this.finish) return
    this.clock++
    if (this.burst) this.burst--
    if (opt.assist) this.assisted = true
    this.held = -1
    for (const [i, r] of this.riders.entries()) {
      if (r.flash) r.flash--
      const seat = crew.owner(i)
      if (r.joined !== seat >= 0) {
        r.joined = seat >= 0
        r.joinedAt = this.ticks
        r.action = -1
        r.flash = 0
        this.changed = true
      }
      if (seat >= 0) this.act(i, tap(pads[seat].press), opt.assist)
    }
    // A wave can still be visiting the last rock while another reaches the first.
    for (let n = this.first; n < this.signs.length; n++) {
      const s = this.signs[n]
      if (s.time > this.ticks + 8) break
      if (s.banked) continue
      for (const [i, r] of this.riders.entries()) {
        if (s.marks[i]) continue
        const when = arrival(s, i),
          wait = when - this.ticks
        if (wait > 8) continue
        if (!r.joined || when - r.joinedAt < 52) {
          this.resolve(s, i, -2)
          continue
        }
        if (this.practice && !s.queued[i]) {
          this.held = i
          continue
        }
        if (wait <= 0 && s.queued[i]) this.resolve(s, i, s.queued[i])
        else if (wait < -late(opt.assist)) this.resolve(s, i, -1)
      }
      if (s.marks.every(Boolean)) this.settle(s)
    }
    while (this.next?.banked) this.first++
    if (this.held !== -1) return
    if (++this.ticks >= roundTicks) {
      if (!this.practice) {
        this.finish = true
        this.sound('whistle')
        return
      }
      this.ticks = 0
      this.first = 0
      this.rounds++
      this.signs = chart(this.id, this.seed + this.rounds)
      for (const r of this.riders) r.joinedAt = -1
    }
  }
}
