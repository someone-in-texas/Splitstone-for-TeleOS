import { Ink, GOLD, IVORY, MINT, NIGHT, PALE, ROSE, SURF, colors, emblem, gleam, mix, round } from './ink.ts'
import { text, plate } from './type.ts'
import { boat } from './purl.ts'
import { disk } from './spillway.ts'
import { lerp } from '../util.ts'
import { station } from '../play/world.ts'
import type { Run } from '../play/run.ts'
import {
  bearing,
  direction,
  legTicks,
  pierAt,
  pierName,
  pierX,
  pierY,
  traceBoat,
  waterway,
  type Chart,
} from '../play/current.ts'
import { pressX, impression } from '../play/proof.ts'
import { bells, shower, dropX, flightTicks } from '../play/rain.ts'

// The three workbenches share a brass frame. They all fit in one
// four-player pane, including a narrow screen with the largest badges.
const dark = '#171833',
  head = '#472842',
  rim = '#9c5550'
function pin(d: Ink, x: number, y: number, active: boolean) {
  d.oval(x, y, 3, 3, NIGHT)
  d.oval(x, y, 2, 2, active ? MINT : '#d68b52')
  d.dot(x - 1, y - 1, IVORY)
}
function arrow(d: Ink, c: Chart, i: number, j: number, col: string) {
  const a = direction(c, i, j)
  text(d, a, 0, -10, col, 3, 'center', NIGHT)
  if (a === '↑' || a === '↓') {
    const u = a === '↑' ? -1 : 1
    plate(d, 20, 6 * u - 7, 14, 15, NIGHT, col)
    text(d, pierName(c, j)[0], 27, 6 * u - 4, IVORY, 1, 'center')
  }
}
function pilotBoat(d: Ink, chart: Chart, lane: number, a: number, b: number, p: number, t: number) {
  const from = Math.floor(a / chart.cols),
    to = Math.floor(b / chart.cols)
  if (lane !== from && lane !== to) return
  const x = lerp(pierX(chart, a), pierX(chart, b), p)
  const y = lane === from ? (to - from) * p * 138 : (from - to) * (1 - p) * 138
  const h = pierY + 10 + round(y + Math.sin(t * 0.16) * 2)
  d.halo(x, h - 8, 33, MINT, 0.52)
  boat(d, x, h, GOLD, true)
  d.r(x - 13, h + 1, 27, 1, MINT)
}
export function currentScene(d: Ink, g: Run, lane: number, t: number) {
  const { w, def } = g,
    c = waterway(def, w.variant)
  const { visited, pier } = traceBoat(c, w)
  const count = w.solved || (w.delay && !w.step) ? visited.length : w.step
  const lit = visited.slice(0, count)
  const active = g
    .active()
    .filter((r) => r.lane === lane)
    .map((r) => pierAt(c, lane, r.x))
  d.r(18, pierY - 7, 283, 16, NIGHT)
  d.r(20, pierY - 4, 279, 10, '#216286')
  for (let j = 0; j < 16; j++)
    d.r(
      21 + ((17 * j + Math.floor(t * 0.27)) % 272),
      pierY - 2 + (j % 6),
      6,
      1,
      j % 2 ? '#509eb4' : '#2d7696',
    )
  for (let col = 0; col < c.cols; col++) {
    const i = lane * c.cols + col,
      x = pierX(c, i),
      y = pierY
    const v = lit.includes(i),
      bad = !w.step && w.delay > 0 && i === pier
    const gold = active.includes(i) && !w.step && !w.solved
    const edge = bad ? ROSE : v ? MINT : gold || i === c.star ? GOLD : '#cb8452'
    d.r(x - 5, y, 11, 136 - y, NIGHT)
    d.r(x - 3, y, 7, 136 - y, '#944445')
    d.r(x - 2, y, 2, 136 - y, edge)
    d.r(x - 18, 132, 37, 4, NIGHT)
    d.r(x - 16, 133, 33, 2, edge)
    disk(d, x, y, 19, edge, v ? '#165766' : dark)
    if (i === c.star) {
      d.halo(x, y, 20, GOLD, 0.5)
      const pts: number[] = []
      for (let k = 0; k < 10; k++) {
        const a = (k * Math.PI) / 5,
          r = k % 2 ? 6 : 14
        pts.push(x + r * Math.sin(a), y - r * Math.cos(a))
      }
      d.poly(GOLD, pts)
      gleam(d, x - 1, y - 1, 3, IVORY)
    } else {
      const next = c.options[i][bearing(c, w, i)]
      // Brass arrowheads show all other turns, even before a rock
      // reaches this pier. Reserve the white arrow for the current turn.
      for (const j of c.options[i]) {
        if (j === next) continue
        const dx = (j % c.cols) - col,
          dy = Math.floor(j / c.cols) - lane
        const side = (u: number, v: number) => [x + (14 + u) * dx + v * dy, y + (14 + u) * dy + v * dx]
        d.poly(NIGHT, [...side(6, 0), ...side(-4, -6), ...side(-4, 6)])
        d.poly(GOLD, [...side(4, 0), ...side(-3, -4), ...side(-3, 4)])
      }
      d.save(x, y)
      arrow(d, c, i, next, v ? MINT : IVORY)
      d.end()
    }
    plate(d, x - 12, 37, 25, 13, NIGHT, edge)
    text(d, pierName(c, i), x, 40, edge, 1, 'center')
    if (gold) {
      d.r(x - 17, y + 22, 35, 2, GOLD)
      gleam(d, x - 15, y - 16, 2 + Math.sin(t * 0.15), IVORY)
    }
  }
  if (!w.step) {
    if (lane === 0 && !w.solved) {
      d.save(pierX(c, 0) - 26, pierY - 8, 0.65)
      boat(d, 0, 0, GOLD)
      d.end()
    }
  } else {
    const here = visited[w.step - 1],
      next = visited[w.step] ?? here
    pilotBoat(d, c, lane, here, next, g.opt.reduceMotion ? 0 : 1 - w.delay / legTicks, t)
  }
}

export const printCenters = [66, 160, 254]
export function proofScene(d: Ink, g: Run, lane: number, t: number) {
  const { w } = g,
    { target, layers, printed, exact } = impression(g)
  const ready = !!station(w, lane),
    c = colors[lane]
  d.r(32, 46, 256, 13, NIGHT)
  d.r(33, 48, 254, 8, rim)
  d.r(34, 49, 251, 2, GOLD)
  for (const x of [34, 286]) {
    d.r(x - 4, 52, 9, 85, NIGHT)
    d.r(x - 2, 52, 5, 84, '#8e4b47')
    d.r(x - 1, 52, 1, 84, '#eea45c')
    pin(d, x, 86, ready)
  }
  for (const [n, x] of printCenters.entries()) {
    const shade = n === 0 ? c : n === 1 ? (exact ? MINT : IVORY) : GOLD
    const y = 48
    plate(d, x - 32, y - 11, 65, 60, head, shade)
    text(d, ['STAMP ' + 'ABCD'[lane], 'PRINT', 'GOAL'][n], x, y - 9, shade, 1, 'center')
    d.r(x - 22, y + 1, 44, 44, NIGHT)
    for (let i = 0; i < 36; i++) {
      const u = x - 21 + 7 * (i % 6),
        v = y + 2 + 7 * Math.floor(i / 6)
      let fill = '#302443'
      if (n === 0 && layers[lane].includes(i)) fill = c
      if (n === 1 && printed[i].length) fill = printed[i].length === 1 ? colors[printed[i][0]] : ROSE
      if (n === 2 && target[i]) fill = GOLD
      d.r(u, v, 6, 6, fill)
      if (fill !== '#302443') d.r(u, v, 6, 1, mix(fill, IVORY, 0.55))
      if (n === 1 && printed[i].length > 1) {
        d.line(u + 1, v + 1, u + 4, v + 4, NIGHT)
        d.line(u + 4, v + 1, u + 1, v + 4, NIGHT)
      }
      if (n === 1 && printed[i][0] === lane && printed[i].length === 1) d.r(u + 2, v + 2, 2, 2, NIGHT)
    }
    pin(d, x - 28, y - 5, n === 0 ? ready : exact)
    pin(d, x + 28, y - 5, n === 0 ? ready : exact)
    if (n === 1 && w.delay) {
      const yy = round(20 * (1 + Math.sin((w.delay / 41) * Math.PI * 2)))
      d.r(x - 28, y + yy, 56, 4, NIGHT)
      d.r(x - 27, y + yy + 1, 54, 2, IVORY)
    }
  }
  for (const [x, s] of [
    [113, '+'],
    [207, exact ? '✓' : '='],
  ] as const) {
    disk(d, x, 63, 11, exact ? MINT : GOLD, dark)
    text(d, s, x, 58, IVORY, 1.5, 'center')
  }
  d.r(pressX - 6, 94, 13, 43, NIGHT)
  d.r(pressX - 4, 95, 9, 41, '#bd6045')
  d.r(pressX - 2, 95, 4, 41, GOLD)
  const u = ready ? 15 : -15
  d.line(pressX, 126, pressX + u, 105, NIGHT, 5)
  d.line(pressX + 1, 126, pressX + u + 1, 105, IVORY, 2)
  disk(d, pressX + u + 2, 105, 6, ready ? MINT : GOLD, c)
  if (exact) gleam(d, 190, 42, 3 + Math.sin(t * 0.12), MINT)
}

function chime(d: Ink, x: number, y: number, shape: number, lit: boolean, t: number) {
  const c = lit ? GOLD : '#b3765a'
  d.save(x, y)
  d.r(-3, -3, 7, 37, NIGHT)
  d.r(-2, 0, 5, 33, '#af6750')
  d.r(-2, 0, 1, 33, c)
  d.oval(0, 0, 13, 11, NIGHT)
  d.oval(0, 1, 12, 11, c)
  d.r(-14, 6, 29, 9, NIGHT)
  d.r(-13, 7, 27, 6, c)
  d.r(-10, 8, 20, 2, IVORY)
  d.oval(0, 0, 10, 10, dark)
  emblem(d, shape, 0, 0, 6, lit ? colors[shape] : PALE)
  if (lit) {
    d.halo(0, 0, 26, c, 0.25)
    gleam(d, -11, -9, 2 + Math.sin(t * 0.1), IVORY)
  }
  d.end()
}
function drop(d: Ink, x: number, y: number, ink: boolean) {
  const c = ink ? '#ea69b7' : SURF
  d.halo(x, y, 17, c, 0.51)
  d.poly(NIGHT, [x - 7, y, x, y - 13, x + 7, y])
  d.oval(x, y, 7, 7, NIGHT)
  d.poly(c, [x - 5, y, x, y - 10, x + 5, y])
  d.oval(x, y, 5, 5, c)
  d.r(x - 2, y - 4, 2, 4, IVORY)
  d.r(x + 1, y + 3, 2, 1, IVORY)
}
export function rainScene(d: Ink, g: Run, lane: number, t: number) {
  const { w, def } = g,
    pair = Math.floor(lane / 2),
    q = shower(g, pair)
  const playing = lane === q.from
  const bright = q.done ? MINT : playing ? GOLD : SURF
  d.r(25, 56, 270, 7, NIGHT)
  d.r(27, 57, 266, 3, '#713549')
  d.r(27, 57, 266, 1, '#ffc57c')
  for (const x of [26, 294]) disk(d, x, 59, 7, bright, head)
  for (let i = 0; i < q.goal; i++) {
    const x = 307 - 8 * (q.goal - 1 - i)
    d.r(x - 3, 29, 7, 13, NIGHT)
    d.r(x - 2, 30, 5, 10, i < q.count ? MINT : '#4d4264')
    if (i < q.count) d.r(x - 1, 30, 2, 7, IVORY)
  }
  const message = q.done ? 'Duet ✓' : playing ? 'Read ' + 'ABCD'[q.to] : 'Send to ' + 'ABCD'[q.from]
  plate(d, 180, 28, 64, 15, NIGHT, bright)
  text(d, message, 212, 32, bright, 1, 'center')
  for (const [k, x] of bells.entries()) {
    const lit = q.done || playing || k === q.mark
    const cue = !q.done && !playing && k === q.mark
    if (cue) {
      d.halo(x, 70, 41, MINT, 0.48)
      disk(d, x, 58, 16, MINT, dark)
      emblem(d, k, x, 58, 9, colors[k])
    }
    chime(d, x, 92, k, lit, t)
    d.r(x - 21, 132, 43, 4, NIGHT)
    d.r(x - 20, 133, 41, 2, lit ? GOLD : rim)
    if (cue) {
      for (const n of [-1, 1]) d.path(IVORY, [x + n * 23, 52, x + n * 19, 58, x + n * 23, 64], 2)
    } else if (playing && !q.done) {
      const on = Math.abs(q.x - x) <= q.reach && !q.flight
      d.r(x - 1, 69, 3, 7, on ? MINT : NIGHT)
      if (on) d.path(MINT, [x - 8, 72, x, 77, x + 8, 72], 2)
    }
  }
  if (q.done && !q.flight) return
  const ink = def.stage === 8
  if (q.flight) {
    const progress = 1 - q.flight / flightTicks
    const x = playing
      ? dropX(w.t + q.flight, def.stage, pair)
      : dropX(w.t + q.flight - flightTicks, def.stage, pair)
    const y = playing ? -35 + Math.max(0, progress - 0.5) * 184 : 57 - progress * 184
    drop(d, x, y, ink)
  } else if (playing) drop(d, q.x, 58, ink)
}
