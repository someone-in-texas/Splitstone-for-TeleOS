import { completeStory } from '../journey.ts'
import { lanternCredits } from './parade.ts'
import { rideCount } from '../play/courses.ts'
import { Ink, NIGHT, GOLD, IVORY, SURF, MINT, ROSE, PALE, colors, round, gleam, emblem } from './ink.ts'
import { blossom, grass, pine, lamp, trestle, moon, cloud, ridge, skyDots } from './scenery.ts'
import { cart, rail } from './river.ts'
import { crown, hat, rock, pip } from './rock.ts'
import { text, label } from './type.ts'
import { clamp, wrap, seeded, lerp, duration } from '../util.ts'
import { rideLength } from '../play/gallery.ts'
import type { Run } from '../play/run.ts'
import type { App } from '../app.ts'

export function moth(d: Ink, x: number, y: number, t: number) {
  const k = Math.sin(t * 0.49)
  d.save(x, y)
  for (const j of [-1, 1]) {
    const a = round(j * (6 + 2 * k))
    d.oval(a, -5, 5, 6, NIGHT)
    d.oval(a, -5, 4, 5, '#d690bd')
    d.oval(a, -7, 3, 2, IVORY)
    d.dot(a, -6, ROSE)
    d.line(j, -6, j * 3, -11, NIGHT, 2)
    d.oval(j * 3, -12, 1, 1, GOLD)
  }
  d.oval(0, -3, 4, 5, NIGHT)
  for (const i of [-1, 1]) {
    d.oval(i * 2, -5, 2, 2, white)
    d.r(i * 2, -5, 1, 2, NIGHT)
  }
  d.dot(0, -1, IVORY)
  d.end()
}
const white = '#fffaf0'
const ease = (t: number) => {
  const v = clamp(t, 0, 1)
  return v * v * (3 - 2 * v)
}
let silhouette: Ink | undefined
function vista() {
  if (silhouette) return silhouette
  const d = new Ink(835, 241),
    r = seeded(4852)
  d.gradient(0, 0, d.w, d.h, ['#0a1033', '#292456', '#5b419b', '#e57287', '#ffa974', '#441e52'], 3)
  skyDots(d, d.w, 142)
  for (let j = 0; j < 11; j++)
    cloud(d, r(d.w), 82 + r(72), 63 + r(164), 4 + r(9), '#673e81', '#b3659c', j * 87 + 122)
  ridge(d, d.w, 159, 88, 195, ['#543367', '#724480', '#e0828c'], 993)
  ridge(d, d.w, 175, 72, 157, ['#28214d', '#41295f', '#90507a'], 357, true)
  ridge(d, d.w, 190, 45, 114, ['#131d3c', '#28224d'], 120)
  d.gradient(0, 171, d.w, 72, ['#ff947d', '#794577', '#313364', '#100f36'], 2)
  for (let i = 0; i < 580; i++) {
    const x = r(d.w),
      y = 172 + r(68)
    d.r(x, y, 1 + r(14), 1, y < 190 ? '#e58285' : '#635287')
  }
  for (let i = 0; i < 6; i++) {
    const x = r(d.w)
    d.oval(x, 185, 41, 6, '#191838')
    for (let j = 0; j < 8; j++) pine(d, x - 29 + r(58), 185, 9 + r(27), '#161e41', '#342557')
  }
  silhouette = d
  return d
}
export function rideHome(d: Ink, g: Run) {
  const t = g.w.t,
    still = g.opt.reduceMotion,
    distance = still ? t * 0.21 : t * 2.8
  const X = still ? 202 : 491 - 274 * ease(t / 156) - 280 * ease((t - 565) / 175) + 9 * Math.sin(t * 0.018)
  const y = 169 + (still ? 0 : Math.sin(t * 0.3))
  d.save(0, 0, 1.5)
  const bg = vista(),
    shift = Math.floor(distance * 0.12)
  d.blit(bg, shift - 319, 0)
  moon(d, 119 + (still ? 0 : t * 0.043), 53, 24)
  for (let i = 0; i < 20; i++) {
    const x = wrap(371 * i + distance * 0.063, 455) - 12,
      Y = 15 + ((i * 17) % 54)
    gleam(d, x, Y, 1 + Math.sin((t + i * 45) * 0.031) * 1.6, i % 2 ? SURF : IVORY)
  }
  for (let j = 0; j < 4; j++) {
    const x = wrap(j * 155 + distance * 0.42, 620) - 93
    pine(d, x, 251, 64 + (j + 1) * 15, '#0c1531', '#191f43')
  }
  trestle(d, wrap(distance, 50) - 50, 171, 525, 81, 50)
  rail(d, wrap(distance, 9) - 9, 169, 460)
  d.save(X, y)
  const owner = g.party.findIndex((p) => p.look.hat !== 0)
  const scale = 0.72
  d.save()
  d.clip(-68, -100, 136, 73)
  for (let i = 0; i < 4; i++) {
    const wave = t > 390 + i * 9 && t < 445 + i * 17
    rock(
      d,
      g.party[i].look,
      i * 26 - 52,
      -24 + Math.sin(t * 0.17 + i),
      t + i * 23,
      wave ? 'cheer' : 'idle',
      -1,
      scale,
      g.opt.outlines,
      i === owner && t >= 237,
    )
  }
  const py = -24 - (still ? 0 : clamp(1 - ((t - 374) / 29) ** 2, 0, 1) * 16)
  pip(d, 52, py, t, t >= 345 && t < 408 ? 'cheer' : 'idle', 1.15)
  d.end()
  if (t >= 237) {
    const f = clamp((t - 237) / 137, 0, 1),
      k = Math.sin(Math.PI * f)
    if (owner >= 0) {
      const look = g.party[owner].look
      const bx = lerp(owner * 26 - 52, 52, ease(f)) + 13 * k,
        by = lerp(crown(look) * scale - 24, py - 20, f) - k * (still ? 11 : 58)
      const size = lerp(scale, 1, f)
      d.save(bx, by, -size, size)
      hat(d, look, Math.floor(t / 6) % 4)
      d.end()
    } else {
      moth(d, 52 + (1 - f) * 142 + k * 17, py - 20 - k * 39, t)
      if (t >= 374 && t < 482) text(d, '!', 62, py - 53, IVORY, 2, 'center', NIGHT)
    }
    if (t > 367 && t < 405)
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (i / 5),
          r = 19 + (t - 367) * 0.4
        gleam(d, 52 + Math.cos(a) * r, py - 18 - Math.sin(a) * r, 3 - (t - 367) / 14, GOLD)
      }
  }
  cart(d, 0, 0, t, '#ad4248', 131, g.railPass.stars === rideCount)
  d.r(-62, -21, 126, 2, GOLD)
  d.r(-62, -16, 126, 1, '#642440')
  for (let j = 0; j < 5; j++) emblem(d, j % 4, j * 23 - 46, -19, 4, colors[j] || GOLD)
  lamp(d, -59, -19)
  d.end()
  if (!still) {
    const s = wrap(distance * 1.24 + 170, 976) - 96
    d.r(s, 121, 8, 129, NIGHT)
    d.r(s - 4, 124, 16, 5, '#2a1737')
    lamp(d, s + 4, 119)
    for (let i = 0; i < 9; i++) {
      const x = wrap(i * 173 + distance * 1.35, 582) - 70
      pine(d, x, 276, 38 + ((i * 9) % 49), '#0d1029')
    }
  }
  const fade = clamp(Math.max(1 - t / 42, 1 - (rideLength - t) / 44), 0, 1)
  d.r(0, 0, 428, 9, NIGHT)
  d.r(0, 231, 428, 9, NIGHT)
  if (fade) {
    d.alpha(fade)
    d.r(0, 0, 428, 240, NIGHT)
    d.alpha(1)
  }
  d.end()
}
export function riverHome(d: Ink, g: Run, t: number) {
  const { w } = g
  for (const x of [19, 43, 199, 308, 376, 394]) {
    blossom(d, x, 136, x % 2 ? ROSE : GOLD)
    grass(d, x + 12, 136, 11, '#388478', '#80b06f')
  }
  const lift = w.step === 5 ? Math.max(0, 1 - ((w.delay - 105) / 22) ** 2) : 0
  pip(d, 345, 136 - lift * 26, t, lift ? 'cheer' : 'idle', 1.15)
  if (w.step < 4) {
    const x = w.rocks[w.step].x
    d.halo(x, 120, 40, colors[w.step], 0.46)
    gleam(d, x, 70, round(3 + Math.sin(t * 0.13)), GOLD)
  }
}
export function riverKnock(d: Ink, g: Run) {
  const { river: q, delay: t } = g.w
  if (!q.call || t - q.call >= 30) return
  const x = 122 + (q.call % 21) * 8,
    age = t - q.call
  for (let j = 0; j < 3; j++) d.ring(x, 155 + 3 * j, age + j * 7, age * 0.31 + j * 2, MINT, 1)
  text(d, 'tock', x, 145 - age * 0.53, IVORY, 1, 'center', NIGHT)
}

export function credits(d: Ink, a: App) {
  if (completeStory(a.journey!.f)) return lanternCredits(d, a)
  const t = a.opt.reduceMotion ? 0 : a.frames
  const f = a.journey!.f
  d.save(0, 0, 1.5)
  d.blit(vista(), -142, 0)
  moon(d, 361, 59, 21)
  d.r(0, 4, 427, 235, '#0a0a222f')
  for (const x of [8, 32, 388, 406, 421]) pine(d, x, 244, x % 3 ? 145 : 110, '#110f29', '#221a48')
  d.end()
  text(d, 'S P L I T S T O N E', 320, 32, IVORY, 1.5, 'center', NIGHT)
  text(d, 'THE FIFTH NOTE', 320, 62, GOLD, 4, 'center', NIGHT)
  const positions = [128, 222, 414, 508]
  for (let i = 0; i < 4; i++) {
    const x = positions[i]
    rock(d, f.party[i].look, x, 208, t + 32 * i, 'wave', i >= 2 ? -1 : 1, 2, true)
    label(d, f.party[i].name, x, 217, colors[i])
  }
  pip(d, 320, 208, t, 'cheer', 2.7)
  label(d, 'Pip', 320, 217, GOLD)
  d.r(0, 254, 640, 106, '#0f1027d9')
  text(
    d,
    'All five home    •    ' + duration(f.ticks / 60) + '    •    ' + f.bars.length + '/6 bars',
    320,
    268,
    IVORY,
    1.5,
    'center',
  )
  text(d, 'Original game, pixel art and music by Codex for TeleOS', 320, 292, PALE, 1, 'center')
  text(d, 'Thank you for playing!', 320, 307, GOLD, 1.5, 'center')
  text(d, a.key('{a} Camp    •    Chapter 2 and Puzzle Club unlocked!'), 320, 333, MINT, 1.5, 'center')
}
