import { Ink, NIGHT, IVORY, ROSE, GOLD, PALE, MINT, gleam, colors, emblem, round } from './ink.ts'
import { text, plate, label } from './type.ts'

import {
  branches,
  heightNames,
  selector,
  stationRise,
  socket,
  testTicks,
  candidates,
  imageDot,
} from '../play/junction.ts'
import type { Run } from '../play/run.ts'
import { clamp, lerp, wrap, seeded } from '../util.ts'
import { lamp, wheel } from './scenery.ts'
import { rail } from './river.ts'
import { station } from '../play/world.ts'
// The trolley samples the same three segments that the player sees.
// Each selector is anchored to the raised approach used by its remix.
const top = [113, 90, 67]
function rails(g: Run, lane: number) {
  const { w } = g,
    prev = wrap(lane - 1, 4),
    rise = stationRise(w, lane)
  const x = selector(w, lane) + 7,
    y = 107 + rise
  const incoming = top[w.target[prev]],
    outgoing = top[w.slots[lane]]
  const at = (u: number) =>
    u <= x
      ? lerp(incoming, y, clamp((u - 83) / (x - 83), 0, 1))
      : lerp(y, outgoing, clamp((u - x) / (303 - x), 0, 1))
  return { x, y, incoming, outgoing, rise, at }
}
function journey(g: Run) {
  const t = g.w.track.time
  const progress = (t < 0 ? -t / 0.52 : t) - 1
  return { lane: Math.floor(progress / testTicks), x: wrap(progress / testTicks, 1) * 324 }
}
// In a wide pane the shaft continues on both sides of the playable
// ledge. Sign the two ends in world order, even if the players trade seats.
function sidings(d: Ink, g: Run, lane: number) {
  const path = rails(g, lane)
  for (const from of [true, false]) {
    const partner = wrap(lane + (from ? -1 : 1), 4)
    const ink = colors[partner],
      lit = !!station(g.w, partner) || g.w.solved
    const center = from ? -78 : 376
    const start = from ? -157 : 311,
      end = from ? 0 : 502
    const y = from ? path.incoming : path.outgoing + 2
    // Narrow suspended service rails and flanged steelwork, deliberately
    // dimmer than the track in the playable stretch.
    for (let j = start; j < end; j += 54) {
      d.line(j, y + 8, j + 25, y + 29, '#1a1634', 4)
      d.line(j + 25, y + 29, j + 52, y + 8, '#1a1634', 4)
      d.line(j + 25, y + 28, j + 50, y + 8, '#543752')
      d.r(j + 25, y + 5, 3, 25, '#221934')
    }
    d.r(start, y + 4, end - start, 5, NIGHT)
    d.r(start, y, end - start, 3, '#8a5154')
    d.r(start, y - 1, end - start, 1, from || station(g.w, lane) || g.w.solved ? ink : PALE)
    for (let j = start; j < end; j += 9) d.r(j, y + 3, 3, 5, '#654050')
    for (const s of [-1, 1]) {
      const x = center + s * 36
      d.r(x - 2, -58, 4, 111, NIGHT)
      d.r(x - 1, -58, 1, 111, '#776379')
      for (let n = 0; n < 7; n++) d.r(x - 3, 6 * n, 6, 2, '#39253e')
    }
    plate(d, center - 53, 39, 106, 24, NIGHT, '#975866')
    d.r(center - 51, 41, 102, 1, '#603b56')
    emblem(d, partner, center - 43, 50, 5, ink)
    text(d, (from ? 'FROM ' : 'TO ') + 'ABCD'[partner] + ' →', center + 2, 44, ink, 1, 'center')
    text(d, branches[partner], center + 2, 54, IVORY, 1, 'center')
    d.oval(center + 43, 50, 4, 4, '#433251')
    d.oval(center + 43, 50, 2, 2, lit ? MINT : '#94717a')
    if (lit) d.halo(center + 43, 50, 9, ink, 0.39)
  }
}
export function junctionScene(d: Ink, g: Run, lane: number, t: number, wide = false) {
  const { w } = g,
    track = w.track,
    prev = wrap(lane - 1, 4)
  const target = w.target[prev],
    slot = w.slots[lane],
    x = selector(w, lane),
    col = colors[lane],
    active = station(w, lane) || w.solved
  const path = rails(g, lane)
  const y = path.incoming,
    end = path.outgoing,
    bright = track.glow && track.fault === prev ? ROSE : colors[prev]
  // The same brass path enters on the left of its recipient. Height, not color,
  // carries the connection. The engraving identifies the sending station.
  d.r(wide ? -160 : -20, 25, wide ? 680 : 450, 111, '#1713286a')
  for (const X of [31, 95, 158, 236, 310]) {
    d.r(X, -55, 4, 180, NIGHT)
    d.r(X + 2, -52, 1, 176, '#6f525b')
  }
  for (const [j, color] of ['#956b58', '#51757a', '#725984', '#633c6e'].entries()) {
    if (j !== lane) continue
    d.r(wide ? -160 : -12, 23, wide ? 680 : 450, 5, NIGHT)
    d.r(wide ? -160 : -12, 25, wide ? 680 : 450, 1, color)
    for (let X = 0; X < 417; X += 13) d.r(X, 24, 2, 2, '#ae7966')
  }
  if (wide) sidings(d, g, lane)
  // Individual industrial silhouettes behind the empty span.
  if (!lane) {
    for (let i = 0; i < 2; i++) {
      const X = 122 + i * 39,
        Y = 36 + i * 9
      wheel(d, X, Y, 11, t * 0.12)
      d.r(X - 9, Y, 1, 59, NIGHT)
      d.r(X + 10, Y, 1, 60, NIGHT)
      d.r(X - 14, Y + 47, 30, 19, '#462946')
      d.r(X - 13, Y + 49, 28, 2, '#843f42')
    }
  } else if (lane === 1) {
    for (let i = 0; i < 6; i++) {
      d.r(115 + i * 11, 64, 8, 72, '#28526a')
      d.r(116 + i * 11, 66, 2, 69, '#3d7381')
    }
    d.r(110, 58, 75, 8, '#625577')
    for (let j = 0; j < 18; j++)
      d.r(113 + j * 4, 68 + wrap(13 * j + Math.floor(t * 0.6), 60), 1, 4, '#77a1b6')
  } else if (lane === 2) {
    for (let j = 0; j < 2; j++) {
      const X = 118 + j * 42,
        Y = 52 + j * 21
      for (let n = 0; n < 12; n++) {
        const a = (n * Math.PI) / 6 + t * 0.025
        d.line(
          X + 14 * Math.cos(a),
          Y + 14 * Math.sin(a),
          X + 17 * Math.cos(a),
          Y + 17 * Math.sin(a),
          '#605071',
          4,
        )
      }
      wheel(d, X, Y, 16, t * 0.23)
    }
  } else {
    for (let j = 0; j < 3; j++) crate(d, 127 + j * 17, 132 - (j % 2) * 31, '#6e3644')
  }
  d.r(0, 33, 102, 97, NIGHT)
  d.r(1, 34, 99, 94, '#5a445a')
  d.r(2, 35, 97, 92, '#20203d')
  d.r(9, 53, 72, 70, '#101530')
  d.r(82, 53, 10, 70, '#624a5a')
  text(d, socket(w, lane), 51, 40, bright, 1, 'center')
  for (let j = 0; j < 3; j++) {
    const Y = top[j]
    d.r(3, Y - 2, 78, 2, j === target ? bright : '#373653')
    if (j === target) {
      d.r(0, Y + 2, 83, 3, '#9a5a49')
      for (let i = 0; i < 10; i++) d.r(i * 8, Y + 1, 4, 5, '#864654')
      d.r(0, Y - 3, 84, 1, IVORY)
      d.oval(83, Y, 8, 8, NIGHT)
      d.oval(83, Y, 6, 6, bright)
      emblem(d, prev, 83, Y, 4, NIGHT)
      d.halo(83, Y, 19, bright, 0.42)
    } else d.r(81, Y - 4, 6, 6, '#432f49')
  }
  const ex = 303,
    Y = path.y
  const rolling = journey(g).lane === lane
  const hue = rolling ? '#e19b58' : '#63516a'
  d.line(89, y + 1, path.x, Y + 1, NIGHT, 6)
  for (let i = 95; i < path.x; i += 9) {
    const j = path.at(i)
    d.r(i, j + 2, 3, 7, NIGHT)
    d.r(i, j + 3, 2, 5, hue)
  }
  d.line(89, y + 2, path.x, Y + 2, hue, 3)
  d.line(89, y + 1, path.x, Y + 1, rolling ? GOLD : '#bba2af')
  d.r(x - 16, Y - 13, 35, 44, NIGHT)
  d.r(x - 14, Y - 11, 31, 40, '#795561')
  d.r(x + 17, Y - 9, ex - x - 12, 13, NIGHT)
  d.r(ex - 1, 54, 10, 74, NIGHT)
  d.r(ex + 2, 56, 5, 72, '#735066')
  for (let j = 0; j < 3; j++) d.r(ex - 3, top[j] - 1, 15, 3, j === slot ? col : PALE)
  d.line(x + 7, Y, ex, end, NIGHT, 7)
  d.line(x + 7, Y + 2, ex, end + 2, active ? col : '#726077', 3)
  d.line(x + 8, Y + 1, ex, end + 1, active ? IVORY : '#d8a08c')
  wheel(d, x + 12, Y + 3, 8, t * 0.07)
  const glow = track.glow && track.fault === lane ? ROSE : active ? col : GOLD
  d.oval(ex, end + 2, 6, 6, NIGHT)
  emblem(d, lane, ex, end + 2, 4, glow)
  d.r(x - 19, Y + 24, 41, 7, NIGHT)
  d.r(x - 18, Y + 25, 39, 3, glow)
  // Leave space on the right for the compass in a quarter view. The
  // compass drops a few pixels while a hint or pinned clue is visible.
  label(
    d,
    'ABCD'[lane] + ' → ' + heightNames[slot],
    w.variant ? (path.rise <= -25 ? x - 46 : 223) : x + 26,
    w.variant ? 44 : 50,
    glow,
  )
  if (!active) lamp(d, x, Y - 22)
  else d.halo(x, Y + 13, 33, col, 0.39)
  if (track.time >= testTicks * 4) {
    d.halo(144, 41, 34, GOLD, 0.6)
    gleam(d, 144, 41, 4)
    label(d, '♪ D', 144, 60, GOLD)
  }
}
export function lantern(d: Ink, g: Run, lane: number, t: number) {
  const pos = journey(g)
  if (pos.lane !== lane) return
  const { x } = pos,
    path = rails(g, lane),
    back = g.w.track.time < 0
  const y = path.at(x)
  if (!g.opt.reduceMotion) {
    for (let i = 1; i < 7; i++) {
      const u = x + (back ? 1 : -1) * (5 * i + 5)
      gleam(d, u, path.at(u) - 15 + 3 * Math.sin(t * 0.16 + i), i < 3 ? 2 : 1, back ? ROSE : GOLD)
    }
  }
  d.halo(x, y - 15, 25, back ? ROSE : GOLD, 0.43)
  trolley(d, x, y, t)
  text(
    d,
    back ? '←' : '♪ ' + 'DAFE'[lane],
    clamp(x, 15, 300),
    y - 37,
    back ? ROSE : IVORY,
    1,
    'center',
    NIGHT,
  )
}
function trolley(d: Ink, x: number, y: number, t: number) {
  d.save(x, y)
  wheel(d, -6, -3, 4, t)
  wheel(d, 6, -3, 4, t)
  d.r(-12, -10, 25, 5, NIGHT)
  d.r(-12, -10, 25, 2, ROSE)
  lamp(d, 0, -16)
  d.end()
}
export function diagram(d: Ink, g: Run, lane: number, x: number, y: number) {
  const { w } = g
  const xy = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]
  plate(d, x - 5, y - 4, 52, 35, NIGHT, '#7c6083')
  d.r(x + 7, y + 5, 26, 18, '#615275')
  d.r(x + 9, y + 7, 22, 14, NIGHT)
  for (let j = 0; j < 4; j++) {
    const X = x + xy[j][0] * 27,
      Y = y + xy[j][1] * 16,
      c = colors[j]
    d.r(X, Y, 14, 11, j === lane ? c : '#252847')
    text(d, 'ABCD'[j], X + 7, Y + 2, j === lane ? NIGHT : c, 1, 'center')
    if (station(w, j) || w.solved) d.r(X + 11, Y, 3, 3, MINT)
    if (j === journey(g).lane) d.r(X, Y + 10, 14, 2, w.track.time < 0 ? ROSE : GOLD)
  }
  text(d, '→', x + 20, y + 2, IVORY, 1, 'center')
  text(d, '←', x + 20, y + 18, IVORY, 1, 'center')
}
export function crate(d: Ink, x: number, y: number, col = '#a65349') {
  d.r(x - 16, y - 30, 32, 30, NIGHT)
  d.r(x - 15, y - 29, 30, 28, col)
  for (let j = 0; j < 4; j++) {
    d.r(x - 12 + j * 7, y - 29, 1, 26, '#532944')
    d.r(x - 14, y - 29 + j * 8, 3, 2, '#c57956')
  }
  d.path('#693347', [x - 13, y - 2, x + 10, y - 27], 4)
  d.path('#de855b', [x - 13, y - 3, x + 10, y - 28], 2)
  d.r(x - 15, y - 29, 30, 2, '#f6ad65')
  d.r(x - 15, y - 3, 30, 2, '#ba6347')
  d.r(x - 8, y - 22, 16, 11, IVORY)
  d.r(x - 6, y - 19, 10, 1, '#6b3443')
  d.r(x - 6, y - 17, 7, 1, '#6b3443')
  d.r(x + 3, y - 16, 3, 3, ROSE)
}
// Shaded card catalogues continue beneath the shelves. Cache a single
// cabinet rather than repainting each drawer for every camera.
let cabinet: Ink | undefined
function catalogue() {
  if (cabinet) return cabinet
  const d = new Ink(84, 88)
  d.gradient(0, 0, 84, 88, ['#2b172c', '#472538', '#27152d'], 3)
  for (const x of [5, 43]) {
    for (let y = 7; y < 78; y += 18) {
      d.r(x, y, 34, 17, '#23142b')
      d.r(x + 1, y + 1, 32, 14, '#5b2d3a')
      d.r(x + 2, y + 1, 30, 1, '#78413f')
      d.r(x + 3, y + 3, 28, 10, '#482238')
      d.r(x + 11, y + 5, 12, 5, '#9b5544')
      d.r(x + 13, y + 6, 8, 2, '#c17750')
      d.r(x + 14, y + 11, 6, 1, '#7f443f')
    }
  }
  d.r(0, 0, 84, 4, '#622f3f')
  d.r(0, 4, 84, 2, '#27142a')
  d.r(1, 4, 2, 76, '#6f3740')
  d.alpha(0.35)
  d.gradient(0, 0, 84, 88, ['#25142c', '#341a31'], 4)
  d.alpha(1)
  cabinet = d
  return d
}
export function office(d: Ink, x: number, width: number) {
  d.r(x, -90, width + 2, 262, '#392034')
  for (let j = Math.floor((x - 80) / 84); j < Math.ceil((x + width + 13) / 84); j++) {
    const X = j * 84,
      s = seeded(j * 697)
    d.r(X, -94, 80, 229, '#5c2c3b')
    d.r(X + 1, -94, 2, 229, '#924442')
    if (j % 3 === 0) {
      d.oval(X + 42, 36, 33, 41, '#ac5551')
      d.r(X + 9, 32, 67, 58, '#b56246')
      d.oval(X + 42, 34, 28, 35, '#392041')
      d.r(X + 14, 32, 57, 56, '#462045')
      d.gradient(X + 15, 23, 54, 57, ['#264066', '#7062a0', '#e16777'], 3)
      for (let i = 0; i < 3; i++) d.r(X + 15 + i * 18, 23, 2, 58, '#402439')
      d.r(X + 14, 46, 56, 3, '#2e2136')
      d.r(X + 7, 83, 72, 4, '#d98151')
      d.halo(X + 44, 64, 45, '#faa34b', 0.31)
    } else {
      for (let i = 0; i < 7; i++) {
        const y = i * 26 - 63
        d.r(X + 5, y, 72, 24, '#341c32')
        for (let k = 0; k < 13; k++) {
          const h = 9 + round(s(11))
          d.r(
            X + 7 + k * 5,
            y + 22 - h,
            4,
            h,
            ['#934047', '#683647', '#b4694e', '#3f5266', '#745064'][Math.floor(s(5))],
          )
          d.r(X + 7 + k * 5, y + 24 - h, 4, 1, '#d28d5d')
        }
        d.r(X + 2, y + 23, 78, 2, '#995447')
      }
    }
    if (j % 2) {
      d.r(X + 42, -63, 2, 84, NIGHT)
      lamp(d, X + 42, 24)
    }
    d.blit(catalogue(), X, 131)
  }
  d.r(x, 113, width, 18, '#482236')
  d.r(x, 114, width, 3, '#a6573e')
}
export function invoiceScene(d: Ink, g: Run, lane: number, t: number) {
  const { w } = g,
    q = w.glass,
    X = 111,
    Y = 79,
    upper = lane === 0
  if (!upper) {
    rail(d, 0, 130, 440)
    for (let i = 0; i < 8; i++) wheel(d, 18 + i * 58, 126, 7, t)
    const offset = q.bad ? 104 - q.bad : 0
    crate(d, 271 + Math.sin(offset * 0.061) * 70, 124 - Math.sin(offset * 0.03) * 63)
    crate(d, 343, 124)
  }
  d.r(172, 97, 67, 38, '#5d3040')
  d.r(174, 99, 63, 2, '#c57855')
  d.r(179, 103, 52, 28, '#3d2035')
  for (let j = 0; j < 4; j++) d.r(185 + j * 12, 111, 8, 16, '#80434b')
  d.r(202, 74, 9, 26, NIGHT)
  d.r(205, 78, 4, 22, GOLD)
  d.oval(206, 78, 9, 9, NIGHT)
  d.oval(206, 78, 7, 7, '#a95045')
  d.oval(206, 78, 4, 4, GOLD)
  plate(d, X - 53, Y - 54, 108, 107, '#5c3547', '#f09e56')
  d.r(X - 46, Y - 47, 94, 94, '#ffe9ac')
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) d.r(X + i * 18 - 8, Y + j * 18 - 8, 17, 17, '#ecc384')
  }
  const dot = (n: number, c: string, s = 4) => {
    d.oval(X + ((n % 5) - 2) * 18, Y + (Math.floor(n / 5) - 2) * 18, s, s, c)
  }
  if (upper) {
    dot(q.ink, '#292038')
    if (!q.away) {
      dot(imageDot(w), '#292038')
      d.poly('#5bfaff43', [X - 37, Y - 39, X + 45, Y - 39, X + 37, Y + 40, X - 45, Y + 40])
      d.path('#b3ffff', [X - 37, Y - 39, X + 45, Y - 39, X + 37, Y + 40, X - 45, Y + 40, X - 37, Y - 39], 2)
      d.line(X - 34, Y - 30, X - 27, Y - 36, IVORY, 2)
      const ang = q.angle * Math.PI * 0.5
      d.line(
        X + Math.cos(ang) * 40,
        Y + Math.sin(ang) * 40,
        X + Math.cos(ang) * 51,
        Y + Math.sin(ang) * 51,
        '#342041',
        3,
      )
    }
    if (w.step) {
      const x = X + ((q.star % 5) - 2) * 18,
        y = Y + (Math.floor(q.star / 5) - 2) * 18
      d.ring(x, y, 7, 7, '#ad4433', 2)
      gleam(d, x, y, 4, ROSE)
    }
  } else {
    const list = candidates(w)
    for (const [j, pos] of list.entries()) {
      dot(pos, '#58213c', 6)
      dot(pos, q.marked === pos ? (w.step ? MINT : ROSE) : '#ffe39a')
      if (q.stamp === j)
        d.ring(X + ((pos % 5) - 2) * 18, Y + (Math.floor(pos / 5) - 2) * 18, 8, 8, '#245580', 2)
    }
  }
}
