import { Ink, colors, GOLD, IVORY, MINT, NIGHT, ROSE, PALE, gleam, mix, round } from './ink.ts'
import { boat, envelope, purl } from './purl.ts'
import { lamp, pine, moon, skyDots, ridge } from './scenery.ts'
import { pip, rock } from './rock.ts'
import { fit, label, text } from './type.ts'
import { launchTick, stands } from '../play/parade.ts'
import { clamp, duration, lerp, seeded, wrap } from '../util.ts'
import type { Run } from '../play/run.ts'
import type { App } from '../app.ts'

// The current carries a little light from every place the rocks visited.
function light(d: Ink, x: number, y: number, c: string) {
  d.halo(x, y, 22, c, 0.64)
  d.oval(x, y, 6, 8, '#571f42')
  d.oval(x, y, 5, 7, c)
  d.r(x - 2, y - 6, 5, 13, mix(c, IVORY, 0.65))
  for (const k of [-1, 1]) {
    d.r(x - 4, y + k * 7 - 1, 9, 3, NIGHT)
    d.r(x - 3, y + k * 7 - 1, 7, 1, GOLD)
  }
  d.r(x - 1, y + 8, 2, 5, c)
}
function bunting(d: Ink, left: number, y: number, t: number, count: number) {
  for (let i = 0; i < count; i++) {
    const x = left + i * 38,
      top = y + 20 * Math.sin(i * 0.61)
    d.line(x, top, x + 38, y + 20 * Math.sin((i + 1) * 0.61), NIGHT, 2)
    d.line(x, top, x, top + 10, NIGHT, 2)
    light(d, x, top + 15 + round(Math.sin(t * 0.054 + i)), i % 3 ? GOLD : ROSE)
  }
}
function creek(d: Ink, y: number, t: number, width: number) {
  d.r(0, y, width, 122, '#101a3e')
  d.r(0, y, width, 24, '#233c6c')
  d.r(0, y, width, 7, '#3b6291')
  d.r(0, y, width, 1, '#8ac5c9')
  for (let i = 0; i < 156; i++) {
    const x = wrap(87 * i + t * 0.2, width)
    d.r(x, y + ((19 * i) % 55), (i % 9) + 1, 1, i % 4 ? '#304474' : '#5084a2')
  }
}
export function riverParty(d: Ink, g: Run, t: number) {
  bunting(d, -12, 4, t, 13)
  for (let i = 0; i < 12; i++) {
    const x = i * 39 - 5
    const body = colors[i % 4]
    d.oval(x, 129, 15, 11, NIGHT)
    d.oval(x, 129, 13, 10, mix('#463259', body, 0.32))
    for (let k = 0; k < 2; k++) d.r(x - 4 + 7 * k, 125, 2, 3, PALE)
    if (i % 3 === 0) light(d, x, 111, GOLD)
  }
  for (const [i, x] of stands.entries()) {
    d.r(x - 1, 93, 3, 43, NIGHT)
    d.r(x, 93, 1, 43, '#c97752')
    const id = g.w.marked[i]
    if (id < 0) envelope(d, x, 91, colors[i])
    else if (g.w.delay < launchTick(i)) boat(d, x, 91, colors[id], true)
  }
  lamp(d, 308, 95)
  d.r(307, 99, 3, 37, NIGHT)
  pip(d, 339, 136, t, g.w.step ? 'cheer' : 'idle', 1.12)
  purl(d, 382, 136, t, 0.85)
}
export function launch(d: Ink, g: Run, t: number) {
  const { w } = g
  // The jetty replaces the stone edge here. Each released letter follows
  // its owner's position and color, including out-of-order assignments.
  d.r(0, 136, g.def.length, 13, NIGHT)
  for (let n = 0; n < g.def.length; n += 17) {
    d.r(n, 136, 16, 8, '#834147')
    d.r(n, 136, 16, 2, '#f3a85f')
    d.r(n + 1, 139, 14, 1, '#ba6050')
  }
  creek(d, 149, t, g.def.length)
  for (let i = 0; i < 5; i++) {
    const age = w.delay - launchTick(i)
    if (age < 0) continue
    const u = g.opt.reduceMotion ? 1 : clamp(age / 67, 0, 1)
    const dest = stands[i] ?? 351
    const x = dest + 17 * u
    const y = lerp(91, 167 + 6 * (i % 2), u) - 31 * Math.sin(u * Math.PI)
    const tint = i === 4 ? GOLD : colors[w.marked[i]]
    d.halo(x, 166, 26, tint, 0.38)
    boat(d, x, y + 2 * Math.sin(t * 0.05 + i), tint, true)
    if (u === 1) {
      for (let k = 0; k < 5; k++)
        d.r(x - 5 + Math.sin(i + k + t * 0.07) * 4, y + 5 + k * 3, 11 - k * 2, 1, tint)
      gleam(d, x + 11, y - 18, 2 + Math.sin(i + t * 0.055), IVORY)
    }
  }
}
let evening: Ink | undefined
function vista() {
  if (evening) return evening
  const d = new Ink(640, 360)
  d.gradient(0, 0, 640, 250, ['#08132f', '#192753', '#593b81', '#bd5580', '#ffac70'], 3)
  skyDots(d, 640, 164, 78034)
  moon(d, 530, 95, 30)
  ridge(d, 640, 221, 111, 209, ['#5c376d', '#834274', '#f08279'], 5797)
  ridge(d, 640, 239, 88, 160, ['#2d2857', '#593165'], 9875, true)
  const r = seeded(4882)
  for (let i = 0; i < 48; i++) {
    const x = i * 14
    pine(d, x, 243, i < 5 || i > 42 ? 132 + r(88) : 14 + r(50), '#151937', '#362454')
  }
  evening = d
  return d
}
export function lanternCredits(d: Ink, a: App) {
  const f = a.journey!.f,
    t = a.opt.reduceMotion ? 0 : a.frames
  d.blit(vista(), 0, 0)
  creek(d, 239, t, 640)
  bunting(d, -8, 93, t, 18)
  for (let i = 0; i < 6; i++) {
    const x = 95 + i * 90
    if (i === 2) pip(d, x, 211, t, 'cheer', 1.98)
    else if (i === 3) purl(d, x, 211, t, 1.42)
    else {
      const id = i < 2 ? i : i - 2
      rock(d, f.party[id].look, x, 211, t + 33 * id, 'wave', i < 2 ? 1 : -1, 1.56, true)
    }
    const id = i < 2 ? i : i > 3 ? i - 2 : -1
    const c = id < 0 ? GOLD : colors[id]
    label(d, i === 2 ? 'Pip' : i === 3 ? 'Purl' : f.party[id].name, x, 220, c)
    const y = 262 + 3 * Math.sin(t * 0.061 + i)
    boat(d, x, y, c, true)
    for (let j = 0; j < 5; j++) d.r(x - 5 + 3 * Math.sin(t * 0.073 + i + j), y + 5 + j * 3, 12 - 2 * j, 1, c)
  }
  text(d, 'S P L I T S T O N E', 320, 18, MINT, 1.5, 'center', NIGHT)
  text(d, 'THE KNOCK BELOW', 320, 42, IVORY, 4, 'center', NIGHT)
  d.r(0, 284, 640, 76, '#100f29eb')
  fit(
    d,
    'Every pebble, both banks    •    ' + duration(f.ticks / 60) + '    •    ' + f.cleared.length + ' rooms',
    320,
    295,
    598,
    GOLD,
    1.5,
    'center',
  )
  text(d, 'Original game, pixel art and music by Codex for TeleOS', 320, 316, PALE, 1, 'center')
  fit(d, a.key('{a} Back to camp    •    Thank you for playing!'), 320, 335, 598, MINT, 1.5, 'center')
}
