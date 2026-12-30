import { K } from '../input.ts'
import { clamp, toward, wrap } from '../util.ts'
import { near, slab, type Body } from '../play/world.ts'
import type { Run } from '../play/run.ts'
import type { Mechanism } from '../play/logic.ts'
import { Rule, scoreEvent, timer, type Round } from './rules.ts'
// The sequences are cyclic, including the jump from the last stone to the first.
const paths = [
  [52, 121, 190, 259, 190, 121],
  [108, 184, 259, 191, 112, 48, 125, 204, 134, 60],
  [59, 133, 205, 267, 193, 119, 54, 119, 191, 116],
]
export function ledge(a: Round, lane: number, n: number, t: number) {
  const p = paths[a.index],
    x = p[wrap(n + a.variant, p.length)]
  const dx =
    a.twist === Rule.shuffle && n > 0
      ? Math.sin(t * 0.042 + n * 0.81) * 12
      : n > 0 && a.index === 2 && n % 3
        ? Math.sin(t * 0.038 + n * 0.97) * 8
        : 0
  return {
    x: (lane ? 320 - x : x) + dx,
    y: 136 - n * (a.twist === Rule.air ? 39 : [24, 28, 26][a.index]),
    half: [30, 25, 26][a.index],
  }
}
export const ready = (a: Round, lane: number) => a.lifts[lane] > a.steps[lane]
export function current(a: Round) {
  return ready(a, 0) ? 0 : 1
}
const vacant = (g: Run, lane: number) => !g.active().some((r) => r.lane === lane)
function rise(g: Run, r: Body, perfect: boolean, pound: boolean) {
  const a = g.arc!,
    lane = r.lane
  if (!ready(a, lane)) return
  a.steps[lane]++
  const n = a.steps[lane]
  let next = 1 - lane
  if (a.twist === Rule.duo) {
    if (n === a.steps[next]) {
      a.lifts[lane] = n + 1
      a.lifts[next] = n + 1
    }
  } else {
    if (n % (a.twist === Rule.shuffle ? 2 : 5) === 0 && a.steps[1 - lane] === n) {
      a.swapped = !a.swapped
      next = lane
      g.say('Lead change!  ' + 'AB'[next] + ' climbs again.', 65)
    }
    a.lifts[next] = a.steps[next] + 1
  }
  a.shine[r.id].steps++
  if (pound) a.shine[r.id].pounds++
  scoreEvent(g, (perfect ? 145 : 100) + (a.twist === Rule.air && pound ? 90 : 0), r.id)
  g.particles(r, 'star', 10)

  g.w.ping = { from: lane, to: next, time: 40, symbol: 0, note: 'Lift' }
  a.start[next] = g.w.t
  a.quiet = 64
}
function rescue(g: Run, r: Body, active: boolean) {
  const a = g.arc!,
    n = a.steps[r.lane],
    p = ledge(a, r.lane, n, g.w.t)
  if (active && !a.bubbles[r.id]) {
    // A successful teammate can tow a straggler up a step without breaking
    // the party chain. Only missing the newly lit landing ends the chain.
    const tow = g.w.rocks.some(
      (q) => q.id !== r.id && q.lane === r.lane && g.crew.owner(q.id) >= 0 && q.y <= p.y + 1,
    )
    if (!tow) {
      a.misses++
      a.streak = 0
    }
    a.saves++
    g.fx('splash', r)
    a.bubbles[r.id] = 60
  }
  const other = g.w.rocks.find((q) => q.id !== r.id && q.lane === r.lane)
  r.x = r.lastX = p.x + (other && other.x >= p.x ? -1 : 1) * (p.half - 7)
  r.y = r.lastY = p.y
  r.ground = true
  r.air = 0
  r.vx = r.vy = 0
  r.pound = false
  r.hurt = 0
  r.launch = 0
}
function tick(g: Run) {
  const a = g.arc!,
    w = g.w
  timer(g)
  for (const lane of [0, 1]) {
    const n = a.steps[lane],
      p = ledge(a, lane, n, w.t)
    a.rise[lane] = toward(a.rise[lane], 136 - p.y, 1.35)
    const foam = 136 - a.rise[lane] + 48
    if (a.foam[lane] === -1 && w.t === 1) a.foam[lane] = foam
    if (g.crew.count === 1 || a.practice) a.foam[lane] = foam - Math.min(17, a.progress * 0.75)
    else {
      const cap = p.y - 2
      a.foam[lane] = clamp(a.foam[lane] - (a.twist === 3 ? 0.19 : 0.102), cap, foam + 12)
      if (a.foam[lane] <= cap + 0.1 && !ready(a, lane)) a.foam[lane] = p.y + 8
    }
  }
  for (const r of w.rocks) {
    const active = g.crew.owner(r.id) >= 0,
      lane = r.lane,
      p = ledge(a, lane, a.steps[lane], w.t)
    if (a.bubbles[r.id] > 0) a.bubbles[r.id]--
    if (!active && r.y > p.y + 5) {
      rescue(g, r, false)
    }
    if ((r.y > a.foam[lane] && !a.bubbles[r.id]) || r.y > p.y + 45) {
      rescue(g, r, active)
      a.foam[lane] = p.y + 36
    }
    if (!active && r.ground && Math.abs(r.y - p.y) < 1) {
      const partner = w.rocks.find((other) => other !== r && other.lane === lane)!
      r.x =
        p.x + (g.crew.owner(partner.id) >= 0 ? (partner.x > p.x ? -1 : 1) : r.id >= 2 ? 1 : -1) * (p.half - 4)
    }
  }
}
export const climb: Mechanism = {
  setup(g) {
    const a = g.arc!
    for (const r of g.w.rocks) {
      const p = ledge(a, r.lane, 0, 0)
      r.x = r.lastX = p.x + (r.id > 1 ? (r.lane ? -34 : 34) : 0)
    }
  },
  ground(g, i) {
    const a = g.arc!,
      out = [slab(0, 320)]
    for (let n = Math.max(1, a.steps[i] - 1); n <= a.lifts[i]; n++) {
      const p = ledge(a, i, n, g.w.t)
      out.push(slab(p.x - p.half, p.x + p.half, p.y, 'ledge'))
    }
    return out
  },
  goal() {
    return 'Raise the next pillar'
  },
  prompt(g, r) {
    const a = g.arc!,
      i = r.lane
    if (!r.ground) return ''
    if (!ready(a, i))
      return vacant(g, 1 - i) ? '{b} Pass to ' + 'AB'[1 - i] : 'Lift ' + 'AB'[1 - i] + ' is ready'
    const p = ledge(a, i, a.lifts[i], g.w.t)
    if (a.twist === Rule.chain && Math.abs(r.y - p.y) < 1) return '{a} Jump   {hit} Pound here'
    return (p.x > r.x ? '→ ' : '← ') + '{a} Jump   {hit} Stomp'
  },
  act(g, r, f, c) {
    const a = g.arc!,
      lane = r.lane,
      p = ledge(a, lane, a.lifts[lane], g.w.t)
    if (c.landed && Math.abs(r.y - p.y) < 1 && near(r, p.x, p.half + 6) && g.crew.owner(r.id) >= 0) {
      if (a.twist !== Rule.chain || c.slam) rise(g, r, c.slam || Math.abs(p.x - r.x) < 8, c.slam)
      else
        g.say(
          ['Jump and pound with {hit} to pass the lift.', 'Jump again. Tap {hit} above the lit stone.'],
          84,
        )
    }
    // Friends can end up on the same ridge after switching or a disconnect.
    // A single pass covers the empty ridge without taking anyone's rock.
    if (f.press & K.b && !ready(a, lane) && vacant(g, 1 - lane)) {
      const id = g.w.rocks.find((q) => q.lane !== lane)!.id
      g.crew.claim(g.crew.owner(r.id), id)
    }
    if (f.press & K.b && r.y > ledge(a, lane, a.steps[lane], g.w.t).y + 4) rescue(g, r, true)
  },
  tick,
}
