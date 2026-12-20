import { Ink, GOLD, IVORY, MINT, NIGHT, PALE, ROSE, SURF, colors, emblem, gleam, round } from './ink.ts'
import { label, plate, text } from './type.ts'
import { lamp, wheel } from './scenery.ts'
import { boat, envelope } from './purl.ts'
import { water } from './river.ts'
import { wrap } from '../util.ts'
import type { Run } from '../play/run.ts'
import { bankWidth, ferry, pumpPlaces, pumpX, raftY, spacing, spillways } from '../play/spillway.ts'

const nickel = '#636285',
  brass = '#b55c3d',
  copper = '#7b3d43'
export function disk(d: Ink, x: number, y: number, r: number, edge: string, face: string) {
  d.oval(x, y + 2, r + 2, r + 2, NIGHT)
  d.oval(x, y, r + 1, r + 1, NIGHT)
  d.oval(x, y, r, r, edge)
  d.oval(x, y, r - 2, r - 2, face)
  d.r(x - 3, y - r, 7, 1, IVORY)
  d.r(x - r + 1, y - 4, 1, 4, IVORY)
}
function cap(d: Ink, x: number, y: number, open: boolean, t: number) {
  d.save(x, y)
  const c = open ? MINT : GOLD
  d.r(-22, -4, 45, 5, NIGHT)
  d.r(-20, -4, 41, 3, open ? '#227f7c' : brass)
  d.r(-18, -5, 37, 2, c)
  d.r(-12, -5, 11, 1, IVORY)
  for (const x of [-18, 18]) d.r(x, -3, 2, 2, IVORY)
  if (!open) {
    const v = -20 + round(Math.sin(t * 0.088) * 2)
    for (let j = 0; j < 2; j++) {
      const h = v - j * 9
      d.path(NIGHT, [-9, h - 4, -1, h + 2, 7, h - 4], 4)
      d.path(j ? GOLD : IVORY, [-8, h - 4, -1, h + 2, 7, h - 4], 2)
    }
  }
  d.end()
}
function shutter(d: Ink, x: number, y: number, open: boolean) {
  d.save(x, y)
  if (!open) {
    d.r(-5, -281, 11, 281, NIGHT)
    d.r(-3, -281, 7, 281, '#712e49')
    d.r(-3, -281, 2, 281, '#b24c42')
    for (let row = -275; row < 0; row += 15) d.line(-3, row, 2, row + 5, ROSE, 2)
    d.r(-7, -16, 15, 16, NIGHT)
    d.r(-5, -14, 11, 14, brass)
    d.r(-5, -12, 11, 3, GOLD)
    disk(d, 0, -54, 11, ROSE, '#702843')
    text(d, '×', 0, -61, IVORY, 2, 'center')
  } else {
    d.r(-6, -8, 13, 8, NIGHT)
    d.r(-5, -6, 11, 4, MINT)
    gleam(d, 0, -11, 2)
  }
  d.end()
}
function jet(d: Ink, x: number, y: number, t: number) {
  d.save(x, y)
  d.halo(0, -7, 36, SURF, 0.38)
  for (let k = 0; k < 12; k++) {
    const u = k * 3 - 17
    const v = wrap(t * 0.94 + k * 29, 58)
    const w = 1 + (k % 3)
    d.r(u, -v, w, 8, SURF + '91')
    d.r(u, -v, w, 2, IVORY)
    d.r(u, -24 + 12 * Math.abs(u / 17), w, 17, SURF + '87')
  }
  for (let j = 0; j < 2; j++) {
    const v = -19 - j * 15 - round(3 * Math.sin(t * 0.12))
    d.path(NIGHT, [-11, v + 6, -2, v - 2, 7, v + 6], 5)
    d.path(j ? SURF : IVORY, [-10, v + 7, -1, v - 1, 8, v + 7], 3)
  }
  d.r(-23, -6, 47, 7, NIGHT)
  d.r(-21, -5, 43, 4, '#4076a1')
  d.r(-20, -5, 41, 2, SURF)
  for (let i = -17; i <= 17; i += 6) d.r(i, -4, 2, 3, IVORY)
  d.end()
}
function prize(d: Ink, g: Run, x: number, y: number, t: number) {
  d.save(x, y)
  const id = g.w.id
  if (id === 'karst.glass') {
    d.r(-20, -48, 5, 51, NIGHT)
    d.r(-19, -48, 2, 48, brass)
    d.r(-23, -51, 34, 7, NIGHT)
    d.r(-21, -50, 30, 3, GOLD)
    d.r(-2, -45, 4, 18, NIGHT)
    const shift = round(Math.sin(t * 0.054) * 3)
    d.save(shift, -21)
    d.oval(0, 3, 4, 5, NIGHT)
    d.oval(0, 3, 3, 4, GOLD)
    d.oval(0, -6, 10, 12, NIGHT)
    d.oval(0, -5, 9, 11, brass)
    d.oval(-1, -7, 7, 9, GOLD)
    d.r(-6, -12, 3, 9, IVORY)
    d.r(-13, -3, 27, 7, NIGHT)
    d.r(-12, -2, 25, 4, GOLD)
    d.end()
  } else if (id === 'spring.moss') {
    d.r(-9, -31, 18, 32, NIGHT)
    d.r(-7, -31, 14, 31, brass)
    d.r(-4, -31, 3, 31, GOLD)
    wheel(d, 0, -32, 20, t * 0.16)
    disk(d, 0, -32, 6, GOLD, copper)
  } else {
    d.r(-14, -22, 29, 23, NIGHT)
    d.r(-12, -20, 25, 20, copper)
    d.r(-12, -20, 25, 3, brass)
    lamp(d, 0, -10)
    const top = -29 + round(2 * Math.sin(t * 0.09))
    if (id === 'karst.steps') boat(d, 0, top)
    else envelope(d, 0, top)
  }
  d.halo(0, -29, 28, GOLD, 0.33)
  gleam(d, 13, -47, 3 + Math.sin(t * 0.1), IVORY)
  d.end()
}
export function drawTrail(d: Ink, g: Run, x: number, width: number, t: number) {
  const { caps, jets, end, floor } = spillways[g.w.id]
  water(d, x - 3, 163, width + 6, t)
  const visible = (u: number) => u > x - 44 && u < x + width + 44
  for (const [i, [u, y, gate]] of caps.entries()) {
    const open = g.w.on[i]
    if (visible(u)) cap(d, u, y, open, t)
    if (visible(gate)) {
      const ground = floor.find((p) => gate >= p.x && gate <= p.end)
      shutter(d, gate, ground?.y ?? 136, open)
    }
  }
  for (const [u, y] of jets) if (visible(u)) jet(d, u, y, t)
  if (!g.w.solved && visible(end[0])) prize(d, g, end[0], end[1], t)
}

function pump(d: Ink, x: number, k: number, held: boolean) {
  d.save(x, 136)
  d.r(-4, -58, 8, 59, NIGHT)
  d.r(-2, -58, 4, 58, brass)
  d.r(-2, -58, 1, 58, GOLD)
  d.r(-13, -7, 27, 7, NIGHT)
  d.r(-12, -5, 25, 4, held ? MINT : brass)
  d.r(-12, -6, 25, 2, held ? IVORY : GOLD)
  disk(d, 0, -62, 14, held ? MINT : GOLD, held ? '#184b56' : '#312039')
  emblem(d, k, 0, -62, 7, colors[k])
  if (held) {
    gleam(d, 11, -72, 3, MINT)
    d.halo(0, -62, 22, MINT, 0.4)
  }
  d.end()
}
export function floodScene(d: Ink, g: Run, lane: number, t: number) {
  const { w, def } = g
  const q = ferry(g)
  for (let i = 0; i < (def.length - bankWidth) / spacing; i++) {
    const x = spacing * i,
      u = x + 207
    const arrived = i < q.count(lane),
      waiting = !w.solved && lane === q.to && q.span === i
    const ready = waiting && q.actor
    water(d, x + bankWidth - 3, 156, 113, t)
    // Iron piles tie both ends of each lift to the same watercourse.
    for (const k of [-1, 1]) {
      const p = u + 47 * k
      d.r(p - 2, 114, 5, 58, NIGHT)
      d.r(p - 1, 115, 2, 40, nickel)
      d.r(p - 4, 112, 9, 6, NIGHT)
      d.r(p - 3, 113, 7, 2, arrived || ready ? MINT : brass)
    }
    d.r(u + 54, 132, 24, 4, NIGHT)
    d.r(u + 55, 133, 22, 2, arrived ? MINT : IVORY)
    if (ready || arrived) {
      const y = raftY(def.stage, i, lane)
      d.r(u - 12, y, 24, 168 - y, '#154664')
      d.r(u - 9, y, 18, 160 - y, '#2d929c')
      d.r(u - 4, y, 6, 160 - y, SURF)
      for (let j = 0; j < 9; j++) {
        const v = wrap(j * 11 - t * 0.88, 155 - y)
        d.r(u - 18 + ((j * 17) % 34), y + v, 3, 5, j % 2 ? MINT : IVORY)
      }
    } else {
      d.r(u - 21, 148, 43, 8, NIGHT)
      d.r(u - 20, 149, 41, 2, '#7b8ca5')
      for (let j = 0; j < 5; j++) d.r(u - 18 + j * 8, 152, 5, 3, nickel)
    }
    if (waiting) {
      const c = ready ? MINT : GOLD
      d.r(x + 113, 61, 6, 75, NIGHT)
      d.r(x + 114, 61, 2, 75, brass)
      plate(d, x + 83, 38, 67, 43, NIGHT, c)
      text(d, 'ABCD'[q.from] + ' → ' + 'ABCD'[q.to], x + 116, 43, IVORY, 1.5, 'center')
      emblem(d, q.sign, x + 116, 67, 8, colors[q.sign])
      if (ready) {
        d.halo(u, 98, 30, MINT, 0.37)
        gleam(d, x + 145, 42, 3, MINT)
      } else {
        d.r(x + 145, 91, 6, 45, NIGHT)
        d.r(x + 146, 93, 4, 43, copper)
        for (let j = 0; j < 4; j++) d.line(x + 146, 94 + 10 * j, x + 148, 97 + 10 * j, ROSE, 2)
      }
    }
  }
  if (w.solved) return
  if (lane === q.from) {
    pumpPlaces(def.stage).forEach((_, i) =>
      pump(d, pumpX(q.pump, def.stage, i), i, !!q.actor && q.sign === i),
    )
    label(d, 'Pump  ' + 'ABCD'[q.from] + ' → ' + 'ABCD'[q.to], q.pump + 77, 40, q.actor ? MINT : GOLD)
  } else if (lane !== q.to) {
    const ready = q.count(lane) * spacing
    label(d, 'Wait for ' + 'ABCD'[q.to], ready + 77, 61, PALE)
  }
}
