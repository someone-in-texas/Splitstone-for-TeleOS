import { Ink, NIGHT, GOLD, IVORY, PALE, MINT, ROSE, SURF, round, gem, gleam, colors, emblem } from './ink.ts'
import { plate, label, text } from './type.ts'
import { lamp, wheel } from './scenery.ts'
import { crate } from './junction.ts'
import { wrap } from '../util.ts'
import type { Run } from '../play/run.ts'
import {
  binMarks,
  inspected,
  mirrorAxis,
  mapOnly,
  realMarks,
  bins,
  desk,
  weights,
  parcelX,
  total,
  doors,
  workbench,
  wiring,
  motorX,
} from '../play/sorting.ts'
function slip(d: Ink, x: number, y: number, mark: number, size: number, extra = -1) {
  d.save(x, y, size)
  d.r(-15, -15, 31, 31, NIGHT)
  d.r(-14, -14, 29, 29, '#ffebaf')
  d.r(-13, 0, 27, 1, '#be8a64')
  d.r(0, -13, 1, 27, '#be8a64')
  for (const k of [mark, extra]) {
    if (k < 0) continue
    d.oval(k % 3 ? 7 : -7, k < 2 ? -7 : 7, 3, 3, '#271e3b')
  }
  if (extra >= 0) {
    d.poly('#7ef9e554', [-12, -16, 18, -16, 13, 17, -17, 17])
    d.path('#8beae9', [-12, -16, 18, -16, 13, 17, -17, 17, -12, -16])
    d.r(-10, -14, 11, 1, IVORY)
  }
  d.end()
}
function handle(d: Ink, x: number, y: number, on: boolean) {
  d.r(x - 9, y - 27, 19, 27, '#231b3b')
  d.r(x - 6, y - 24, 13, 23, '#9f5944')
  d.r(x - 6, y - 9, 13, 1, '#f69b53')
  d.line(x - 2, y - 20, x + (on ? 11 : -14), y - 44, NIGHT, 5)
  d.line(x, y - 19, x + (on ? 13 : -12), y - 46, GOLD, 2)
  d.oval(x + (on ? 13 : -12), y - 45, 6, 6, NIGHT)
  d.oval(x + (on ? 13 : -12), y - 45, 5, 5, on ? MINT : ROSE)
  d.r(x + (on ? 11 : -14), y - 47, 3, 2, IVORY)
}
function forgeries(d: Ink, g: Run, lane: number) {
  const q = g.w.glass,
    mirror = g.def.id === 'carbon.facets'
  if (!lane) {
    plate(d, 39, 27, 154, 96, '#482944', '#ce8247')
    const real = realMarks(g)
    real.forEach((n, i) => {
      const x = 81 + i * 68
      slip(d, x, 70, n, 1.7, q.away ? -1 : wrap(n + 1 + q.angle, 4))
      text(d, mirror ? mirrorAxis(g) : i ? 'II' : 'I', x, 107, mirror ? GOLD : PALE, 1, 'center')
    })
    if (mirror) text(d, 'FLIP EACH', 115, 36, GOLD, 1, 'center')
    handle(d, desk, 136, q.away)
  } else
    for (const [i, x] of bins.entries()) {
      const bad = q.bad > 0 ? Math.abs(Math.sin(q.bad * 0.04)) * 18 : 0
      const pair = binMarks(g, i)
      const y = round(95 - bad)
      d.r(x - 36, y, 72, 39, '#2d1b37')
      d.r(x - 34, y + 3, 68, 30, '#8e4346')
      d.r(x - 36, y + 4, 71, 4, '#d4754b')
      d.r(x - 36, y + 18, 71, 3, '#592741')
      if (g.def.stage === 4) gem(d, x, y, 12, 26, colors[i], -3)
      const ready = inspected(g) || g.w.solved
      plate(d, x - 38, y - 51, 77, 40, '#5a3148', ready ? GOLD : '#988a9e')
      slip(d, x - 17, y - 31, pair[0], 1)
      slip(d, x + 17, y - 31, pair[1], 1)
      if (!ready) {
        d.ring(x, y - 12, 4, 6, GOLD, 2)
        plate(d, x - 7, y - 11, 15, 10, GOLD, NIGHT, 1)
        d.r(x - 1, y - 8, 3, 4, NIGHT)
      }
      text(d, 'ABC'[i], x, y + 7, GOLD, 1, 'center')
    }
}
function freight(d: Ink, g: Run, lane: number, t: number) {
  const q = g.w.balance
  const eq = total(g, 0) === total(g, 1),
    col = eq ? MINT : colors[lane]
  d.r(-24, 130, 496, 6, NIGHT)
  d.r(-24, 129, 496, 2, '#dd845c')
  for (let j = 0; j < 6; j++) {
    const x = parcelX(j),
      kg = weights(g)[j]
    d.r(x - 1, -36, 3, 88, '#382340')
    d.r(x, 9, 1, 41, '#b77957')
    wheel(d, x, 42, 9, t * 0.05)
    if (q.deck[j] === lane) {
      const y = q.moving === j ? 92 - Math.abs(Math.sin(q.t * 0.064)) * 117 : 92
      d.r(x - 2, 41, 4, y - 33, NIGHT)
      d.r(x - 16, y - 17, 33, 27, '#241433')
      crate(d, x, y + 12)
      plate(d, x - 20, y - 17, 41, 16, '#2c2035', col)
      text(d, kg + ' kg', x, y - 13, IVORY, 1, 'center')
    } else {
      d.r(x - 3, 45, 6, 20, NIGHT)
      d.ring(x + 2, 66, 4, 4, GOLD)
      d.r(x, 59, 2, 7, NIGHT)
    }
  }
  label(d, 'Scale ' + 'AB'[lane] + '    ' + total(g, lane) + ' kg', 205, 28, col)
}
function arch(d: Ink, x: number, y: number, n: number, chosen: boolean) {
  const col = n ? SURF : PALE
  d.save(x, y)
  d.oval(0, -61, 44, 43, '#0c1027')
  d.r(-44, -60, 89, 62, NIGHT)
  d.ring(0, -62, 42, 40, '#78556c', 5)
  d.r(-39, -62, 79, 70, NIGHT)
  d.r(-44, -61, 8, 62, '#93605f')
  d.r(36, -61, 8, 62, '#93605f')
  for (let i = 0; i < 4; i++) for (const k of [-1, 1]) d.r(k * 40 - 5, -56 + i * 15, 11, 4, '#dc8055')
  d.halo(0, -38, 44, n ? '#3476ba' : '#5b5276', 0.74)
  if (n) {
    gem(d, -13, -24, 8, 30, SURF, -6)
    gem(d, 5, -22, 12, 48, MINT, 2)
    gem(d, 19, -24, 7, 22, PALE, 5)
  } else {
    for (let i = 0; i < 5; i++) {
      const y = -25 - i * 7
      d.poly('#585572', [-23, y - 4, 3, y - 11, 24, y - 6, 0, y])
      d.path('#c3bdd6', [-23, y - 4, 0, y, 24, y - 6])
    }
  }
  d.r(-36, -4, 72, 4, chosen ? MINT : col)
  lamp(d, 0, -97)
  label(d, n ? 'DIAMOND' : 'GRAPHITE', 0, -79, col)
  if (chosen) {
    gleam(d, -36, -88, 4, GOLD)
    gleam(d, 36, -88, 4, GOLD)
  }
  d.end()
}
export function samplePair(d: Ink, x: number, y: number, choice: number, done: boolean[]) {
  for (let i = 0; i < 2; i++) {
    const X = x + i * 82
    plate(d, X - 37, y - 32, 75, 78, '#262039', choice === i ? GOLD : '#78607b')
    if (i) {
      d.line(X - 17, y + 14, X + 12, y - 17, '#0c1024', 9)
      d.line(X - 15, y + 13, X + 13, y - 15, '#d17d46', 6)
      d.line(X - 14, y + 13, X + 12, y - 13, GOLD, 2)
      d.poly('#ffe3a2', [X - 9, y + 18, X - 20, y + 21, X - 15, y + 11])
      d.r(X - 21, y + 20, 4, 3, NIGHT)
      d.line(X + 11, y - 16, X + 17, y - 10, ROSE, 3)
    } else {
      d.poly('#65bbeb', [X - 20, y - 6, X - 11, y - 15, X + 10, y - 15, X + 20, y - 6, X, y + 18])
      d.poly('#c1f4ed', [
        X - 20,
        y - 6,
        X - 11,
        y - 15,
        X - 3,
        y - 6,
        X + 5,
        y - 15,
        X + 13,
        y - 6,
        X,
        y + 18,
      ])
      d.path(IVORY, [X - 20, y - 6, X + 20, y - 6, X, y + 18, X - 20, y - 6])
      gleam(d, X - 12, y - 14, 3)
    }
    text(d, i ? 'Graphite' : 'Diamond', X, y + 26, IVORY, 1, 'center')
    if (done[i]) text(d, i ? 'Click' : 'Open', X, y + 36, i ? MINT : ROSE, 1, 'center')
  }
}
export function boardPoint(i: number) {
  return [64 + (i % 5) * 25, 55 + Math.floor(i / 5) * 20]
}
function wire(d: Ink, g: Run, lane: number, t: number) {
  const q = g.w.power,
    path = wiring(g),
    map = lane && mapOnly(g),
    X = lane ? motorX : workbench
  d.r(X - 6, 65, 11, 71, NIGHT)
  d.r(X - 4, 65, 6, 71, '#71617d')
  d.r(192, 62, X - 190, 7, NIGHT)
  d.r(190, 64, X - 190, 2, q.circuit ? MINT : '#c77b52')
  lamp(d, X, 61, q.circuit)
  if (lane) {
    for (let j = 0; j < 2; j++) wheel(d, 282 + j * 21, 111, 14, g.w.solved ? t : 0)
    handle(d, X, 136, g.w.solved)
  } else wheel(d, X, 104, 16, t * 0.17)
  if (!lane && !q.ink) {
    samplePair(d, 76, 69, g.w.slots[0], q.tested)
    return
  }
  plate(d, 42, 23, 148, 104, lane ? '#232044' : '#402d41', q.circuit ? MINT : GOLD)
  text(d, map ? 'CONTACT MAP' : lane ? 'BLUEPRINT' : 'SIGNAL', 116, 36, lane ? SURF : IVORY, 1, 'center')
  if (map)
    for (const i of path) {
      const [x, y] = boardPoint(i)
      if (i % 5 < 4 && path.includes(i + 1)) d.r(x, y - 1, 25, 3, '#4b507e')
      if (path.includes(i + 5)) d.r(x - 1, y, 3, 20, '#4b507e')
    }
  for (let i = 0; i < 20; i++) {
    const [x, y] = boardPoint(i),
      valid = path.includes(i)
    d.oval(x, y, 7, 7, NIGHT)
    if (valid) d.oval(x, y, 5, 5, lane ? SURF : '#db9961')
    else {
      d.line(x - 2, y - 2, x + 2, y + 2, '#8c6072')
      d.line(x + 2, y - 2, x - 2, y + 2, '#8c6072')
    }
  }
  const visited = lane && !map ? path : q.trace.slice(0, q.length)
  if (visited.length) d.path(lane ? '#9ad9ed' : q.circuit ? MINT : IVORY, visited.flatMap(boardPoint), 3)
  for (const i of visited) {
    const [x, y] = boardPoint(i)
    d.oval(x + 1, y + 1, 3, 3, lane ? '#75ecff' : IVORY)
  }
  const [x, y] = boardPoint(path[0]),
    [u, v] = boardPoint(path.at(-1)!)
  d.r(x - 3, y - 3, 7, 7, MINT)
  emblem(d, 3, u, v, 9, NIGHT)
  emblem(d, 3, u, v, 7, GOLD)
  emblem(d, 3, u, v, 3, NIGHT)
  if (!lane && q.length) {
    const [X, Y] = boardPoint(q.trace[q.length - 1])
    d.ring(X, Y, 9, 9, GOLD, 2)
  }
}
export function sortingScene(d: Ink, g: Run, lane: number, t: number) {
  const { def, w } = g
  if (def.kind === 'trail' && def.stage >= 3 && def.stage <= 4 && !w.solved) {
    d.halo(1120, 43, 25, GOLD, 0.54)
    if (def.id === 'carbon.offcut') {
      d.r(1117, 43, 7, 22, NIGHT)
      d.r(1122, 54, 8, 9, NIGHT)
      d.r(1119, 43, 3, 20, GOLD)
      for (const y of [55, 60]) d.r(1122, y, 6, 2, GOLD)
      d.ring(1120, 41, 8, 8, NIGHT, 5)
      d.ring(1120, 41, 8, 8, GOLD, 3)
      d.ring(1120, 41, 7, 7, IVORY)
    } else {
      d.r(1108, 33, 24, 29, NIGHT)
      d.r(1110, 34, 20, 26, IVORY)
      if (def.id === 'carbon.print') {
        d.path('#473850', [1113, 55, 1118, 55, 1118, 40, 1126, 40], 3)
        d.oval(1114, 55, 3, 3, MINT)
        d.oval(1125, 40, 3, 3, '#ba653f')
      } else {
        for (let i = 0; i < 4; i++) d.r(1113, 38 + i * 4, 13, 1, '#815051')
        d.r(1121, 52, 5, 5, ROSE)
      }
    }
    gleam(d, 1127, 32, 3)
  }
  if (def.kind === 'ledger') forgeries(d, g, lane)
  if (def.kind === 'balance') freight(d, g, lane, t)
  if (def.kind === 'fork') doors.forEach((x, i) => arch(d, x, 136, i, w.step === i + 1))
  if (def.kind === 'circuit') wire(d, g, lane, t)
}
