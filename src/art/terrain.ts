import { Ink, IVORY, GOLD, MINT, ROSE, NIGHT, colors, round, gem, gleam, emblem } from './ink.ts'
import { wheel, grass } from './scenery.ts'
import { geode } from './arcade.ts'
import { millWheel, water } from './river.ts'
import { text, label, plate } from './type.ts'
import {
  columns,
  roots,
  activeBed,
  keyBed,
  etched,
  sequence,
  stairHeight,
  fork,
  nests,
  deliveryTarget,
  glyphNames,
  printing,
  rollers,
} from '../play/terrain.ts'
import { fightType, ramp, wall, springX } from '../play/combat.ts'
import { clamp, seeded } from '../util.ts'
import type { Run } from '../play/run.ts'
import { station } from '../play/world.ts'
import { column, tones } from './backdrop.ts'
export function amber(d: Ink, x: number, y: number, t: number) {
  const h = Math.sin(t * 0.074)
  d.halo(x, y, 16, '#ed8442', 0.56)
  gem(d, x, y + 7 + round(h * 2), 5, 13, GOLD, 1)
  gleam(d, x + 1, y - 4, 1.65 + h, IVORY)
}
export function tuneBar(d: Ink, x: number, y: number, t: number) {
  d.halo(x, y, 30, GOLD, 0.7)
  d.oval(x, y, 13, 13, NIGHT)
  d.ring(x, y, 12, 12, GOLD, 2)
  text(d, '♪', x, y - 7, IVORY, 2, 'center')
  gleam(d, x + 10, y - 8, 3 + Math.sin(t * 0.09))
}
export function treasures(d: Ink, g: Run, lane: number, t: number) {
  const { def, w } = g,
    b = def.bar
  if (b && !w.bar && lane === (b[2] || 0)) tuneBar(d, b[0], b[1], t)
  def.amber?.forEach(([x, y, i], j) => {
    if ((i || 0) === lane && !w.coins.includes(j)) amber(d, x, y, t + 3 * j)
  })
}
function root(d: Ink, x: number, y: number, open: boolean) {
  d.save(x, y)
  const bark = '#633041'
  // Sapling on the far bank bends roots across the playable path.
  d.poly(
    '#381e3c',
    [-93, 1, -74, -57, -87, -114, -75, -126, -60, -83, -35, -133, -20, -123, -46, -57, -39, 1],
  )
  d.poly(bark, [-88, 1, -70, -56, -81, -109, -74, -115, -60, -69, -29, -125, -26, -123, -49, -52, -50, -2])
  d.path('#975044', [-52, -4, -57, -52, -42, -88], 3)
  d.path('#5c2842', [-109, -78, -85, -69, -54, -67], 6)
  const r = seeded(194)
  for (let j = 0; j < 47; j++) {
    const X = -112 + r(121),
      Y = -142 + (j % 5) * 9 + r(13),
      W = 9 + r(16)
    d.oval(X, Y, W, 11, '#502340')
    d.oval(X, Y - 4, W - 1, 10, ['#93404b', '#aa4842', '#cf5740'][j % 3])
    d.oval(X - 6, Y - 9, W * 0.52, 4, '#ef8141')
    for (let n = 0; n < 6; n++) d.r(X - W + r(W * 1.6), Y - 9 + r(12), r(4), 1, n % 2 ? '#f98f4b' : '#ffbd63')
  }
  for (let i = 0; i < 6; i++) grass(d, -50 - 8 * i, -1, 8 + (i % 2) * 5, '#395854', '#69945f')
  d.poly(NIGHT, [-48, -120, -32, -90, -28, -66, 15, -55, 29, -25, -29, -25, -39, -42, -62, -57])
  d.poly(bark, [-50, -108, -34, -90, -30, -65, 12, -53, 25, -28, -26, -28, -37, -46, -61, -59])
  d.poly('#9a4949', [-57, -82, -36, -55, -15, -55, 7, -37, -27, -37, -53, -60])
  d.path('#da7555', [-45, -103, -30, -65, 13, -55, 25, -28], 2)
  for (let j = 0; j < 7; j++) grass(d, (x % 3) + j * 6 - 23, -59 + j, 9 + (j % 3) * 2, '#537453', '#bdb552')
  d.r(-28, -33, 52, 7, NIGHT)
  for (let j = 0; j < 6; j++) d.line(-26 + 8 * j, -33, -22 + j * 8, -29, open ? MINT : GOLD, 2)
  for (let j = 0; j < 3; j++) d.path(IVORY, [-17 + j * 13, -20, -12 + j * 13, -15, -17 + j * 13, -10], 2)
  d.end()
}
function inkRoller(d: Ink, x: number, floor: number, open: boolean, t: number) {
  const y = floor - (open ? 101 : 52),
    brass = open ? MINT : GOLD
  d.r(x - 13, -160, 26, y + 160, NIGHT)
  d.r(x - 10, -160, 20, y + 160, '#815061')
  d.r(x - 9, -160, 4, y + 160, '#b66d58')
  for (let j = 0; j < 22; j++) d.r(x + 2, y - 27 - j * 12, 9, 4, NIGHT)
  d.r(x - 20, y - 31, 40, 34, NIGHT)
  d.r(x - 17, y - 29, 34, 7, '#bc6d48')
  d.r(x - 17, y - 29, 34, 2, brass)
  wheel(d, x, y, 26, t)
  d.ring(x, y, 23, 23, '#736386', 4)
  d.ring(x, y, 19, 19, brass, 2)
  d.oval(x, y, 15, 15, NIGHT)
  if (open) text(d, '✓', x, y - 7, MINT, 2, 'center')
  else {
    text(d, 'INK', x, y - 4, IVORY, 1, 'center')
    for (let i = -1; i <= 1; i++) {
      const u = x + 12 * i
      d.path(brass, [u - 3, floor - 19, u + 2, floor - 14, u - 3, floor - 9], 2)
    }
  }
}
function keyPipe(d: Ink, x: number, y: number, i: number, down: boolean, lit: boolean) {
  d.save(x, y)
  const color = lit ? MINT : colors[i]
  d.r(-19, -60, 38, 60, '#35213e')
  d.r(-17, -58, 34, 56, '#90505a')
  for (let j = 0; j < 5; j++) {
    d.r(-15 + j * 7, -54, 5, 45, '#c3735b')
    d.r(-14 + j * 7, -54, 1, 45, '#f89868')
  }
  d.r(-22, -64, 44, 7, NIGHT)
  d.r(-21, -63, 42, 2, '#ffb461')
  d.oval(0, -41, 15, 14, NIGHT)
  d.oval(0, -41, 13, 12, '#382450')
  emblem(d, i, 0, -41, 8, color)
  emblem(d, i, 0, -41, 4, NIGHT)
  d.r(-29, 0, 58, 7, NIGHT)
  d.r(-28, 0, 56, 3, color)
  if (lit) {
    d.halo(0, -36, 26, color, 0.42)
    gleam(d, 13, -50, 2)
  }
  if (down) text(d, '↓', 0, -82, GOLD, 1.5, 'center')
  d.end()
}
function organ(d: Ink, g: Run, lane: number, t: number) {
  const { w } = g,
    bed = keyBed(g, lane)
  if (bed) {
    for (const [i, x] of columns.entries()) keyPipe(d, x, 131, i, lane === activeBed(g) && !w.solved, w.on[i])
  } else {
    for (const [i, x] of columns.entries()) {
      const y = stairHeight(g, i)
      d.r(x - 7, -81, 14, 294, '#211637')
      d.r(x - 2, -81, 4, 294, '#874451')
      for (let j = 0; j < 14; j++) d.r(x - 4, j * 14, 8, 2, '#cf7756')
      d.oval(x, 122, 12, 12, NIGHT)
      emblem(d, i, x, 122, 7, colors[i])
      if (y < 160) column(d, x - 31, y + 5, 62, 144, tones.basalt)
    }
    wheel(d, 438, 52, 17, t * 0.095)
    d.r(435, 66, 7, 14, NIGHT)
  }
  if (etched(g, lane)) {
    const target = sequence(g)[w.step]
    if (target !== undefined) {
      const x = 105
      plate(d, x - 64, 33, 124, 46, '#282041', colors[target])
      text(d, 'PLAY ' + (lane ? 'ABOVE' : 'BELOW'), x - 52, 41, IVORY)
      text(d, glyphNames[target], x - 52, 57, colors[target], 1.5)
      emblem(d, target, x + 39, 56, 13, colors[target])
      emblem(d, target, x + 39, 56, 6, NIGHT)
      d.halo(x + 39, 56, 28, colors[target], 0.35)
    }
  }
}
function parcels(d: Ink, g: Run, lane: number, t: number) {
  const { def, w } = g,
    q = w.parcel,
    seed = def.stage === 1
  if (!lane) {
    if (seed) millWheel(d, 292, 81, t * 0.0015)
    d.r(207, 77, 28, 66, NIGHT)
    d.r(210, 77, 22, 66, '#87505b')
    for (let i = 0; i < 7; i++) d.r(211, 80 + 9 * i, 19, 3, '#ea9959')
    d.oval(221, 73, 26, 12, NIGHT)
    d.oval(221, 73, 23, 9, '#cf7957')
    d.oval(221, 72, 21, 7, '#422343')
    for (let i = 0; i < 3; i++) {
      const x = 164 + i * 57
      d.oval(x, 56, 16, 16, NIGHT)
      emblem(d, i, x, 56, 10, colors[i])
      if (w.slots[0] === i) {
        d.ring(x, 56, 16, 16, GOLD, 2)
        gleam(d, x + 9, 43, 3)
      }
    }
  } else {
    d.r(78, -44, 29, 106, NIGHT)
    d.r(82, -44, 21, 102, '#a55545')
    d.r(78, 51, 29, 5, GOLD)
    for (const [i, x] of nests.entries()) {
      const y = i === 1 ? 102 : 136,
        active = !w.solved && i === deliveryTarget(g)
      if (seed) {
        const h = active ? Math.sin(t * 0.11) * 3 : 0
        d.oval(x, y - 9, 13, 8, '#f9c849')
        d.oval(x + 6, y - 20 + h, 9, 9, '#ffdf68')
        d.r(x + 9, y - 23 + h, 2, 3, NIGHT)
        d.r(x + 12, y - 18 + h, 9, 3, '#ff8147')
        d.oval(x - 6, y - 9, 5, 3, '#ffefaf')
        d.oval(x, y - 4, 17, 5, '#8d5048')
        d.r(x - 15, y - 8, 30, 2, '#cf7554')
      } else {
        d.r(x - 24, y - 31, 48, 31, NIGHT)
        d.r(x - 22, y - 27, 44, 26, '#924653')
        d.r(x - 22, y - 15, 44, 3, '#e79751')
      }
      d.oval(x, y - 43, 13, 13, NIGHT)
      emblem(d, i, x, y - 43, 8, colors[i])
      if (active) {
        gleam(d, x + 11, y - 54, 3)
        d.ring(x, y - 43, 13, 13, GOLD, 2)
      }
    }
  }
  if (q.t > 0 && q.lane === lane && q.holder < 0) parcel(d, q.x, q.y, q.shape, t, seed)
}
function parcel(d: Ink, x: number, y: number, shape: number, t: number, seed: boolean) {
  geode(d, x, y, shape, t)
  if (seed) {
    d.line(x, y - 10, x + 4, y - 13, '#592c38', 2)
    d.oval(x + 5, y - 13, 5, 3, NIGHT)
    d.oval(x + 5, y - 13, 4, 2, '#70bc5b')
    d.line(x + 2, y - 12, x + 6, y - 14, '#e1eb80')
  }
}
// Keep the shape visible in a hand, clear of the next nest and the badge.
// Use the live holder position even after a switch or a mid-jump save.
export function parcelFront(d: Ink, g: Run, lane: number, t: number) {
  const q = g.w.parcel
  if (q.holder < 0 || q.lane !== lane) return
  const r = g.w.rocks[q.holder]
  const face = r.x < 32 ? 1 : r.x > g.def.length - 32 ? -1 : r.face
  parcel(d, r.x + 19 * face, r.y - 13, q.shape, t, g.def.stage === 1)
}
function cracked(d: Ink, x: number, h: number, hp: number) {
  for (let j = 0; j < 7; j++) {
    for (let k = 0; k < 2; k++) {
      const X = x + k * 23 - (j % 2) * 6,
        Y = h - j * 16 - 16
      d.r(X, Y, 23, 16, NIGHT)
      d.r(X + 1, Y, 21, 14, '#6c526f')
      d.r(X + 1, Y, 20, 2, '#ab7783')
      d.r(X + 2, Y + 3, 3, 8, '#855f76')
      d.r(X + 6, Y + 11, 16, 2, '#493758')
    }
  }
  d.path(
    '#261d35',
    [x + 18, h - 112, x + 9, h - 79, x + 25, h - 60, x + 6, h - 37, x + 19, h - 24, x + 8, h - 15],
    3,
  )
  if (hp === 1) d.path(GOLD, [x + 21, h - 60, x + 39, h - 70, x + 29, h - 39, x + 21, h - 33], 2)
}
export function insect(d: Ink, x: number, y: number, t: number, v: number, wind = false) {
  d.save(x, y, v < 0 ? 1 : -1)
  for (let i = 0; i < 3; i++) {
    const dx = i * 11 - 12,
      off = Math.sin(t * 0.33 + i * 2) * 3
    d.path(NIGHT, [dx, 3, dx + 5, 7, dx + off, 15], 3)
    d.r(dx - 2 + off, 15, 6, 2, '#ee8745')
  }
  d.r(6, -23, 3, 13, NIGHT)
  d.r(7, -23, 1, 10, GOLD)
  const k = 3 + Math.cos(t * 0.23) * 2
  for (let j of [-1, 1]) d.ring(6 + k * j, -23, k, 4, GOLD, 2)
  d.oval(0, 0, 19, 12, NIGHT)
  d.oval(1, -2, 17, 10, wind ? '#f05451' : '#ba4a53')
  d.oval(1, -6, 14, 6, '#f27353')
  d.oval(1, -8, 10, 3, '#ffb461')
  d.r(-15, -3, 9, 11, NIGHT)
  d.r(-16, 0, 4, 4, IVORY)
  d.r(-10, 0, 3, 4, IVORY)
  d.line(-18, -6, -9, -1, NIGHT, 2)
  d.r(-19, 6, 6, 3, GOLD)
  wheel(d, 8, 1, 7, t)
  if (wind) {
    d.halo(-12, -1, 24, ROSE, 0.64)
    label(d, '!', -4, -40, ROSE)
  }
  d.end()
}
export function droneArt(d: Ink, x: number, y: number, t: number) {
  d.save(x, y)
  d.oval(0, 0, 22, 12, NIGHT)
  d.oval(0, 0, 18, 10, '#e99243')
  d.r(-15, -4, 31, 8, NIGHT)
  d.r(-11, -3, 5, 5, ROSE)
  d.r(6, -3, 5, 5, ROSE)
  d.r(-1, -20, 3, 10, GOLD)
  d.oval(0, -20, 12 + Math.abs(Math.sin(0.4 * t)) * 14, 2, '#a6bfd6')
  d.r(-12, 9, 3, 5, NIGHT)
  d.r(10, 9, 3, 5, NIGHT)
  d.end()
}
function stamp(d: Ink, g: Run, y: number) {
  const { x, open } = g.w.enemy,
    die = g.def.id === 'carbon.dies'
  d.r(x - 9, -66, 18, 66 + y, NIGHT)
  d.r(x - 7, -65, 14, 65 + y, '#82485b')
  for (let i = -6; i < y; i += 9) d.r(x - 7, i, 14, 3, '#cc7652')
  d.r(x - 27, y - 22, 54, 24, NIGHT)
  d.r(x - 25, y - 20, 50, 17, '#a63b4b')
  d.r(x - 24, y - 19, 48, 2, '#ee7656')
  d.r(x - 30, y - 5, 60, 7, NIGHT)
  for (let i = -29; i < 29; i += 10) d.line(x + i, y - 5, x + i + 5, y - 1, GOLD, 2)
  text(d, die ? 'PRESS' : 'PAID', x, y - 15, IVORY, 1, 'center')
  if (open) {
    const center = springX(g)
    for (let j = 0; j < 4; j++)
      d.path(GOLD, [center - 7, 132 - j * 6, center + 5, 128 - j * 6, center - 7, 126 - j * 6], 2)
    if (die) {
      d.r(center - 23, 129, 46, 7, NIGHT)
      d.r(center - 21, 130, 42, 3, GOLD)
      d.r(center - 12, 102, 25, 6, NIGHT)
      d.r(center - 10, 103, 21, 3, GOLD)
      text(d, '↓', center, 76, IVORY, 2, 'center', NIGHT)
    } else gleam(d, center, 100, 3, GOLD)
    d.halo(center, 117, 24, GOLD, 0.4)
  }
}
function combatScene(d: Ink, g: Run, t: number) {
  const { w } = g,
    e = w.enemy,
    kind = fightType(g)
  if (w.solved) return
  cracked(d, wall(g), 136, e.hp)
  if (kind === 'beetle') {
    insect(d, e.x, e.y, t, e.phase === 4 || e.phase === 3 ? 1 : -1, e.phase === 1)
    if (e.phase === 1 || e.phase === 2) d.r(0, 133, e.x, 2, ROSE)
  } else if (kind === 'drone') {
    droneArt(d, e.x, e.y, t)
    d.r(177, 131, 60, 6, NIGHT)
    for (let i = 0; i < 4; i++) d.line(182 + i * 13, 134, 188 + i * 13, 131, GOLD, 2)
    if (!station(w, 0)) label(d, 'RAMP', ramp, 66, GOLD)
    d.oval(e.x, 132, 19, 2, NIGHT)
  } else {
    const y = e.phase === 2 ? 111 : e.phase === 1 ? 72 + clamp(e.timer - 42, 0, 11) * 3.5 : 71
    if (e.phase === 1) {
      d.r(e.x - 35, 132, 70, 4, ROSE)
      label(d, '!', e.x, 28, ROSE)
    }
    if (e.phase !== 4) stamp(d, g, y)
  }
}
export function terrainScene(d: Ink, g: Run, lane: number, t: number) {
  const { def, w } = g
  if (printing(g)) rollers.forEach(([x, y], i) => inkRoller(d, x, y, w.on[i], t))
  if (def.id === 'river.skips') {
    root(d, roots[0], 156, w.on[0])
    root(d, roots[1], 136, w.on[1])
    water(d, 406, 166, 50, t)
  }
  if (def.id === 'pipes.quarry' && !w.solved) {
    d.halo(fork[0], fork[1], 24, GOLD, 0.42)
    d.path(GOLD, [1144, 32, 1144, 48, 1159, 48, 1159, 32], 3)
    d.r(1151, 50, 3, 13, GOLD)
    gleam(d, 1144, 30, 3)
  }
  if (def.kind === 'pipes') organ(d, g, lane, t)
  if (def.kind === 'send') parcels(d, g, lane, t)
  if (def.kind === 'fight') combatScene(d, g, t)
}
