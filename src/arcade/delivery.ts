import { K } from '../input.ts'
import { clamp, seeded, wrap } from '../util.ts'
import type { Mechanism } from '../play/logic.ts'
import type { Run } from '../play/run.ts'
import { job, near, type Body } from '../play/world.ts'
import { Rule, scoreEvent, timer, type Package, type Round } from './rules.ts'
export const routes = (a: Round, lane: number) =>
  a.index === 2
    ? [
        { x: 58, to: wrap(lane - 1, 4), exit: 259 },
        { x: 262, to: wrap(lane + 1, 4), exit: 61 },
      ]
    : [{ x: a.index === 1 ? 180 : 160, to: 1 - lane, exit: a.index === 1 ? 180 : 160 }]
export function carts(a: Round, lane: number) {
  const home = wrap(lane + (a.twist === Rule.shuffle ? Math.floor(a.progress / 3) : 0), a.index === 2 ? 4 : 2)
  const base = home * 2,
    swap = a.index === 1 && a.flipped
  if (a.index === 2) return [{ x: [139, 181, 136, 188][lane], color: home }]
  return [
    { x: 33, color: base + (swap ? 1 : 0) },
    { x: a.index === 1 ? 327 : 287, color: base + (swap ? 0 : 1) },
  ]
}
export function destination(a: Round, color: number) {
  const lane = a.index === 2 ? color : Math.floor(color / 2)
  return wrap(lane - (a.twist === Rule.shuffle ? Math.floor(a.progress / 3) : 0), a.index === 2 ? 4 : 2)
}
export const needsChute = (a: Round, p: Package) => a.twist === Rule.chain && !p.passed
export const belt = (a: Round, lane: number, t: number) =>
  a.index === 1 ? ((lane + Math.floor(t / 290)) % 2 ? 1 : -1) : 0
export const symbol = ['Round', 'Triangle', 'Square', 'Diamond']
export function held(g: Run, r: Body) {
  return g.arc!.loads.find((p) => p.held === r.id)
}
function spawn(g: Run) {
  const a = g.arc!,
    id = a.loadId++,
    rnd = seeded(74953 * (a.variant + 1) + id * 9573)
  const lane = wrap(id + (a.index === 2 ? Math.floor(id / 4) : 0), g.def.lanes)
  const color = id === 0 ? 0 : Math.floor(rnd(4))
  const x = g.def.length * (0.26 + rnd(0.48))
  a.loads.push({
    id,
    lane,
    color,
    x,
    y: 15,
    vx: (rnd() > 0.5 ? 1 : -1) * (0.7 + rnd(0.61)),
    vy: 0,
    age: 0,
    held: -1,
    loadUntil: 0,
    pipe: 0,
    to: 0,
    exit: 0,
    passed: 0,
    parked: false,
    bonus: id % 6 === 5,
  })
}
function pass(g: Run, r: Body, p: Package) {
  const a = g.arc!,
    options = routes(a, r.lane)
  const route =
    options.length === 1 ? options[0] : options[r.x < 160 ? 0 : r.x > 160 ? 1 : r.face > 0 ? 1 : 0]
  p.x = route.x
  p.y = 113
  p.pipe = 44
  p.to = route.to
  p.exit = route.exit
  p.held = -1
  p.loadUntil = 0
  p.passed++
  p.parked = false
  a.shine[r.id].passes++
  a.passes++
  g.fx('switch', r, p.color)
  g.particles(r, 'star', 4)
  g.w.ping = { from: r.lane, to: p.to, time: 86, symbol: p.color, note: 'Pass' }
}
function load(g: Run, r: Body, p: Package, pressed: boolean) {
  const a = g.arc!,
    dest = carts(a, r.lane).find((q) => q.color === p.color)
  // A slightly early load can meet the cart on the next few frames. A miss
  // leaves the geode in hand. Throwing it across decks always requires Pass.
  if (!dest || needsChute(a, p) || !near(r, dest.x, 33)) {
    if (pressed) {
      if (dest && !needsChute(a, p) && near(r, dest.x, 54)) p.loadUntil = g.w.t + 8
      else g.fx('no', r)
    }
    return
  }
  a.shine[r.id].loads++
  scoreEvent(g, 100 + (p.passed > 0 ? 35 : 0) + (p.bonus ? 60 : 0), r.id)
  a.loads = a.loads.filter((q) => q !== p)
  g.particles(r, 'star', 10)
  if ((a.index === 1 || a.twist === Rule.shuffle) && a.progress % 3 === 0) {
    a.flipped = !a.flipped
    g.say(
      [
        'Cart swap!  Check the flags.',
        'New cart positions! Match the symbols.',
        'Carts moved! Check your marker.',
      ],
      78,
    )
  }
  if (!a.loads.length) a.wait = 14
}
function collect(g: Run, r: Body, p: Package) {
  if (p.y < 101) {
    const a = g.arc!
    a.air++
    a.shine[r.id].air++
    if (a.twist === Rule.air) p.bonus = true
  }
  p.held = r.id
  p.parked = false
  g.fx('catch', r, p.color)
  g.particles(r, 'ping', 4)
}
function tick(g: Run) {
  timer(g)
  const a = g.arc!,
    { w } = g,
    length = g.def.length
  const seconds = w.t / 60
  const duo = a.twist === Rule.duo
  const cap = Math.max(g.def.lanes, g.crew.count + 1) + (duo ? 3 : 1)
  if (--a.wait <= 0 && a.loads.length < cap) {
    spawn(g)
    if (duo && a.loads.length < cap) spawn(g)
    a.wait = Math.floor(
      Math.max(55, (g.crew.count === 1 ? 191 : 132) - seconds * 0.57) * (a.twist === 3 ? 0.62 : 1),
    )
  }
  for (const p of [...a.loads]) {
    if (p.held >= 0) {
      const r = w.rocks[p.held]
      p.x = r.x
      p.y = r.y - 45
      continue
    }
    if (p.pipe > 0) {
      p.pipe--
      if (p.pipe === 22) {
        p.lane = p.to
        p.x = p.exit
        p.y = 30
        g.fx('tink', undefined, p.color)
      }
      if (p.pipe === 0) {
        p.vx = p.x > length / 2 ? -1.18 : 1.18
        p.vy = 1
        p.age = 0
      }
      continue
    }
    if (!p.parked) {
      p.age++
      p.vy = Math.min(p.vy + (a.twist === Rule.air ? 0.088 : 0.139), 3.6)
      p.y += p.vy
      p.x += p.vx + belt(a, p.lane, w.t) * 0.63
      if (p.y >= 123) {
        p.y = 123
        p.vy = a.twist === Rule.air ? -3.12 : -1.95
        if (p.passed && p.age < 70 && (g.crew.count === 1 || a.practice)) {
          p.parked = true
          p.y = 111
          p.x = p.exit
        }
      }
      if (p.x < 12 || p.x > length - 12) {
        p.x = clamp(p.x, 12, length - 12)
        p.vx = p.x < 20 ? 1.48 : -1.48
      }
      if (p.age >= (a.practice ? 1800 : 780)) {
        a.loads.splice(a.loads.indexOf(p), 1)
        a.streak = 0
        a.misses++
        a.wait = Math.min(a.wait, 24)
        g.fx('release')
        continue
      }
    }
    const catcher = w.rocks.find(
      (r) =>
        (g.crew.owner(r.id) >= 0 || r.job === 'Bumper') &&
        r.lane === p.lane &&
        !held(g, r) &&
        near(r, p.x, r.job ? 45 : r.hit ? 49 : 24) &&
        Math.abs(r.y - 22 - p.y) < (r.hit ? 49 : 31),
    )
    if (catcher) collect(g, catcher, p)
  }
  // Empty chutes always recycle spent parcels. A fully parked delivery can still
  // be collected by switching directly to its padded bumper.
}
export const delivery: Mechanism = {
  ping(g, r) {
    const options = routes(g.arc!, r.lane)
    const chosen =
      options.length === 1 ? options[0] : options[r.x < 160 ? 0 : r.x > 160 ? 1 : r.face > 0 ? 1 : 0]
    g.w.ping.to = chosen.to
    return 'Chute  ' + 'ABCD'[r.lane] + '  →  ' + 'ABCD'[chosen.to]
  },
  setup(g) {
    g.w.rocks.forEach((r) => {
      r.x = r.lastX = r.id < g.def.lanes ? 119 : 211
      r.face = r.id < 2 ? 1 : -1
    })
  },
  goal(g) {
    const a = g.arc!
    return a.progress + ' loaded    ' + Math.max(0, a.streak) + ' chain'
  },
  prompt(g, r) {
    const a = g.arc!,
      p = held(g, r)
    if (r.job) return '{b} Leave bumper'
    if (p) {
      const to = destination(a, p.color)
      const options = routes(a, r.lane)
      const immediate = options.find((q) => q.to === to)
      if (needsChute(a, p) && to === r.lane) return '{hit} Pass once first'
      if (to !== r.lane) {
        if (options.length > 1 && !immediate) return '{hit} Relay to ' + 'ABCD'[to] + ' in 2 hops'
        if (options.length > 1 && immediate && r.x < 160 !== immediate.x < 160)
          return (immediate.x < 160 ? '← Left' : 'Right →') + ' chute to ' + 'ABCD'[to]
        return '{hit} Pass to deck ' + 'ABCD'[to]
      }
      const x = carts(a, r.lane).find((c) => c.color === p.color)!.x
      return near(r, x, 33) ? '{b} Load cart' : (x < r.x ? '← ' : '→ ') + symbol[p.color] + ' cart'
    }
    if (routes(a, r.lane).some((c) => near(r, c.x, 22))) return '{b} Park bumper'
    return ''
  },
  act(g, r, f) {
    const p = held(g, r)
    if (p) {
      if (f.press & K.b) load(g, r, p, true)
      else if (f.press & K.hit) pass(g, r, p)
      else if (g.w.t <= p.loadUntil) load(g, r, p, false)
    } else if (f.press & K.b && r.ground) {
      const q = routes(g.arc!, r.lane).find((q) => near(r, q.x, 24))
      if (q) {
        job(r, 'Bumper', q.x)
        g.fx('job', r, 0, 1)
      }
    }
  },
  work(g, r, f) {
    if (f.press & K.b) g.release(r)
    const p = held(g, r)
    if (p && f.press & K.hit) pass(g, r, p)
  },
  tick,
}
