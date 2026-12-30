import { K } from '../input.ts'
import { wrap } from '../util.ts'
import type { Mechanism } from './logic.ts'
import type { Run } from './run.ts'
import { slab, station, job, near } from './world.ts'
export const glyphNames = ['Sun', 'Peak', 'Box', 'Kite']
export const rollers = [
  [357, 136],
  [904, 123],
]
// The original workshops shared the office floor. Keep its exact ledges
// and crossing indices for any party already partway through that room.
export const workshopRoute = (g: Run) => g.w.flags.includes('carbon.floor')
export const printing = (g: Run) => g.def.id === 'carbon.print' && workshopRoute(g)
export function trailGround(g: Run) {
  if (g.def.id === 'river.skips')
    return [
      slab(0, 177),
      slab(177, 286, 136, 'slope', 20),
      slab(286, 406, 156),
      slab(456, 562, 144),
      slab(562, 628, 144, 'slope', -8),
      slab(628, 936),
      slab(662, 742, 98, 'ledge'),
      slab(759, 826, 58, 'ledge'),
      slab(936, 1009, 136, 'slope', -14),
      slab(1009, 1210, 122),
    ]
  if (g.def.id === 'pipes.quarry')
    return [
      slab(0, 190),
      slab(234, 323, 117),
      slab(348, 437, 102),
      slab(474, 564, 118),
      slab(606, 689, 96),
      slab(723, 810, 125),
      slab(855, 950, 141),
      slab(980, 1348, 136),
      slab(1013, 1093, 99, 'ledge'),
      slab(1112, 1196, 65, 'ledge'),
    ]
  if (g.def.id === 'night.platform')
    return [
      slab(0, 217),
      slab(265, 403, 124),
      slab(450, 599, 137),
      slab(621, 1068, 140),
      slab(889, 994, 99, 'ledge'),
      slab(755, 847, 61, 'ledge'),
      slab(1112, 1218, 119),
      slab(1262, 1530, 136),
    ]
  if (printing(g))
    return [
      slab(0, 552),
      slab(484, 549, 97, 'ledge'),
      slab(416, 477, 57, 'ledge'),
      slab(593, 650, 115),
      slab(695, 776, 92),
      slab(830, 968, 123),
      slab(1016, g.def.length, 149),
      slab(1127, 1201, 105, 'ledge'),
      slab(1069, 1146, 69, 'ledge'),
    ]
  if (g.def.id === 'carbon.offcut' && workshopRoute(g))
    return [
      slab(0, 193),
      slab(245, 324, 109),
      slab(392, 482, 142),
      slab(422, 479, 60, 'ledge'),
      slab(531, 597, 109),
      slab(638, 723, 88),
      slab(791, 870, 119),
      slab(926, 992, 88),
      slab(1050, g.def.length, 146),
      slab(1062, 1148, 69, 'ledge'),
      slab(1178, 1239, 105, 'ledge'),
    ]
  if (['invoice.archive', 'carbon.print', 'carbon.offcut'].includes(g.def.id))
    return [
      slab(0, 209),
      slab(242, 523, 136),
      slab(303, 374, 95, 'ledge'),
      slab(399, 488, 57, 'ledge'),
      slab(565, 654, 116),
      slab(690, 762, 92),
      slab(808, 881, 118),
      slab(923, g.def.length),
      slab(975, 1054, 101, 'ledge'),
      slab(1075, 1178, 69, 'ledge'),
    ]
  return [slab(0, g.def.length)]
}
export const roots = [346, 889]
export const fork = [1152, 44]
export const trail: Mechanism = {
  setup(g) {
    if (g.def.id === 'carbon.print' || g.def.id === 'carbon.offcut') g.w.flags.push('carbon.floor')
  },
  ground: trailGround,
  right(g) {
    if (printing(g) && !g.w.solved) {
      const roller = rollers.find((_, i) => !g.w.on[i])
      if (roller) return roller[0] + 2
    }
    return g.def.length
  },
  goal(g) {
    if (g.def.id === 'river.skips') return 'Roll through the roots   ' + g.w.on.filter(Boolean).length + '/2'
    if (printing(g) && !g.w.on[1]) return 'Tuck under the ink rollers   ' + Number(g.w.on[0]) + '/2'
    return g.def.goal
  },
  prompt(g, r) {
    if (g.w.solved) return ''
    if (g.def.id === 'river.skips' && roots.some((x) => near(r, x, 94))) return '→ + {roll}  Tuck'
    if (printing(g) && rollers.some(([x], i) => !g.w.on[i] && near(r, x, 94))) return '→ + {roll}  Tuck'
    if (g.def.id === 'night.platform') return near(r, 1440, 34) ? '{b} Ring bell' : ''
    if (g.def.stage >= 3 && near(r, 1120, 52) && r.y < 88)
      return '{b} Take ' + (g.def.stage === 3 ? 'list' : g.def.scene === 'graphite' ? 'rubbing' : 'key')
    if (g.def.id === 'pipes.quarry' && near(r, fork[0], 47) && r.y < 90) return '{b} Take fork'
    return ''
  },
  act(g, r, f) {
    const { w, def } = g
    if (w.solved) return
    if (def.id === 'river.skips') {
      for (const [i, x] of roots.entries()) {
        if (w.on[i] || !near(r, x, 29)) continue
        if (!r.roll || !r.ground) {
          r.x = x - 31
          r.vx = 0
          if (!g.noticeTime) g.say('Move right and hold {roll} to tuck.', 101)
        } else if (r.x > x - 14) {
          w.on[i] = true
          g.fx('yes', r, 0, 1)
          g.particles(r, 'star', 5)
          if (w.on[0] && w.on[1]) g.solve('A perfect fit.  Follow the river →', 52)
        }
      }
    } else if (printing(g) && !w.on[1]) {
      const i = w.on[0] ? 1 : 0
      if (r.roll && r.ground && near(r, rollers[i][0], 26)) {
        w.on[i] = true
        g.dirty = true
        g.fx('thump', r, i, 1)
        g.particles(r, 'star', 5)
        g.say(i ? 'The rubbing is ready!' : 'One more coat of ink.', 100)
      }
    } else if (def.id === 'night.platform') {
      if (near(r, 1440, 34) && f.press & K.b) {
        g.chat('night.station')
        g.solve('The last train is here.', 64)
      }
    } else if (def.stage >= 3 && near(r, 1120, 52) && r.y < 88 && f.press & K.b) {
      if (def.stage === 3) {
        g.chat('invoice.list')
        w.flags.push('found.passenger')
      } else w.flags.push(def.scene === 'graphite' ? 'found.rubbing' : 'found.chute')
      g.solve(def.stage === 3 ? 'List found!  Next stop, the freight line.' : 'Freight line ahead  →', 74)
    } else if (def.id === 'pipes.quarry' && near(r, fork[0], 46) && r.y < 87 && f.press & K.b) {
      g.chat('pipes.fork')
      g.solve('Tuning fork found!', 65)
    }
  },
}
export const columns = [157, 240, 323]
export const sequence = (g: Run) => {
  const id = g.def.id,
    v = g.w.variant
  const pattern = id === 'pipes.hollow' ? [2, 0, 1, 2] : id === 'pipes.reeds' ? [1, 0, 2, 1, 1, 2] : [0, 1, 2]
  return pattern.map((n, i) => wrap(n + v + (v ? i : 0), 3))
}
export const twoBeds = (g: Run) => g.def.id === 'pipes.reeds'
export const keyBed = (g: Run, i: number) => twoBeds(g) || i === 0
export const activeBed = (g: Run) => (twoBeds(g) ? g.w.step % 2 : 0)
export const etched = (g: Run, i: number) => i !== activeBed(g) && g.def.id !== 'pipes.lift' && !g.w.solved
export function stairHeight(g: Run, i: number) {
  return g.w.on[i] ? [117, 98, 80][i] : 208
}
export const pipes: Mechanism = {
  setup(g) {
    g.w.rocks.forEach((r) => {
      if (r.id >= 2) r.x = r.lastX = 87
    })
  },
  ground(g, i) {
    if (keyBed(g, i)) return [slab(0, g.def.length), ...columns.map((x) => slab(x - 29, x + 29, 132, 'key'))]
    return [
      slab(0, 122),
      ...columns.flatMap((x, j) => (g.w.on[j] ? [slab(x - 36, x + 36, stairHeight(g, j), 'lift')] : [])),
      slab(379, g.def.length, 80),
    ]
  },
  goal(g) {
    if (g.w.on.slice(0, 3).every(Boolean)) return 'Turn the wheel downstairs'
    if (g.def.id === 'pipes.lift')
      return 'Jump and pound the brass keys   ' + g.w.on.filter(Boolean).length + '/3'
    return (
      (activeBed(g) === 0 ? 'Upper keys' : 'Lower keys') + '   •   ' + g.w.step + '/' + sequence(g).length
    )
  },
  prompt(g, r) {
    if (g.w.solved) return ''
    if (keyBed(g, r.lane) && columns.some((x) => near(r, x, 30)))
      return r.ground ? '{a} Jump   {hit} Pound' : '{hit} Pound'
    if (!keyBed(g, r.lane) && near(r, 437, 29)) return '{b} Turn wheel'
    return ''
  },
  ping(g, r) {
    if (g.w.on.slice(0, 3).every(Boolean)) return 'Turn the wheel in the lower shaft'
    if (!etched(g, r.lane)) return 'Listen to the other shaft'
    return (
      'Pound ' +
      glyphNames[sequence(g)[g.w.step]] +
      ' in the ' +
      (activeBed(g) ? 'lower' : 'upper') +
      ' shaft'
    )
  },
  act(g, r, f, c) {
    const { w, def } = g
    if (w.solved) return
    const plain = def.id === 'pipes.lift',
      paired = twoBeds(g)
    if (!keyBed(g, r.lane)) {
      if (f.press & K.b && near(r, 437, 28) && r.y <= 86) {
        if (w.on.slice(0, 3).every(Boolean))
          g.solve(plain ? 'The organ draws breath!' : 'The hollow pipes sing!', 115)
        else g.say('Three pipes open the wheel.')
      }
      return
    }
    if (!c.slam || !r.ground) return
    const i = columns.findIndex((x) => near(r, x, 31))
    if (i < 0) return
    g.fx('call', r, i, 1)
    if (plain) {
      if (!w.on[i]) {
        w.on[i] = true
        g.particles(r, 'note', 6)
        w.step++
        g.dirty = true
      }
      if (w.step === 3)
        g.say(
          g.active().some((a) => a.lane === 1)
            ? 'Stairs up! Turn the wheel downstairs.'
            : 'The lower stairs are up!  {next} Change rock.',
        )
      return
    }
    const notes = sequence(g)
    if (w.step >= notes.length) return
    if (activeBed(g) !== r.lane || i !== notes[w.step]) {
      g.fx('no', r)
      g.say(
        [
          'A dull knock. Read the other wall.',
          activeBed(g)
            ? 'Try the lower keys. Look upstairs for the sign.'
            : 'Try the upper keys. Look below for the sign.',
        ],
        96,
      )
      return
    }
    w.step++
    g.particles(r, 'star', 7)
    g.dirty = true
    if (!paired) {
      const n = Math.floor((w.step * 3) / notes.length)
      for (let j = 0; j < n; j++) w.on[j] = true
    }
    if (w.step === notes.length) {
      if (paired) g.solve('Two halves of the same tune.', 155)
      else g.say('The steps are up.  Take the wheel below.')
    } else if (paired) {
      g.say(
        [
          'Lower keys, your turn!',
          'Back to the upper keys!',
          'Answer from below!',
          'One more from upstairs!',
          'Last note on the lower keys!',
        ][w.step - 1],
        66,
      )
    }
  },
}
export const chuteX = 221,
  nests = [134, 256, 380]
export const order = (g: Run) => (g.def.stage === 1 ? [1, 2] : g.def.stage === 3 ? [2, 0, 1] : [2, 1, 0, 2])
export const deliveryTarget = (g: Run) => wrap((order(g)[g.w.parcel.delivered] || 0) + g.w.variant, 3)
export const cargo: Mechanism = {
  setup({ w }) {
    // Leave the landing spot below the chute and the first nest visible.
    w.rocks[3].x = w.rocks[3].lastX = 178
  },
  ground(g, i) {
    return i ? [slab(0, g.def.length), slab(207, 293, 102, 'ledge')] : [slab(0, g.def.length)]
  },
  goal(g) {
    const q = g.w.parcel
    if (!q.t) return 'Match the request below   ' + q.delivered + '/' + order(g).length
    if (q.holder === -1) return g.def.stage === 1 ? 'Catch the seed below' : 'Catch the parcel below'
    return 'Take it to the ' + glyphNames[q.shape] + ' marker'
  },
  prompt(g, r) {
    const q = g.w.parcel
    if (g.w.solved) return ''
    if (r.job) return q.t ? '{b} Release spout' : '← → Shape   {a} Send   {b} Leave'
    if (!r.lane && near(r, chuteX, 29)) return '{b} Work spout'
    if (q.holder === r.id && nests.some((x) => near(r, x, 28))) return '{b} Deliver'
    if (q.holder === r.id) return '{hit} Recycle'
    return ''
  },
  act(g, r, f) {
    const { w } = g,
      q = w.parcel
    if (w.solved) return
    if (!r.lane && near(r, chuteX, 29) && f.press & K.b && !station(w, 0)) {
      job(r, 'Spout', chuteX, 136)
      g.fx('job', r)
    }
    if (r.lane !== 1) return
    if (q.t > 51 && q.holder < 0 && near(r, q.x, 28) && Math.abs(r.y - q.y - 14) < 33) {
      q.holder = r.id
      g.fx('catch', r)
      g.particles(r, 'star', 6)
      return
    }
    if (q.holder !== r.id) return
    q.x = r.x
    q.y = r.y - 47
    const i = nests.findIndex((x) => near(r, x, 28))
    if (f.press & K.hit || (f.press & K.b && i >= 0)) {
      if (f.press & K.b && i === q.shape && i === deliveryTarget(g)) {
        q.delivered++
        g.fx('yes', r, 0, 1)
        g.particles(r, 'note', 7)
        w.on[i] = true
        if (q.delivered === order(g).length)
          g.solve(g.def.stage === 1 ? 'The ducks point downstream.' : 'The belt is clear!', 105)
        else
          g.say(
            g.def.stage === 1
              ? 'One hungry duck left!  Send another seed.'
              : 'Next request   •   ' + glyphNames[deliveryTarget(g)] + ' from above',
            126,
          )
      } else if (f.press & K.b && q.shape === deliveryTarget(g)) {
        g.say('Right shape!  Find the ' + glyphNames[q.shape] + ' marker.')
        return
      } else {
        g.fx('no', r)
        g.say('Sent it back up.  Look for ' + glyphNames[deliveryTarget(g)] + '.')
      }
      q.holder = -1
      q.t = 0
      g.dirty = true
    }
  },
  work(g, r, f) {
    const { w } = g,
      q = w.parcel
    if (f.press & K.b) {
      g.release(r)
      return
    }
    if (q.t) return
    if (f.press & 15) {
      w.slots[0] = wrap(w.slots[0] + (f.press & (K.left | K.down) ? -1 : 1), 3)
      g.fx('tink', r, w.slots[0])
    }
    if (f.press & K.a) {
      q.shape = w.slots[0]
      q.x = chuteX
      q.y = 90
      q.t = 1
      q.lane = 0
      g.fx('hit', r)
      const item = glyphNames[q.shape] + (g.def.stage === 1 ? ' seed' : ' parcel')
      g.say(
        item +
          ' on the way!  ' +
          (g.active().some((a) => a.lane === 1) ? 'Catch below.' : '{next} Switch rocks.'),
        98,
      )
    }
  },
  tick(g) {
    const q = g.w.parcel
    if (q.t === 0 || q.holder >= 0) return
    q.t++
    if (q.t === 34) {
      q.lane = 1
      q.x = 92
      g.fx('tink', undefined, q.shape)
    }
    q.y = q.t < 34 ? 90 + q.t * 3 : Math.min(115, 16 + (q.t - 34) * 2.4)
    if (q.t > 78) q.y = 115 - Math.abs(Math.sin(q.t * 0.083) * 9)
  },
  ping(g) {
    return 'Next parcel  /  ' + glyphNames[deliveryTarget(g)]
  },
}
