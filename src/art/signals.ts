import { Ink, NIGHT, MINT, IVORY, ROSE, colors, emblem } from './ink.ts'
import { clamp, wrap } from '../util.ts'
import type { Run } from '../play/run.ts'

import type { Pane } from '../ui/camera.ts'
import { candidates } from '../play/junction.ts'
import { piston, lockPin } from '../play/river.ts'
import { columns, deliveryTarget, nests, sequence, activeBed } from '../play/terrain.ts'
import { bins, wiring, parcelX, motorX } from '../play/sorting.ts'
import { boardPoint } from './sorting.ts'
import { panels, switches, rings, tuned, callRing } from '../play/gallery.ts'
import { isBrake, token, echoLane, echoTarget, stones } from '../play/night.ts'
import { ferry, pumpX, spillways } from '../play/spillway.ts'
import { waterway, pierAt, pierX, pierY, bearing } from '../play/current.ts'
import { bells, shower, dropX, flightTicks } from '../play/rain.ts'
import { routes } from '../arcade/delivery.ts'
import { ledge } from '../arcade/climb.ts'
type Spot = [number, number, number]
type Projection = { x: number; y: number; quality: number }
const nearest = (xs: number[], x: number) => xs.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a))

// Resolve in the world first. The screen positions are derived from the
// actual cameras, so this also works after swapping or resizing the views.
function spots(g: Run): Spot[] {
  const { w, def, arc: a } = g
  const { from: i, to: j, note, symbol } = w.ping
  const r = g.origin
  const origin: Spot = [i, r.x, r.y - 19]
  const pair = (u: number, v: number, x: number, y: number): Spot[] => [
    [i, u, v],
    [j, x, y],
  ]
  const both = (x: number, y: number): Spot[] => pair(x, y, x, y)
  if (note === 'Gap') return pair(303, [115, 92, 69][w.slots[i]], 83, [113, 90, 67][w.target[i]])
  if (a && note === 'Pass') {
    const q = routes(a, i).find((q) => q.to === j)!
    return pair(q.x, 120, q.exit, 45)
  }
  if (a && note === 'Lift') {
    const p = ledge(a, i, a.steps[i], w.t),
      q = ledge(a, j, a.lifts[j], w.t)
    return pair(p.x, p.y, q.x, q.y)
  }
  if (symbol || w.solved) return [origin]
  switch (def.kind) {
    case 'spillway': {
      const path = spillways[w.id],
        cap = path.caps.find((_, i) => !w.on[i])
      if (!cap) return [[0, path.end[0], path.end[1] - 29]]
      const [u, y, x] = cap,
        wall = path.floor.find((p) => x >= p.x && x <= p.end)
      return pair(u, y - 12, x, (wall?.y ?? 136) - 54)
    }
    case 'flood': {
      const q = ferry(g)
      return [
        [q.from, pumpX(q.pump, def.stage, q.sign), 74],
        [q.to, q.bankX + 116, 67],
      ]
    }
    case 'current': {
      const c = waterway(def, w.variant),
        k = pierAt(c, i, r.x)
      if (k < 0) return [origin]
      if (k === c.star) return [[i, pierX(c, k), pierY]]
      const target = c.options[k][bearing(c, w, k)]
      return [
        [i, pierX(c, k), pierY],
        [Math.floor(target / c.cols), pierX(c, target), pierY],
      ]
    }
    case 'proof':
      return [
        [i, 66, 69],
        [i, 160, 69],
      ]
    case 'rain': {
      const n = Math.floor(i / 2),
        q = shower(g, n)
      if (q.flight) {
        const finish = w.t + q.flight
        return [
          [q.to, dropX(finish - flightTicks, def.stage, n), 58],
          [q.from, dropX(finish, def.stage, n), 58],
        ]
      }
      return q.done
        ? [origin]
        : [
            [q.to, bells[q.mark], 58],
            [q.from, bells[q.mark], 92],
          ]
    }
    case 'water':
      return [
        [0, piston(g), 96],
        [1, w.rocks.some((r) => r.job) ? lockPin(g) : 258, w.rocks.some((r) => r.job) ? 100 : 83],
      ]
    case 'catch':
      return [[0, w.step < 2 ? w.river.pod : w.river.pip, w.step < 2 ? w.river.height : 105]]
    case 'rail':
      return pair(83, [113, 90, 67][w.target[j]], 303, [115, 92, 69][w.slots[j]])
    case 'lens': {
      const q = w.glass,
        k = w.step ? q.star : i ? candidates(w)[q.stamp] : q.away ? q.ink : -1
      return k < 0 ? both(206, 78) : both(111 + ((k % 5) - 2) * 18, 79 + (Math.floor(k / 5) - 2) * 18)
    }
    case 'pipes': {
      if (w.on.slice(0, 3).every(Boolean))
        return [
          [0, 240, 122],
          [1, 438, 52],
        ]
      const lane = activeBed(g)
      if (def.id !== 'pipes.lift') {
        const n = sequence(g)[w.step]
        if (n !== undefined)
          return [
            [1 - lane, 144, 56],
            [lane, columns[n], 90],
          ]
      }
      const x = nearest(columns, r.x)
      return [
        [0, x, 90],
        [1, x, 122],
      ]
    }
    case 'ledger':
      return [
        [0, 115, 70],
        [1, i ? nearest(bins, r.x) : 192, 64],
      ]
    case 'balance':
      return both(
        nearest(
          w.balance.deck.map((_, n) => parcelX(n)),
          r.x,
        ),
        109,
      )
    case 'send': {
      const n = deliveryTarget(g)
      return [
        [1, nests[n], n === 1 ? 59 : 93],
        [0, 164 + n * 57, 56],
      ]
    }
    case 'circuit': {
      const q = w.power
      if (q.circuit)
        return [
          [0, 232, 63],
          [1, motorX, 84],
        ]
      if (!q.ink)
        return [
          [0, 112, 60],
          [1, 112, 60],
        ]
      const path = wiring(g),
        bad = q.trace.slice(0, q.length).findIndex((n, k) => n !== path[k])
      const [x, y] = boardPoint(path[bad < 0 ? q.length : bad] ?? path[0])
      return both(x, y)
    }
    case 'signals': {
      const height = (n: number) =>
        [108, 83, 58][isBrake(g, n) ? token(g, n) : w.trains[Math.floor(n / 2)].point]
      return pair(177, height(i), 177, height(j))
    }
    case 'echo': {
      const tune = echoTarget(g),
        n = w.slots[0],
        lane = echoLane(g)
      return [
        [1 - lane, 201 - tune.length * 18 + n * 36, 54],
        [lane, stones[tune[n]], 78],
      ]
    }
    case 'cases': {
      const n = w.marked[i]
      return n < 0
        ? [
            [i, 70, 61],
            [j, 70, 61],
          ]
        : pair(151 + n * 28, 49, panels[n], 107)
    }
    case 'shutters': {
      const x = nearest(switches, r.x)
      return pair(x, i ? 78 : 51, x, j ? 78 : 51)
    }
    case 'sorter': {
      const i = tuned(w) === 4 ? callRing(w) : -1
      return [[0, i < 0 ? nearest(rings, r.x) : rings[i], 129]]
    }
    case 'delivery': {
      const q = routes(a!, i).find((q) => q.to === j)!
      return pair(q.x, 120, q.exit, 45)
    }
    case 'radio': {
      const [x, y] = a!.relays[i].points.at(-1)!,
        [u, v] = a!.relays[j].points[0]
      return pair(x, y, u, v)
    }
    case 'basalt': {
      const here = ledge(a!, i, a!.steps[i], w.t),
        there = ledge(a!, j, a!.lifts[j], w.t)
      return pair(here.x, here.y, there.x, there.y)
    }
  }
  return [origin]
}

export class Signal {
  anchors: Spot[] = []
  points: Projection[] = []
  prepare(g: Run) {
    this.anchors = g.w.ping.time ? spots(g) : []
    this.points = []
  }
  project(p: Pane, lane: number, cameraX: number, cameraY: number) {
    for (const [k, [l, x, y]] of this.anchors.entries()) {
      if (l !== lane) continue
      const px = (x - cameraX) * p.s,
        py = (y - cameraY) * p.s
      const u = clamp(px, 14, p.w - 14),
        v = clamp(py, 27, p.h - 19)
      const quality =
        (u === px && v === py ? 10 : 0) + (p.mini ? 0 : p.seat >= 0 ? 4 : 1) - Math.abs(u - px) * 0.001
      if (!this.points[k] || this.points[k].quality < quality)
        this.points[k] = { x: p.x + u, y: p.y + v, quality }
    }
  }
  draw(d: Ink, g: Run) {
    if (!this.anchors.length) return
    const { w, opt } = g,
      ping = w.ping
    const auto = ['Lift', 'Pass', 'Gap'].includes(ping.note)
    const c = ping.note === 'Gap' ? ROSE : ping.note === 'Pass' ? colors[ping.symbol] : MINT
    const t = opt.reduceMotion || opt.reduceFlashes ? 0 : w.t
    const [a, b] = this.points
    // A short trail makes the connection visible. Only the two corner marks
    // remain after the initial pulse. In still mode the dashes do not travel.
    const age = w.t - g.origin.t
    if (a && b && (auto || age < 64)) {
      const span = Math.hypot(b.x - a.x, b.y - a.y),
        n = Math.floor(span / 10)
      const phase = t ? wrap(t, 9) / 9 : 0
      for (let i = 2; i < n - 2; i++) {
        const f = (i + phase) / n
        const x = a.x + (b.x - a.x) * f,
          y = a.y + (b.y - a.y) * f - 18 * Math.sin(Math.PI * f)
        d.r(x - 1, y - 1, 4, 4, '#100f29aa')
        d.r(x, y, 2, 2, i % 3 ? c : IVORY)
      }
    }
    for (const spot of this.points) {
      if (!spot) continue
      const { x, y } = spot,
        k = auto ? 8 : 12
      const radius = k + (t ? Math.round(2 * Math.sin(t * 0.16)) : 0)
      d.halo(x, y, 22, c, 0.24)
      for (const u of [-1, 1])
        for (const v of [-1, 1]) {
          const X = x + u * radius,
            Y = y + v * radius
          d.r(X - (u > 0 ? 5 : 1), Y - 1, 7, 3, NIGHT)
          d.r(X - 1, Y - (v > 0 ? 5 : 1), 3, 7, NIGHT)
          d.r(X - (u > 0 ? 4 : 0), Y, 5, 1, c)
          d.r(X, Y - (v > 0 ? 4 : 0), 1, 5, c)
        }
      if (!auto) {
        emblem(d, ping.symbol, x, y - radius, 4, NIGHT)
        emblem(d, ping.symbol, x, y - radius, 2, c)
      }
    }
  }
}
