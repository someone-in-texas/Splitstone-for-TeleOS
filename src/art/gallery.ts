import { Ink, IVORY, MINT, NIGHT, GOLD, PALE, ROSE, SURF, colors, emblem, gem, gleam } from './ink.ts'
import { text, label, plate, fit } from './type.ts'
import { pip } from './rock.ts'
import { claw } from './river.ts'
import { lamp } from './scenery.ts'
import { vitrine } from './atrium.ts'
import {
  switches,
  panels,
  panelAt,
  latched,
  clueFor,
  lit,
  bypass,
  wired,
  switchAt,
  rings,
  seated,
  tuned,
  warning,
  ringPads,
  melody,
} from '../play/gallery.ts'
import { clamp } from '../util.ts'
import type { Run } from '../play/run.ts'

const walnut = '#642c3d',
  bronze = '#ad5b39',
  gold = '#e79b49',
  white = '#fff9e8'
function plaque(d: Ink, s: string, x: number, y: number, w: number) {
  plate(d, x - w / 2, y, w, 14, GOLD, walnut, 1)
  d.r(x - w / 2 + 1, y + 1, w - 2, 1, IVORY)
  d.r(x - w / 2 + 2, y + 11, w - 4, 2, bronze)
  for (const i of [-1, 1]) d.r(x + (w / 2 - 5) * i - 1, y + 5, 2, 3, walnut)
  fit(d, s, x, y + 3, w - 17, walnut, 1, 'center')
}
function cabinet(d: Ink, g: Run, lane: number, t: number) {
  const w = g.w,
    open = w.on[lane],
    locked = latched(w, lane),
    other = clueFor(lane),
    color = colors[other]
  d.r(3, 16, 304, 121, '#151936bf')
  for (const x of [5, 293]) {
    if (x === 293 && open) continue
    d.r(x, 12, 12, 124, walnut)
    d.r(x + 2, 12, 9, 124, bronze)
    d.r(x + 4, 12, 3, 124, GOLD)
    d.r(x + 6, 12, 2, 124, IVORY)
    for (const y of [16, 32, 123]) {
      d.r(x - 2, y, 16, 5, NIGHT)
      d.r(x - 2, y + 1, 16, 2, gold)
    }
  }
  d.r(0, 7, 312, 10, walnut)
  d.r(0, 8, 312, 4, bronze)
  d.r(0, 13, 312, 2, GOLD)
  d.r(22, 19, 2, 117, '#fff9c987')
  d.r(287, 18, 2, 118, '#adeaff92')
  d.poly('#c1f8ff23', [25, 21, 82, 21, 51, 124, 25, 130])
  d.oval(208, 47, 79, 41, '#aef1ff19')
  plaque(d, 'FOR  ' + 'ABCD'[other], 70, 35, 72)
  emblem(d, other, 70, 61, 8, color)
  emblem(d, other, 70, 61, 4, NIGHT)
  plate(d, 112, 29, 165, 46, '#092940', SURF)
  d.r(114, 31, 161, 2, '#f9fff2')
  d.line(121, 35, 117, 49, '#4584a3', 3)
  d.line(264, 70, 270, 53, '#4584a3', 2)
  for (let i = 0; i < 4; i++) {
    const x = 151 + i * 28
    d.r(x - 9, 42, 19, 17, '#315077')
    d.oval(x, 49, 5, 5, '#162b50')
    emblem(d, i, x, 67, 5, colors[i])
  }
  const angle = (w.slots[lane] * Math.PI) / 2,
    X = 151 + 28 * w.target[other]
  for (let j = 0; j < 2; j++) {
    const x = X + 28 * Math.cos(angle) * j,
      y = 49 + 9 * Math.sin(angle) * j
    d.oval(x, y, 5, 5, NIGHT)
    d.oval(x, y, 4, 4, IVORY)
    d.oval(x, y, 2, 2, '#e65958')
  }
  if (w.ping.time && w.ping.from === lane) d.halo(X, 49, 19, MINT, 0.45)
  gleam(d, 275, 31, t % 86 < 45 ? 2 : 4, white)
  for (const [i, x] of panels.entries()) {
    const on = !locked && panelAt(w.rocks[lane]) === i
    if (open && i === w.target[lane]) {
      d.r(x - 18, 86, 36, 49, NIGHT)
      for (let j = 0; j < 5; j++) d.r(x - 13, 92 + j * 9, 26, 2, bronze)
      text(d, '→', x, 102, MINT, 2, 'center')
    } else {
      plate(d, x - 17, 86, 35, 46, on && !open ? '#514062' : '#2d243b', on && !open ? white : gold)
      emblem(d, i, x, 101, 10, colors[i])
      emblem(d, i, x, 101, 5, NIGHT)
      if (locked) {
        d.r(x - 17, 118, 35, 5, bronze)
        d.ring(x, 117, 4, 5, GOLD, 2)
        plate(d, x - 7, 117, 15, 10, GOLD, NIGHT, 1)
        d.r(x - 1, 120, 3, 4, NIGHT)
      } else for (const j of [-1, 1]) d.r(x + j * 10, 124, 3, 2, GOLD)
    }
  }
  if (open) label(d, 'OPEN →', 351, 85, MINT)
}
function relay(d: Ink, g: Run, lane: number, t: number, focus: number) {
  const { w } = g
  const held = bypass(w)
  const active =
    switchAt(w.rocks[focus]) !== -1
      ? w.rocks[focus]
      : g.active().find((r) => r.lane === lane && switchAt(r) >= 0)
  const idx = active ? switchAt(active) : w.delay ? w.slots[1] : -1
  const mask = wired(w, idx)
  plate(d, 19, 27, 284, 64, '#1e1932', bronze)
  d.r(23, 29, 276, 1, gold)
  for (let i = 0; i < 2; i++) {
    const y = 44 + i * 26
    if (i === lane) d.r(22, y - 12, 277, 24, '#36334c')
    text(d, i ? 'LOW' : 'TOP', 30, y - 3, i === lane ? GOLD : PALE)
    for (let col = 0; col < 2; col++) {
      if (i * 3 + col === held || i * 3 + col + 1 === held) continue
      d.r(switches[col], y - 2, 94, 5, '#885d58')
      d.r(switches[col], y, 94, 1, '#dda163')
    }
  }
  d.r(182, 44, 5, 26, '#995e4f')
  d.r(184, 44, 1, 26, GOLD)
  for (let n = 0; n < 6; n++) {
    const x = switches[n % 3],
      y = n >= 3 ? 70 : 44
    const hue = n === held ? GOLD : lit(w, n) ? MINT : '#70556c'
    d.oval(x, y, 11, 11, NIGHT)
    d.oval(x, y, 8, 8, hue)
    if (lit(w, n)) {
      d.halo(x, y, 18, hue, 0.35)
      if (n === held) emblem(d, 3, x, y, 4, NIGHT)
      else text(d, '✓', x, y - 3, NIGHT, 1, 'center')
    } else text(d, '-', x, y - 3, IVORY, 1, 'center')
    if (mask & (1 << n))
      for (let j = 0; j < 12; j++) {
        const a = Math.PI * (j / 6 + t / 169)
        d.r(x + Math.cos(a) * 13 - 1, y + Math.sin(a) * 11 - 1, 3, 2, white)
      }
    if (Math.floor(n / 3) === lane) {
      d.r(x - 3, 89, 7, 45, NIGHT)
      d.r(x - 1, 89, 2, 45, hue)
      plate(d, x - 25, 121, 50, 14, NIGHT, gold)
      d.r(x - 20, 119, 40, 5, hue)
      if (n === held) plaque(d, held ? 'CHUTE' : 'RUBBING', x, 103, 62)
    }
  }
  if (!w.solved) {
    for (let i = 0; i < 9; i++) {
      const y = 10 + i * 14
      d.r(335, y, 39, 15, NIGHT)
      d.r(337, y + 1, 35, 11, '#615374')
      d.r(337, y + 2, 35, 2, '#b4999a')
    }
    lamp(d, 354, 42)
  } else label(d, '→', 356, 62, MINT)
}
function sortingClaw(d: Ink, g: Run, t: number) {
  const { w } = g,
    q = w.sorter
  const finishing = q.finale > 0,
    f = clamp((q.finale - 86) / 58, 0, 1)
  d.r(-18, -36, 470, 14, walnut)
  d.r(-12, -33, 465, 2, GOLD)
  for (const x of [2, 414]) {
    d.r(x, -29, 11, 157, NIGHT)
    d.r(x + 2, -24, 6, 148, bronze)
    d.r(x + 3, -24, 2, 148, gold)
    for (let j = 0; j < 7; j++) d.r(x - 3, 2 + j * 19, 17, 3, walnut)
  }
  for (const [i, x] of rings.entries()) {
    const open = w.on[i],
      loaded = seated(w, i),
      hot = q.slot === i && q.clock && !q.after
    const tone = hot ? ROSE : loaded ? colors[loaded.id] : open ? MINT : GOLD
    d.path(NIGHT, [x, 124, x, 55, 212, 55, 212, 29], 6)
    d.path(open ? MINT : '#85535d', [x + 1, 124, x + 1, 56, 213, 56, 213, 28], 3)
    d.r(x - 10, 85, 21, 51, NIGHT)
    d.r(x - 7, 87, 15, 46, '#603652')
    d.r(x - 25, 123, 50, 16, NIGHT)
    d.r(x - 23, 125, 46, 8, bronze)
    d.r(x - 21, 126, 42, 2, GOLD)
    d.oval(x, 127, 29, 6, NIGHT)
    d.oval(x, 126, 27, 5, tone)
    d.oval(x, 126, 23, 3, NIGHT)
    if (hot) {
      for (let j = 0; j < 5; j++) d.r(x - 27 + j * 11, 131, 6, 4, ROSE)
      const h = Math.max(0, 1 - q.clock / warning(g)) * 50
      d.r(x - 26, 71, 53, 7, NIGHT)
      d.r(x - 25, 72, h, 4, ROSE)
      for (const a of [-1, 1]) d.r(x + a * 29, 78, 2, 54, '#ff7f75cc')
    }
    if (open) {
      d.halo(x, 101, 32, tone, 0.53)
      gem(d, x, 124, 17, loaded ? 52 : 31, tone)
      if (!loaded) {
        plate(d, x - 7, 96, 15, 20, '#262134', MINT)
        d.r(x - 4, 99, 9, 14, '#5d6285')
        d.r(x - 3, 99, 1, 12, IVORY)
      }
    }
    d.oval(x, 91, 10, 10, NIGHT)
    if (loaded) emblem(d, loaded.id, x, 91, 6, tone)
    else text(d, open ? '↓' : hot ? '!' : String(i + 1), x, 87, tone, 1, 'center')
  }
  if (!finishing && tuned(w) < 4) {
    const a = q.after ? Math.max(0, (q.after - 12) / 31) : clamp((q.clock - warning(g) + 15) / 15, 0, 1)
    const x = q.x,
      y = 32 + a * 85
    claw(d, x, y, a > 0.61)
    d.r(x - 28, y - 48, 57, 19, NIGHT)
    d.r(x - 26, y - 46, 53, 15, '#dbb5a1')
    d.r(x - 23, y - 45, 46, 13, '#ffe1bb')
    text(d, 'FRAGILE', x, y - 42, '#903241', 1, 'center')
    if (q.clock && !q.after) label(d, 'DODGE', x, 43, ROSE)
  }
  if (f < 1) {
    vitrine(d, 185, 56 - f * 85, 56, 49)
    if (q.finale < 86) plaque(d, 'PIP', 213, 53, 40)
    else gleam(d, 234, 44, 6, GOLD)
  }
  pip(
    d,
    213 + f * 95,
    49 +
      f * 85 -
      Math.sin(f * Math.PI) * 57 -
      (q.finale > 42 && q.finale < 86 ? Math.sin(((q.finale - 42) * Math.PI) / 43) * 22 : 0),
    t,
    finishing ? 'cheer' : 'idle',
    1.24,
  )
}
export function galleryScene(d: Ink, g: Run, lane: number, t: number, focus: number) {
  switch (g.def.kind) {
    case 'cases':
      cabinet(d, g, lane, t)
      break
    case 'shutters':
      relay(d, g, lane, t, focus)
      break
    case 'sorter':
      sortingClaw(d, g, t)
      break
  }
}
export function galleryFront(d: Ink, g: Run, lane: number, t: number) {
  const { w, def } = g
  if (def.kind === 'cases') {
    const X = 123 + Math.sin(t * 0.023) * 90
    for (let i = 0; i < 2; i++) {
      const x = X + 12 * i
      d.poly('#e9feff13', [x + 12, 19, x + 17, 19, x, 135, x - 8, 135])
    }
    plaque(d, 'V. VENN  /  CASE ' + 'ABCD'[lane], 202, 11, 129)
  }
  if (def.kind === 'sorter') {
    const q = w.sorter,
      ready = tuned(w) === 4
    for (let i = 0; i < 4; i++) {
      const x = rings[i],
        r = seated(w, i)
      if (ready && r && !q.finale) {
        const active = r.id === w.step,
          played = r.id < w.step
        plate(d, x - 22, 32, 45, 23, NIGHT, active ? GOLD : played ? MINT : bronze)
        const tone = played ? MINT : active ? GOLD : IVORY
        text(d, melody[r.id], x - 9, 37, tone, 2, 'center')
        text(d, played ? '✓' : ringPads[i][1], x + 9, 37, tone, 2, 'center')
        if (active) gleam(d, x + 19, 33, 3, GOLD)
      } else if (!q.finale) plaque(d, w.on[i] ? (r ? 'TUNED' : 'OPEN') : 'RING ' + (i + 1), x, 148, 63)
      if (q.slot === i && q.clock && !q.after) {
        for (const a of [-1, 1]) text(d, a > 0 ? '→' : '←', x + a * 34, 104, ROSE, 1.5, 'center', NIGHT)
      }
    }
    if ((ready || q.finale) && !g.split && !g.crew.overview) {
      for (let j = 0; j < 5; j++) {
        const x = 146 + j * 33
        d.oval(x, 3, 12, 12, NIGHT)
        text(
          d,
          melody[j],
          x,
          -2,
          j < w.step || (j === 4 && q.finale >= 43) ? colors[j] || GOLD : PALE,
          1.5,
          'center',
        )
        if (j === w.step) d.r(x - 5, 13, 11, 2, GOLD)
      }
    }
  }
}
