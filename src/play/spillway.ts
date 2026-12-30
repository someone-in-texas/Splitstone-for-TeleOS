import { K } from '../input.ts'
import { seq, wrap } from '../util.ts'
import type { Run } from './run.ts'
import type { Mechanism } from './logic.ts'
import { near, slab, job, station, type Body, type Platform } from './world.ts'
import { glyphNames } from './terrain.ts'

type Trail = {
  floor: Platform[]
  // The third coordinate is the shutter this cap releases.
  caps: [number, number, number][]
  jets: [number, number][]
  end: [number, number, string, string]
}
export const spillways: Record<string, Trail> = {
  'karst.steps': {
    floor: [
      slab(0, 205),
      slab(245, 311, 112),
      slab(353, 443, 82),
      slab(489, 632),
      slab(640, 733, 65),
      slab(774, 875, 102),
      slab(914, 1025, 128),
      slab(1074, 1178, 115),
      slab(1221, 1410),
    ],
    caps: [
      [160, 136, 196],
      [965, 128, 1011],
    ],
    jets: [[594, 136]],
    end: [1320, 136, 'Read letter', 'Letter found!'],
  },
  'karst.glass': {
    floor: [
      slab(0, 187),
      slab(234, 315, 132),
      slab(354, 435, 58),
      slab(478, 596, 91),
      slab(643, 942),
      slab(819, 879, 52, 'ledge'),
      slab(910, 986, 93, 'ledge'),
      slab(1009, 1099, 134),
      slab(1156, 1235, 92),
      slab(1294, 1387, 95),
      slab(1447, 1580, 106),
    ],
    caps: [
      [537, 91, 575],
      [847, 52, 975],
    ],
    jets: [[295, 132]],
    end: [1517, 106, 'Ring bell', 'The garden answers!'],
  },
  'post.shelves': {
    floor: [
      slab(0, 190),
      slab(225, 490, 147),
      slab(244, 305, 103, 'ledge'),
      slab(337, 396, 59, 'ledge'),
      slab(543, 644, 128),
      slab(685, 793, 60),
      slab(844, 928, 110),
      slab(977, 1049, 87),
      slab(1108, 1480),
      slab(1408, 1461, 100, 'ledge'),
      slab(1304, 1376, 58, 'ledge'),
      slab(1540, 1616, 101),
      slab(1651, 1720, 118),
    ],
    caps: [
      [365, 59, 455],
      [892, 110, 917],
      [1345, 58, 1470],
    ],
    jets: [[622, 128]],
    end: [1678, 118, 'Read invite', 'Invitation found!'],
  },
  'spring.moss': {
    floor: [
      slab(0, 180),
      slab(225, 288, 98),
      slab(337, 399, 62),
      slab(445, 555, 110),
      slab(616, 705, 143),
      slab(733, 815, 76),
      slab(876, 984, 115),
      slab(1032, 1124, 44),
      slab(1183, 1392, 129),
      slab(1461, 1545, 108),
      slab(1617, 1810, 134),
    ],
    caps: [
      [510, 110, 543],
      [1085, 44, 1115],
      [1312, 129, 1360],
    ],
    jets: [
      [674, 143],
      [959, 115],
    ],
    end: [1735, 134, 'Turn wheel', 'The spring is running!'],
  },
  'spring.crown': {
    floor: [
      slab(0, 170),
      slab(222, 304, 122),
      slab(334, 401, 44),
      slab(461, 542, 94),
      slab(617, 892, 146),
      slab(826, 871, 108, 'ledge'),
      slab(730, 794, 62, 'ledge'),
      slab(954, 1038, 104),
      slab(1080, 1160, 40),
      slab(1222, 1296, 87),
      slab(1369, 1435, 128),
      slab(1483, 1553, 67),
      slab(1628, 1702, 120),
      slab(1760, 1834, 52),
      slab(1888, 1990, 93),
    ],
    caps: [
      [359, 44, 389],
      [759, 62, 884],
      [1118, 40, 1147],
      [1512, 67, 1540],
    ],
    jets: [
      [282, 122],
      [1014, 104],
      [1414, 128],
      [1686, 120],
    ],
    end: [1945, 93, 'Read reply', 'A reply from the summit!'],
  },
}

const jet = (r: Body, path: Trail) => path.jets.some(([u, v]) => near(r, u, 22) && Math.abs(r.y - v) < 7)
function nextCap(g: Run) {
  return spillways[g.w.id].caps.find((_, i) => !g.w.on[i])
}
export const spillway: Mechanism = {
  ground: (g) => spillways[g.w.id].floor,
  right(g) {
    const bell = nextCap(g)
    return bell ? bell[2] + 8 : g.def.length
  },
  goal(g) {
    const all = spillways[g.w.id].caps.length,
      done = g.w.on.filter(Boolean).length
    return done < all ? 'Pound the brass caps   ' + done + '/' + all : g.def.goal
  },
  prompt(g, r) {
    if (g.w.solved) return ''
    const path = spillways[g.w.id],
      c = nextCap(g)
    if (c && near(r, c[0], 34) && r.y <= c[1] + 5) return r.ground ? '{a} Jump   {hit} Pound' : '{hit} Pound'
    if (jet(r, path)) return '{a} Jet jump'
    if (c && near(r, c[2], 31)) return '← Find the cap'
    if (!c && near(r, path.end[0], 36)) return '{b} ' + path.end[2]
    return ''
  },
  act(g, r, f, c) {
    const { w } = g,
      path = spillways[w.id]
    // Check the lip, not lastX. A well-timed jump may leave the safe
    // checkpoint by a few pixels before the button edge is processed.
    if (c.jumped && jet(r, path)) {
      r.vy = -6.96
      r.launch = 25
      g.particles(r, 'drop', 12)
      g.fx('splash', r, r.id, 1)
    }
    if (w.solved) return
    const cap = nextCap(g)
    if (cap) {
      if (c.slam && near(r, cap[0], 24) && Math.abs(r.y - cap[1]) < 4) {
        const i = path.caps.indexOf(cap)
        w.on[i] = true
        g.unpin()
        g.fx('bell', r, i, 1)
        g.particles(r, 'star', 12)
        g.dirty = true
        g.clearNotice()
      } else if (c.landed && near(r, cap[0], 21) && r.y === cap[1] && !g.noticeTime) {
        g.say(
          [
            'Jump, then press {hit} in the air.',
            'Hop above the cap and pound with {hit}.',
            'Over the brass? Press {hit} before landing.',
            'Jump with {a}, then tap {hit} to ring the cap.',
          ],
          98,
        )
      }
      return
    }
    const [end, y] = path.end
    if (f.press & K.b && near(r, end, 36) && r.ground && r.y === y) {
      g.fx('bell', r, 4, 1)
      g.solve(path.end[3] + '   Downstream  →', 85)
    }
  },
  ping(g) {
    const cap = nextCap(g)
    return cap ? 'Brass cap ' + (g.w.on.filter(Boolean).length + 1) + '    •    Jump and pound' : g.def.goal
  },
}

export const spacing = 260
export const bankWidth = 154
export const floodOrder = (stage: number) =>
  stage === 7 ? [1, 0, 1, 0] : stage === 8 ? [1, 0, 0, 1, 1, 0] : [1, 2, 3, 0, 3, 2, 1, 0]
export const pumpPlaces = (stage: number) =>
  stage === 7 ? [46, 108] : stage === 8 ? [31, 77, 123] : [22, 59, 96, 133]
const reach = (stage: number) => (stage === 9 ? 18 : 22)
export const pumpX = (start: number, stage: number, n: number) => start + pumpPlaces(stage)[n]
export const raftY = (stage: number, span: number, lane: number) => 112 - ((stage + span + lane) % 3) * 12
const bank = 'ABCD'
export function ferry(g: Pick<Run, 'w' | 'def'>) {
  const { w, def } = g,
    turns = floodOrder(def.stage)
  const count = (i: number) => turns.slice(0, w.step).filter((n) => n === i).length
  const to = turns[w.step] ?? 1,
    from = def.lanes === 2 ? 1 - to : (turns[w.step - 1] ?? 0)
  const span = count(to),
    bankX = span * spacing,
    pump = count(from) * spacing
  const sign = wrap([1, 0, 0, 2, 3, 1, 1, 0][w.step % 8] + w.variant + span, pumpPlaces(def.stage).length)
  const actor = station(w, from)
  return { from, to, span, bankX, pump, sign, actor, count }
}
export const flood: Mechanism = {
  setup({ def, w }) {
    // A second worker on either bank starts clear of the middle pump.
    for (const r of w.rocks) if (r.id >= def.lanes) r.x = r.lastX = 138
  },
  ground(g, lane) {
    const { count, to, actor } = ferry(g)
    const shore = seq((g.def.length - bankWidth) / spacing + 1, (i) =>
      slab(spacing * i, spacing * i + bankWidth),
    )
    const n = count(lane)
    for (let i = 0; i < n + (lane === to && actor ? 1 : 0); i++) {
      const x = i * spacing + 207,
        half = 32 - (g.def.stage - 7) * 5
      shore.push(slab(x - half, x + half, raftY(g.def.stage, i, lane), 'bridge', 0, i < n))
    }
    return shore
  },
  right(g, r) {
    if (g.w.solved) return g.def.length
    const { count, to, actor } = ferry(g)
    const open = count(r.lane) + (to === r.lane && actor ? 1 : 0)
    return Math.min(g.def.length, Math.max(r.x + 15, open * spacing + bankWidth + 8))
  },
  goal(g) {
    const { from, to, actor } = ferry(g)
    return (
      (actor ? bank[to] + ' crosses' : bank[from] + '   Pump for ' + bank[to]) +
      '    •    ' +
      g.w.step +
      '/' +
      floodOrder(g.def.stage).length
    )
  },
  prompt(g, r) {
    if (g.w.solved) return ''
    const { from, to, actor, pump, bankX } = ferry(g)
    if (r === actor)
      return '{b} Leave   ' + (g.crew.count < g.def.lanes ? '{next} Switch' : bank[to] + ' crosses')
    if (r.lane === to && near(r, bankX + bankWidth, 125))
      return actor ? '{a} Jump across' : 'Pump at ' + bank[from]
    if (r.lane === from && !actor) {
      const n = pumpPlaces(g.def.stage).findIndex((x) => near(r, pump + x, reach(g.def.stage)))
      if (n >= 0) return '{b} Pump  ' + glyphNames[n]
      return r.x < pump ? 'Pump →' : '← Pump'
    }
    return ''
  },
  act(g, r, f) {
    if (g.w.solved) return
    const { from, to, actor, pump, bankX, sign } = ferry(g)
    if (r.lane === to && actor && r.ground && r.x >= bankX + spacing + 11) {
      g.release(actor)
      g.unpin()
      g.w.step++
      g.particles(r, 'star', 12)
      g.fx('yes', r, r.lane, 1)
      g.clearNotice()
      if (g.w.step === floodOrder(g.def.stage).length)
        g.solve(
          ['All ferries moored!', 'The last parcel is across!', 'All four fountains flowing!'][
            g.def.stage - 7
          ],
          160,
        )
      return
    }
    if (r.lane !== from || actor || !r.ground || !(f.press & K.b)) return
    const n = pumpPlaces(g.def.stage).findIndex((x) => near(r, pump + x, reach(g.def.stage)))
    if (n < 0) return
    if (n !== sign) {
      g.fx('no', r)
      g.say('Check the shape at bank ' + bank[to] + '.', 86)
      return
    }
    job(r, 'Pump', pumpX(pump, g.def.stage, sign))
    g.fx('job', r, r.lane, 1)
    g.particles(r, 'drop', 7)
    g.clearNotice()
    g.pin(r.id, 0)
  },
  work(g, r, f) {
    if (f.press & K.b) {
      g.release(r)
      g.unpin()
    }
  },
  help(g) {
    const { from, to, actor, sign } = ferry(g)
    return actor
      ? 'Take bank ' + bank[to] + '. Jump onto the ferry and across to the next stripe.'
      : 'Use {b} on the ' + glyphNames[sign] + ' pump at ' + bank[from] + '. Then cross at ' + bank[to] + '.'
  },
  ping(g, r) {
    if (g.w.solved) return ''
    const { to, from, sign, actor } = ferry(g)
    g.w.ping.to = r.lane === to ? from : to
    return actor
      ? 'Ferry at ' + bank[to] + '    •    Jump across'
      : bank[from] + '  ' + glyphNames[sign] + '   →   ' + bank[to]
  },
}
