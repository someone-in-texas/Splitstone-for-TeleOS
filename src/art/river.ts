import { piston, lockPin, ratcheted, bridgeY } from '../play/river.ts'
import { Ink, gleam, NIGHT, IVORY, GOLD, MINT, round } from './ink.ts'
import { lamp, trestle, train, wheel, pine } from './scenery.ts'
import { pip } from './rock.ts'

import { clamp, wrap } from '../util.ts'
import type { Run } from '../play/run.ts'
export function millWheel(d: Ink, x: number, y: number, a: number) {
  const dark = '#382138',
    rim = '#914548'
  d.ring(x, y, 55, 55, dark, 6)
  d.ring(x + 2, y, 56, 56, rim, 2)
  d.ring(x + 2, y, 45, 45, dark, 4)
  d.ring(x + 2, y, 45, 45, '#ae5c48', 1)
  for (let j = 0; j < 12; j++) {
    if (j === 9 || j === 10) continue
    const s = a + (j * Math.PI) / 6,
      h = Math.cos(s),
      v = Math.sin(s)
    d.line(x, y, x + h * 57, y + v * 57, dark, 5)
    d.line(x, y, x + h * 56, y + v * 56, rim, 2)
    d.line(x + h * 60 - v * 7, y + v * 60 + h * 7, x + h * 60 + v * 7, y + v * 60 - h * 7, dark, 6)
    d.line(x + h * 60 - v * 7, y + v * 60 + h * 7, x + h * 60 + v * 7, y + v * 60 - h * 7, '#d88154', 2)
    d.r(x + h * 51 + 1, y + v * 51 + 1, 2, 2, GOLD)
  }
  d.oval(x, y, 14, 14, dark)
  d.oval(x + 1, y - 1, 10, 10, '#d58354')
  d.oval(x, y, 7, 7, rim)
  d.r(x - 2, y - 3, 6, 6, NIGHT)
  d.r(x - 2, y - 3, 6, 2, GOLD)
}
export function flag(d: Ink, x: number, y: number, t: number, c = MINT) {
  d.r(x - 2, y - 53, 4, 54, NIGHT)
  d.r(x - 1, y - 53, 2, 53, '#c37951')
  d.oval(x, y - 53, 3, 3, GOLD)
  const h = round(Math.sin(t / 17) * 2)
  d.poly(NIGHT, [x + 1, y - 51, x + 30, y - 51 + h, x + 24, y - 43, x + 30, y - 34 + h, x + 1, y - 34])
  d.poly(c, [x + 1, y - 49, x + 27, y - 49 + h, x + 21, y - 43, x + 27, y - 36 + h, x + 1, y - 36])
  d.path(NIGHT, [x + 8, y - 43, x + 16, y - 43, x + 13, y - 46, x + 16, y - 43, x + 13, y - 40], 2)
  d.halo(x, y - 51, 18, c, 0.35)
}
export function cart(d: Ink, x: number, y: number, t: number, col = '#a35646', w = 38, gilded = false) {
  d.save(x, y)
  for (const i of [-1, 1]) wheel(d, i * (w / 2 - 7), -6, 6, t)
  d.poly(NIGHT, [-w / 2 - 3, -27, w / 2 + 3, -27, w / 2 - 2, -8, -w / 2 + 2, -8])
  d.poly(gilded ? '#1e3850' : col, [-w / 2, -25, w / 2, -25, w / 2 - 3, -11, -w / 2 + 3, -11])
  d.r(-w / 2 - 2, -27, w + 4, 3, NIGHT)
  d.r(-w / 2 - 2, -27, w + 4, 1, '#ffd389')
  d.r(-w / 2, -15, w, 2, NIGHT)
  d.r(-w / 2, -14, w, 1, '#e59652')
  for (let i = 0; i < 3; i++) {
    const X = (i - 1) * (w / 2 - 6)
    d.r(X, -24, 3, 15, '#392841')
    d.r(X + 1, -23, 1, 12, '#78505a')
    d.r(X, -19, 2, 2, GOLD)
  }
  if (gilded) {
    // The ticket office fits a brass rail and a wing at each end.
    const left = -Math.floor(w / 2)
    for (const row of [-26, -13]) {
      d.r(left + 2, row, w - 4, 3, '#aa5c30')
      d.r(left + 1, row, w - 2, 2, GOLD)
      d.r(left + 8, row, w - 16, 1, IVORY)
    }
    d.r(-2, -23, 5, 10, '#27465b')
    for (const dir of [-1, 1]) {
      d.save(dir * Math.floor(w / 2), 0, -dir, 1)
      d.ring(7, -6, 5, 5, GOLD)
      d.oval(7, -6, 2, 2, IVORY)
      d.poly('#d77234', [0, -13, -9, -28, 7, -21, 12, -12])
      for (let i = 0; i < 3; i++) {
        d.line(3 + i, -15 - i * 3, -3 - i * 3, -17 - i * 5, GOLD, 3)
        d.line(3 + i, -16 - i * 3, -3 - i * 3, -18 - i * 5, IVORY)
      }
      d.oval(5, -18, 4, 4, GOLD)
      d.oval(5, -18, 2, 2, '#c04a4a')
      d.dot(4, -19, IVORY)
      d.end()
    }
  }
  d.end()
}
export function rail(d: Ink, x: number, y: number, w: number) {
  d.r(x, y, w, 7, NIGHT)
  d.r(x, y, w, 2, '#a89db8')
  for (let i = 0; i < w; i += 9) d.r(x + i, y + 3, 5, 5, '#824545')
}
export function claw(d: Ink, x: number, y: number, tight: boolean) {
  d.r(x - 3, -125, 6, 125 + y - 23, NIGHT)
  d.r(x, -125, 2, 125 + y - 23, '#e5a464')
  d.oval(x, y - 24, 7, 6, NIGHT)
  d.oval(x, y - 24, 5, 4, '#bc6148')
  d.r(x - 2, y - 25, 4, 3, GOLD)
  for (const f of [-1, 1]) {
    const u = tight ? 14 : 24
    d.path(
      NIGHT,
      [x - 2, y - 24, x + u * f - 2, y - 13, x + f * (u - 2) - 2, y + 3, x + f * (u - 8) - 2, y + 8],
      6,
    )
    d.path(
      GOLD,
      [x - 1, y - 24, x + u * f - 1, y - 13, x + f * (u - 2) - 1, y + 3, x + f * (u - 8) - 1, y + 8],
      3,
    )
    d.line(x + f * (u - 4), y - 11, x + f * (u - 5), y + 3, '#ed4767', 2)
  }
}
export function water(d: Ink, x: number, y: number, w: number, t: number) {
  d.r(x, y, w, 105, '#24618e')
  d.r(x, y, w, 12, '#3989aa')
  d.r(x, y, w, 4, '#61c3cc')
  d.r(x, y, w, 1, '#abf4e8')
  for (let i = 0; i < 44; i++) {
    const X = x + wrap(Math.floor(t * 0.19) + i * 59, w - 12),
      Y = y + 3 + ((i * 7) % 31)
    d.r(X, Y, (i % 11) + 3, 1, i % 3 ? '#52a8c3' : '#1f5485')
    if (i % 4 === 0) d.r(X, y - 1 + Math.sin(i * 0.64 + t * 0.08), 10, 2, '#86f4ed')
  }
}
export function riverScene(d: Ink, g: Run, lane: number, t: number) {
  const { def, w } = g
  if (def.kind === 'water') {
    const m = w.mill
    if (lane) {
      for (let i = 0; i < 6; i++) {
        d.r(139 + i * 43, -28, 6, 200, '#281b3f')
        d.r(144 + i * 43, -28, 1, 200, '#70385c')
      }
      d.r(107, 22, 273, 7, NIGHT)
      d.r(111, 22, 273, 1, '#bd6d54')
      lamp(d, 126, 37)
      lamp(d, 360, 37)
    } else {
      d.r(124, 71, 232, 11, '#583148')
      d.r(124, 75, 232, 3, '#87424c')
      pine(d, 378, 136, 119, '#2b2343', '#68365b')
    }
    millWheel(d, 258, 79, 0.14 + m.level * 0.018)
    if (!lane) {
      d.save(piston(g) - 218, 0)
      d.r(214, 90, 8, 40, '#48314a')
      d.r(217, 88, 3, 44, GOLD)
      d.r(200, 93, 36, 7, NIGHT)
      d.r(201, 94, 34, 3, '#de7249')
      d.r(206, 95, ratcheted(g) ? 23 : m.hits ? 14 : 5, 2, ratcheted(g) ? MINT : IVORY)
      for (let i = 0; i < 4; i++) d.line(215, 102 + i * 6, 221, 106 + i * 6, GOLD, 2)
      d.end()
      if (w.solved) {
        for (let i = 0; i < 2; i++) d.r(307 + i * 17, 94, 3, 46, '#a46243')
        for (let i = 0; i < 6; i++) d.r(306, 96 + i * 8, 22, 2, GOLD)
      }
    } else {
      const level = bridgeY(m.level) + 6,
        wet = bridgeY(m.wet) + 6
      for (let i = 0; i < 6; i++) {
        const x = 139 + i * 43
        d.r(x, wet, 6, level - wet, '#397097')
        d.r(x, wet, 6, 2, '#7be7ee')
      }
      for (let i = 0; i < 8; i++)
        d.r(342, 168 - 4 * i, 6 + (i % 2) * 4, 2, m.level > i * 8 ? MINT : '#8db5ce')
      water(d, 117, level, 270, t)
      for (let i = 0; i < 6; i++) {
        const x = 145 + i * 35
        const y = level + 2 + Math.round(Math.sin(t * 0.08 + i) * 1.4)
        d.r(x, y, 27, 6, NIGHT)
        d.r(x + 1, y + 1, 25, 3, '#5083a0')
        d.r(x + 3, y + 4, 6, 3, '#b38264')
        d.r(x + 18, y + 4, 6, 3, '#b38264')
        d.r(x - 2, y - 1, 9, 1, '#aef2f6')
      }
      d.save(lockPin(g) - 401, 0)
      d.r(396, 85, 10, 52, NIGHT)
      d.r(398, 86, 4, 50, '#b5754a')
      d.r(397, 91, 9, 3, GOLD)
      const off = w.solved ? -12 : 0
      d.oval(401, 100 + off, 7, 7, NIGHT)
      d.oval(401, 100 + off, 5, 5, w.solved ? MINT : GOLD)
      d.oval(401, 100 + off, 2, 2, NIGHT)
      d.halo(401, 100 + off, 20, GOLD, 0.4)
      d.end()
    }
  } else if (def.kind === 'catch') {
    const q = w.river
    if (w.step === 3) {
      const h = clamp(q.claw < 86 ? q.claw / 85 : 1 - (q.claw - 86) / 77, 0, 1)
      train(d, q.pip + 116 + Math.max(0, q.claw - 100) * 4, -9, t, true)
      claw(d, q.pip, round(-26 + 151 * h), q.claw >= 82)
      if (q.claw > 84) pip(d, q.pip, -18 + 151 * h, t, 'ouch')
      if (q.claw > 165) tag(d, q.pip, Math.min(116, (q.claw - 165) * 1.86), t)
    }
    if (w.step < 3 || (w.step === 3 && q.claw <= 84)) {
      pip(d, q.pip, 136 - Math.max(0, Math.abs(q.dx) * 3), t, w.step === 2 && q.call > 126 ? 'cheer' : 'idle')
      if (w.step < 2) {
        d.oval(q.pod, q.height, 7, 7, NIGHT)
        d.oval(q.pod, q.height, 6, 6, '#e98e41')
        d.oval(q.pod - 1, q.height - 2, 4, 3, GOLD)
        d.r(q.pod - 2, q.height - 3, 3, 2, IVORY)
        d.line(q.pod, q.height - 5, q.pod + 3, q.height - 9, '#5d652e')
        d.oval(q.pod + 4, q.height - 8, 3, 1, '#abe05f')
        d.halo(q.pod, q.height, 15, GOLD, 0.35)
      }
    }
    if (w.step === 4) tag(d, q.pip, 116, t)
    for (let i = 0; i < 4; i++) {
      const x = 432 + i * 37,
        y = 124 + 5 * i
      d.path('#ffe69b', [x - 6, y - 6, x, y, x - 6, y + 6], 2)
    }
  } else if (def.kind === 'ride') {
    trestle(d, 414, 168, 342, 90)
    rail(d, 736, 133, 200)
    cart(d, 861, 134, t, '#a93f43', 73)
  }
}
function tag(d: Ink, x: number, y: number, t: number) {
  d.save(x + Math.sin(t * 0.08) * 3, y)
  d.halo(0, 0, 25, GOLD, 0.56)
  d.r(-7, -10, 15, 21, NIGHT)
  d.r(-6, -9, 13, 19, IVORY)
  d.r(-2, -7, 4, 3, '#68344a')
  d.r(-4, -1, 9, 1, '#68344a')
  d.r(-4, 2, 7, 1, '#68344a')
  d.r(2, 4, 3, 3, '#e95048')
  gleam(d, 5, -9, (t % 60) / 17)
  d.end()
}
