import { K } from '../input.ts'
import { seeded, wrap } from '../util.ts'
import type { Run } from '../play/run.ts'
import { job, near, station } from '../play/world.ts'
import type { Mechanism } from '../play/logic.ts'
import { Rule, scoreEvent, timer, type Round, type Relay } from './rules.ts'
// A path is stored in world pixels. Success is a ray trace through the marked
// corners. The fork is a second ray leaving the prism, not another color code.
export function relay(a: Round, lane: number): Relay {
  const seed = 175824 + a.variant * 3991 + a.progress * 56879 + lane * 993263
  const rand = seeded(seed),
    order = wrap(Math.floor(rand(30)) + lane, 3)
  const y = [44, 77, 110],
    Y = y[order],
    B = y[(order + (rand() > 0.5 ? 1 : 2)) % 3],
    C = y.filter((h) => h !== Y && h !== B)[0]
  const x = 109 + Math.floor(rand(3)) * 12
  const long = a.twist === Rule.air
  const points = long
    ? [
        [73, Y],
        [x, Y],
        [x, B],
        [167, B],
        [167, C],
        [long && a.index === 2 ? 222 : 291, C],
      ]
    : a.index === 2
      ? [
          [73, Y],
          [x, Y],
          [x, B],
          [224, B],
          [224, C],
          [291, C],
        ]
      : [
          [73, Y],
          [x, Y],
          [x, B],
          [291, B],
        ]
  if (long && a.index === 2) points.push([222, Y], [291, Y])
  const fork =
    a.index === 1
      ? long
        ? [
            [214, C],
            [214, Y],
            [277, Y],
          ]
        : [
            [202, B],
            [202, C],
            [277, C],
          ]
      : []
  const mirrors: number[][] = [],
    target: number[] = [],
    angles: number[] = []
  for (const path of [points, fork]) {
    for (let i = 1; i < path.length - 1; i++) {
      const [u, v] = path[i - 1],
        [X, H] = path[i + 1]
      const deflect = (X - u) * (H - v) > 0 ? 1 : 0
      mirrors.push(path[i])
      target.push(deflect)
      angles.push(rand() > 0.58 ? deflect : 1 - deflect)
    }
  }
  if (angles.every((k, i) => k === target[i])) {
    const m = Math.floor(rand(angles.length))
    angles[m] = 1 - angles[m]
  }
  return {
    points,
    fork,
    mirrors,
    target,
    angles,
    cursor: 0,
    powered: false,
    reflection: 0,
    cooldown: 0,
    mistakes: 0,
  }
}
export function trace(relay: Relay, path: number[][]) {
  if (!path.length) return []
  const out = [path[0]]
  for (let i = 1; i < path.length - 1; i++) {
    const pos = path[i],
      n = relay.mirrors.indexOf(pos)
    out.push(pos)
    if (relay.angles[n] !== relay.target[n]) {
      const [x, y] = pos,
        dx = x - path[i + 1][0],
        dy = y - path[i + 1][1]
      out.push([x + Math.sign(dx) * 36, y + Math.sign(dy) * 19])
      return out
    }
  }
  out.push(path.at(-1)!)
  return out
}
function fresh(a: Round) {
  a.relays = [0, 1, 2, 3].map((i) => relay(a, i))
  const first = wrap(a.progress + a.variant, 4)
  a.route =
    a.twist === Rule.shuffle ? [first, (first + 2) % 4, (first + 3) % 4, (first + 1) % 4] : [0, 1, 2, 3]
  a.current = -1
  a.twin = -1
  a.beam.fill(0)
  a.clean = true
}
export function liveLanes(a: Round) {
  if (!a.starts || a.countdown) return []
  return [a.current, a.twin].filter((n) => n >= 0)
}
export const reach = (a: Round) => (a.index === 2 ? 86 : a.index === 1 ? 69 : 53)
export function fault(q: Relay) {
  return q.target.findIndex((v, i) => v !== q.angles[i])
}
export function canBeam(g: Run, i: number) {
  return !!station(g.w, i) && fault(g.arc!.relays[i]) < 0
}
function advance(g: Run, lane: number) {
  const a = g.arc!,
    q = a.relays[lane],
    bad = fault(q)
  if (!station(g.w, lane)) {
    a.beam[lane] = 0
    return
  }
  if (q.cooldown) {
    q.cooldown--
    return
  }
  const pace = a.twist === Rule.rush ? 2 : 1
  a.beam[lane] += pace
  if (bad !== -1 && a.beam[lane] > reach(a) * (0.14 + bad * 0.13)) {
    q.cursor = bad
    a.clean = false
    if (!q.mistakes) {
      g.fx('no')
      a.misses++
    }
    q.mistakes++
    a.beam[lane] = 0
    q.cooldown = 34
    return
  }
  if (a.beam[lane] < reach(a)) return
  const rock = station(g.w, lane)!
  a.beam[lane] = 0
  q.powered = true
  g.fx('call', rock, lane, 1)
  a.shine[rock.id].lights++
  a.score += 35
  g.particles(rock, 'star', 6)
  if (a.twist === Rule.duo) {
    if (a.twin === lane) a.twin = lane === 3 ? 2 : -1
    else a.current = lane === 0 ? 1 : -1
  } else a.current = a.route[a.route.indexOf(lane) + 1] ?? -1
  if (a.relays.every((q) => q.powered)) {
    a.countdown = 101
    scoreEvent(g, 300, rock.id, a.clean)
    g.say(
      a.clean
        ? ['Perfect transmission!   ♪', 'Crystal clear!   ♪', 'Every signal on the first try!']
        : ['All towers singing!', 'The whole valley heard that!', 'Four towers in tune!'],
      86,
    )
    g.fx('call', undefined, 4)
  }
}
function tick(g: Run) {
  timer(g)
  const a = g.arc!
  if (a.countdown > 0) {
    if (!--a.countdown) fresh(a)
    return
  }
  // Both routes advance on the same clock, even when one waits for a player.
  for (const lane of liveLanes(a)) advance(g, lane)
}
export const radio: Mechanism = {
  ping(g, r) {
    const a = g.arc!,
      k = a.route.indexOf(r.lane)
    if (a.twist === Rule.duo) {
      g.w.ping.to = [1, 0, 3, 2][r.lane]
      return 'Two pulses   A → B   and   D → C'
    }
    g.w.ping.to = a.route[(k + 1) % 4]
    return 'Pulse   ' + a.route.map((n) => 'ABCD'[n]).join(' → ')
  },
  setup(g) {
    fresh(g.arc!)
    for (const r of g.w.rocks) r.x = r.lastX = 41
  },
  goal(g) {
    const a = g.arc!
    return a.countdown
      ? 'Clear signal'
      : liveLanes(a).length
        ? 'Pulse at ' +
          liveLanes(a)
            .map((i) => 'ABCD'[i])
            .join(' + ')
        : 'Connect the crystals'
  },
  prompt(g, r) {
    const a = g.arc!,
      q = a.relays[r.lane]
    if (!r.job && !q.powered) return near(r, 41, 34) ? '{b} Arm tower ' + 'ABCD'[r.lane] : '← Back to console'
    const live = liveLanes(a)
    if (!q.powered && fault(q) >= 0) return '← → Pick   ↑ Turn   {b} Leave'
    // A routed beam can wait in another pane. Tell a spare operator which
    // tower still needs them, including after an early launch.
    const pending = a.route.filter((i) => !a.relays[i].powered && !canBeam(g, i))
    const spare = pending.filter((i) => g.crew.owner(i) < 0)
    if (spare.length) {
      const target = live.find((i) => spare.includes(i)) ?? spare[0]
      const button = wrap(target - r.lane, 4) === 3 ? '{prev}' : '{next}'
      return button + ' Switch   ' + (station(g.w, target) ? 'Tune ' : 'Arm ') + 'ABCD'[target]
    }
    if (pending.length) return '✓ Ready   Waiting for ' + 'ABCD'[pending[0]]
    if (q.powered) return '♪ On air'
    return live.length ? '✓ Ready   {b} Leave' : '✓ Ready   {a} Send'
  },
  act(g, r, f) {
    if (f.press & K.b && near(r, 41, 34) && r.ground) {
      job(r, 'Armed', 41)
      g.fx('job', r, r.id, 1)
    }
  },
  work(g, r, f) {
    const a = g.arc!,
      q = a.relays[r.lane]
    if (f.press & K.b) {
      g.release(r)
      return
    }
    if (a.countdown) return
    if (!q.powered) {
      if (f.press & (K.left | K.right)) {
        q.cursor = wrap(q.cursor + (f.press & K.right ? 1 : -1), q.angles.length)
        g.fx('move', r)
      }
      if (f.press & (K.up | K.down | K.hit)) {
        q.angles[q.cursor] = 1 - q.angles[q.cursor]
        if (a.twist === Rule.chain && q.cursor + 1 < q.angles.length)
          q.angles[q.cursor + 1] = 1 - q.angles[q.cursor + 1]
        a.shine[r.id].mirrors++
        g.fx('tink', r, r.id)
        if (liveLanes(a).includes(r.lane)) {
          a.beam[r.lane] = q.cooldown = 0
        }
      }
    }
    if (f.press & K.a && a.current < 0 && a.twin < 0) {
      a.current = a.route[0]
      a.twin = a.twist === Rule.duo ? 3 : -1
      a.beam.fill(0)
      a.starts++
      g.fx('bell', r)
    }
  },
  tick,
}
