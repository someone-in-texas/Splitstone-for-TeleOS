import { K } from '../input.ts'
import { seeded, seq } from '../util.ts'
import type { Mechanism } from './logic.ts'
import type { RoomDef } from './levels.ts'
import type { World } from './world.ts'

// Each stream is a row of the same river chart. Pier numbers go across
// first, then down. The sketches certify a way through, but the boat
// follows the actual arrows: any full tour of the piers counts.
const charts: Record<number, number[][]> = {
  7: [
    [0, 4, 5, 1, 2, 6, 7, 3],
    [0, 4, 5, 1, 2, 3, 7, 6],
    [0, 4, 5, 6, 7, 3, 2, 1],
  ],
  8: [
    [0, 3, 4, 7, 6, 9, 10, 11, 8, 5, 2, 1],
    [0, 1, 2, 5, 8, 7, 4, 3, 6, 9, 10, 11],
    [0, 3, 4, 1, 2, 5, 8, 11, 10, 7, 6, 9],
  ],
  9: [
    [0, 1, 5, 4, 8, 12, 13, 9, 10, 14, 15, 11, 7, 3, 2, 6],
    [0, 4, 5, 1, 2, 3, 7, 6, 10, 9, 8, 12, 13, 14, 15, 11],
    [0, 1, 2, 6, 10, 9, 5, 4, 8, 12, 13, 14, 15, 11, 7, 3],
  ],
}
function plan(def: RoomDef, variant: number) {
  const rows = def.lanes
  const cols = def.stage === 8 ? 3 : 4
  const order = charts[def.stage][variant % 3]
  const size = cols * rows,
    star = order[size - 1]
  const random = seeded(14541 + def.stage * 373 + variant * 917)
  const options = seq(size, (i) => {
    const x = i % cols
    const pool = [x < cols - 1 ? i + 1 : -1, i + cols, x > 0 ? i - 1 : -1, i - cols].filter(
      (n) => n >= 0 && n < size,
    )
    if (i === star) return []
    const next = order[order.indexOf(i) + 1]
    const choices = [next]
    pool.splice(pool.indexOf(next), 1)
    while (pool.length && choices.length < (def.stage === 9 ? 3 : 2))
      choices.push(...pool.splice(Math.floor(random(pool.length)), 1))
    return choices.sort((a, b) => a - b)
  })
  return { order, star, size, cols, rows, options }
}
export type Chart = ReturnType<typeof plan>
let cached: { def: RoomDef; variant: number; chart: Chart } | undefined
export function waterway(def: RoomDef, variant: number) {
  if (!cached || cached.def !== def || cached.variant !== variant)
    cached = { def, variant, chart: plan(def, variant) }
  return cached.chart
}
export const pierX = (chart: Chart, id: number) =>
  chart.cols === 4 ? 52 + 72 * (id % 4) : 64 + 96 * (id % 3)
export const pierY = 69
export const legTicks = 26
export const pierName = (chart: Chart, id: number) =>
  'ABCD'[Math.floor(id / chart.cols)] + (1 + (id % chart.cols))
export const direction = (chart: Chart, i: number, j: number) =>
  j === i + 1 ? '→' : j === i - 1 ? '←' : j === i + chart.cols ? '↓' : '↑'
export const bearing = (chart: Chart, w: World, id: number) =>
  (w.slots[Math.floor(id / chart.cols)] >>> ((id % chart.cols) * 2)) & 3
function dial(chart: Chart, w: World, id: number, n: number) {
  const row = Math.floor(id / chart.cols)
  const bit = (id % chart.cols) * 2
  w.slots[row] = (w.slots[row] & ~(3 << bit)) | (n << bit)
}
export function pierAt(chart: Chart, lane: number, x: number) {
  for (let i = lane * chart.cols; i < (lane + 1) * chart.cols; i++)
    if (Math.abs(x - pierX(chart, i)) <= 28) return i
  return -1
}
export function traceBoat(chart: Chart, w: World) {
  const visited: number[] = []
  let pier = 0
  while (!visited.includes(pier)) {
    visited.push(pier)
    if (pier === chart.star) break
    pier = chart.options[pier][bearing(chart, w, pier)]
  }
  return { visited, pier, arrived: pier === chart.star && visited.length === chart.size }
}
export const current: Mechanism = {
  setup({ w, def }) {
    const chart = waterway(def, w.variant)
    const rng = seeded(756 + w.variant * 1742 + def.stage * 19651)
    for (const [j, id] of chart.order.entries()) {
      const pool = chart.options[id]
      if (!pool.length) continue
      const target = pool.indexOf(chart.order[j + 1])
      const offset = j % 3 === 2 ? 0 : 1 + Math.floor(rng(pool.length - 1))
      dial(chart, w, id, (target + offset) % pool.length)
    }
  },
  goal({ w, def }) {
    const chart = waterway(def, w.variant)
    return w.step ? 'Piers lit    ' + w.step + '/' + chart.size : def.goal
  },
  prompt({ w, def }, r) {
    if (w.solved || w.step) return ''
    const chart = waterway(def, w.variant)
    const i = pierAt(chart, r.lane, r.x)
    return i < 0 || i === chart.star ? '{hit} Test boat' : '{b} Turn   {hit} Test'
  },
  act(g, r, f, c) {
    const { w, def } = g
    if (w.solved || w.step || !r.ground) return
    const chart = waterway(def, w.variant)
    if (c.hit) {
      w.step = 1
      w.delay = legTicks
      g.fx('whistle', r)
      g.clearNotice()
      g.dirty = true
      return
    }
    if (!(f.press & K.b)) return
    const i = pierAt(chart, r.lane, r.x)
    if (i < 0 || i === chart.star) return
    dial(chart, w, i, (bearing(chart, w, i) + 1) % chart.options[i].length)
    w.delay = 0
    g.unpin()
    g.clearNotice()
    g.fx('tink', r, i % 4)
    g.particles(r, 'drop', 5)
    g.dirty = true
  },
  tick(g) {
    const { w, def } = g
    if (w.solved || !w.delay || --w.delay || !w.step) return
    const chart = waterway(def, w.variant)
    const { visited, pier, arrived } = traceBoat(chart, w)
    if (w.step < visited.length) {
      g.fx('chime', undefined, w.step % 4)
      w.step++
      w.delay = legTicks
    } else {
      w.step = 0
      if (arrived)
        g.solve(
          ['All piers lit!', 'Return route complete!', 'Every bend lit up!'][def.stage - 7],
          def.stage === 9 ? 230 : 165,
        )
      else {
        w.delay = 200
        g.fx('no')
        g.say(
          pier === chart.star
            ? [
                'At the star too soon. Visit the dark piers first.',
                'Save the star for last. Light every pier.',
              ]
            : 'Loop at ' + pierName(chart, pier) + '. Try a different turn.',
          155,
        )
      }
      g.dirty = true
    }
  },
  help({ w, def }) {
    const c = waterway(def, w.variant)
    if (traceBoat(c, w).arrived) return 'The route looks good. Strike with {hit} to launch.'
    for (const [j, id] of c.order.entries()) {
      const to = c.order[j + 1]
      if (c.options[id][bearing(c, w, id)] !== to)
        return (
          'One route turns ' +
          direction(c, id, to) +
          ' at ' +
          pierName(c, id) +
          '. Stand beneath it and use {b}.'
        )
    }
    return def.goal
  },
  ping(g, r) {
    const { w, def } = g
    const c = waterway(def, w.variant),
      i = pierAt(c, r.lane, r.x)
    if (i === -1) return 'Stand beneath a pier to pin a turn'
    if (i === c.star) return 'Finish at ' + pierName(c, i)
    const next = c.options[i][bearing(c, w, i)]
    w.ping.to = Math.floor(next / c.cols)
    return pierName(c, i) + '  ' + direction(c, i, next) + '  ' + pierName(c, next)
  },
}
