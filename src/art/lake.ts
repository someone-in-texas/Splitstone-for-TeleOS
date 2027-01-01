import { Ink, colors, GOLD, MINT, SURF, IVORY, NIGHT, mix, gleam, emblem } from './ink.ts'
import { moon, ridge, pine, skyDots, cloud, lamp, grass } from './scenery.ts'
import { headroom, rock, pip } from './rock.ts'
import { label, text } from './type.ts'
import { feet, wind, range, type Bell, type Court, type Pod } from '../arcade/moon.ts'
import { seeded, clamp } from '../util.ts'
import { drawTags, type Tag } from '../ui/tags.ts'
import type { App } from '../app.ts'

const water = '#445385',
  dusk = '#242146'
const shade = ['#e98553', '#6accdf', '#f48cad', '#ad91f8', '#6bd69c']
const notes = ['D', 'A', 'F', 'E', 'D']
const scenes: Ink[] = []
function shore(rule: number) {
  if (scenes[rule]) return scenes[rule]
  const d = (scenes[rule] = new Ink(640, 360))
  const rng = seeded(315 + rule)
  const sky = ['#c4547e', '#4796b8', '#9d6dae', '#6ca3a6', '#95719a'][rule]
  d.gradient(0, 0, 640, 213, ['#10112d', '#292756', mix(sky, '#452868', 0.6), sky, '#ffa480'], 3)
  skyDots(d, 640, 175, 46 + rule)
  const X = [494, 152, 375, 262, 238][rule]
  moon(d, X, 89, 23)
  if (rule === 4) moon(d, 490, 78, 15)
  for (let i = 0; i < 15; i++) {
    cloud(
      d,
      rng(692) - 72,
      70 + rng(104),
      40 + rng(59),
      rng(10) + 3,
      mix(sky, '#422c59', 0.48),
      '#dc84a7',
      i * 11,
    )
  }
  ridge(
    d,
    640,
    208,
    74,
    132,
    [mix(sky, '#392450', 0.71), mix(sky, '#48305f', 0.45), mix(sky, '#d48494', 0.42)],
    412 + rule,
  )
  ridge(d, 640, 209, 40, 105, ['#232043', '#342d59'], 679, true)
  for (let i = 0; i < 30; i++) {
    const x = rng(640),
      y = 202 - rng(7),
      h = rng(18) + 6,
      w = rng(10) + 10
    d.r(x - w * 0.5, y - h, w, h + 12, '#211931')
    d.poly('#433057', [x - w * 0.8, y - h, x, y - h - 7, x + w * 0.8, y - h])
    for (let j = 0; j < w - 4; j += 4)
      d.r(x - w * 0.5 + 2 + j, y - h + rng(5) + 1, 2, 3, i % 2 ? '#f48671' : GOLD)
  }
  // The three lantern houses across the lake.
  for (const center of [61, 358, 574]) {
    for (let i = 0; i < 3; i++) {
      const w = 16 - i * 3,
        y = 199 - i * 13
      d.r(center - w, y - 14, w * 2, 14, dusk)
      for (let j = 0; j < 3; j++)
        d.r(center - (w - 4) + j * (w - 5), y - 10, 3, 6, j === 1 ? GOLD : '#e26d63')
      d.poly('#1a1737', [
        center - w - 7,
        y - 19,
        center,
        y - 14,
        center + w + 7,
        y - 19,
        center + w + 2,
        y - 12,
        center - w - 2,
        y - 12,
      ])
      d.poly('#3a2d55', [center - w - 4, y - 16, center, y - 25, center + w + 4, y - 16])
      d.r(center - w - 4, y - 15, 2 * w + 9, 1, shade[rule])
    }
    d.r(center, 141, 1, 12, NIGHT)
    d.r(center - 1, 142, 3, 3, GOLD)
  }
  d.gradient(0, 202, 640, 158, [mix(sky, water, 0.69), water, '#1a2452', '#101937'], 3)
  for (let i = 0; i < 550; i++) {
    const x = rng(640),
      y = 203 + rng(126),
      w = rng(24) + 3
    const shine = [61, 358, 574].some((n) => Math.abs(x - n) < 9)
    d.r(
      x,
      y,
      w,
      1,
      shine ? '#e8857795' : Math.abs(x - X) < 19 ? '#ffdaa37b' : i % 2 ? '#6178a86c' : '#16255475',
    )
  }
  for (let i = 0; i < 7; i++) {
    const dir = i < 4 ? 1 : -1
    pine(d, dir === 1 ? rng(34) : 640 - rng(30), 232, 55 + rng(91), '#151630', '#382854')
  }
  for (let i = 0; i < 26; i++) {
    const x = i % 2 ? rng(82) : 640 - rng(72),
      r = rng(28) + 8
    d.oval(x, 237, r, r * 0.53, '#131b35')
    d.oval(x, 235, r, r * 0.5, '#253055')
    grass(d, x, 229 - r * 0.33, 12, '#147177', '#69ad8c')
  }
  // Timber jetty, cut edges, cable loops and reflections.
  for (let i = 0; i < 10; i++) {
    const x = 21 + i * 67
    d.r(x, 286, 9, 48, NIGHT)
    d.r(x + 1, 294, 5, 38, '#603850')
    d.line(x, 310, x + 29, 293, '#462842', 4)
    for (let j = 0; j < 14; j++) {
      const f = j / 14
      d.r(x + j * 5, 299 + Math.sin(f * Math.PI) * 10, 5, 2, '#914954')
    }
  }
  d.r(0, 278, 640, 16, NIGHT)
  d.r(0, 280, 640, 10, '#c26b53')
  for (let i = 0; i < 22; i++) {
    const x = i * 31
    d.r(x, 280, 29, 8, '#864055')
    d.r(x, 280, 2, 10, '#562f49')
    d.r(x + 6, 283, 13, 1, '#b6595c')
    d.r(x + 23, 284, 3, 3, dusk)
    d.r(x + 23, 284, 2, 1, IVORY)
  }
  d.r(0, 277, 640, 2, '#ffd078')
  d.r(0, 279, 640, 1, '#ee8d61')
  for (const x of [7, 632]) {
    d.r(x - 4, 38, 9, 241, NIGHT)
    d.r(x - 2, 38, 3, 241, '#713d56')
    lamp(d, x, 76, true)
  }
  return d
}

function skiff(d: Ink, x: number, y: number, t: number, up: boolean) {
  d.oval(x, y + 3, 31, 2, '#1e284c')
  d.r(x - 25, y - 6, 48, 6, '#512641')
  d.poly('#c65a4f', [x - 34, y - 12, x - 19, y - 9, x + 30, y - 10, x + 21, y, x - 23, y])
  d.r(x - 24, y - 9, 46, 2, GOLD)
  d.line(x + 4, y - 11, x + 24, y + 3, '#392349', 2)
  d.line(x + 3, y - 12, x + 24, y + 2, '#e6a15f')
  pip(d, x - 4, y - 10, t, up ? 'cheer' : 'idle', 0.79)
  d.r(x - 23, y - 27, 2, 16, NIGHT)
  d.oval(x - 22, y - 24, 4, 5, '#b14b58')
  d.oval(x - 22, y - 24, 3, 4, GOLD)
  d.halo(x - 22, y - 24, 22, GOLD, 0.51)
}
export function lake(d: Ink, rule: number, t: number, up = false) {
  d.blit(shore(rule), 0, 0)
  for (let i = 0; i < 37; i++) {
    const x = ((i * 47 + t * 0.27) % 680) - 15,
      y = 206 + ((i * 41) % 107)
    d.r(x, y, (i % 4) + 2, 1, i % 2 ? '#a290bb' : '#5a80af')
  }
  skiff(d, 329 + Math.sin(t * 0.004 + 1.8) * 215, 239 + Math.sin(t * 0.09) * 2, t, up)
  for (let i = 0; i < 8; i++)
    gleam(d, 47 + i * 74, 66 + ((i * 53) % 87), 1.4 * Math.sin(i * 8 + t * 0.06), IVORY)
}
export function chime(d: Ink, v: Bell, t: number, still = false) {
  const c = shade[v.idx],
    accent = v.lit ? MINT : v.high ? SURF : GOLD
  const dx = still ? 0 : v.flash * 0.23 * Math.sin(v.flash * 0.52)
  const x = v.x + dx,
    y = v.y
  d.line(v.x, 37, x, y - 18, NIGHT, 2)
  d.line(v.x + 1, 37, x + 1, y - 18, '#c27269')
  d.ring(x, y - 16, 4, 6, NIGHT, 3)
  d.ring(x, y - 16, 4, 6, GOLD, 2)
  if (v.lit || v.flash) d.halo(x, y, 43, accent, 0.45)
  d.oval(x, y + 14, 5, 6, NIGHT)
  d.oval(x, y + 14, 4, 4, accent)
  d.oval(x, y - 2, 15, 15, NIGHT)
  d.oval(x, y - 2, 13, 13, v.lit ? '#386a73' : mix(c, NIGHT, 0.19))
  d.poly(NIGHT, [
    x - 15,
    y - 4,
    x + 16,
    y - 4,
    x + 18,
    y + 8,
    x + 21,
    y + 10,
    x + 21,
    y + 15,
    x - 20,
    y + 15,
    x - 20,
    y + 10,
    x - 17,
    y + 8,
  ])
  d.poly(v.lit ? '#387887' : c, [
    x - 13,
    y - 5,
    x + 14,
    y - 5,
    x + 14,
    y + 2,
    x + 18,
    y + 11,
    x - 17,
    y + 11,
    x - 13,
    y + 2,
  ])
  d.poly(v.lit ? '#234259' : mix(c, NIGHT, 0.46), [
    x + 4,
    y - 9,
    x + 11,
    y - 9,
    x + 14,
    y + 4,
    x + 17,
    y + 10,
    x + 9,
    y + 10,
  ])
  d.r(x - 18, y + 10, 37, 3, accent)
  d.r(x - 12, y - 6, 2, 11, IVORY)
  d.r(x - 9, y - 10, 3, 4, IVORY)
  d.oval(x, y, 9, 9, NIGHT)
  text(d, v.lit ? '✓' : notes[v.idx], x, y - 5, v.lit ? MINT : IVORY, 1.5, 'center')
  if (v.high && !v.lit) text(d, '↑', x + 23, y - 7, SURF, 1.5, 'center', NIGHT)
  if (v.lit) gleam(d, x + 12, y - 13, 2 + 1.5 * Math.sin(t * 0.062 + v.idx), IVORY)
}
export function ball(d: Ink, x: number, y: number, id: number, t: number, high = false) {
  const c = id ? SURF : GOLD
  d.halo(x, y, 29, c, 0.58)
  d.oval(x, y, 12, 12, NIGHT)
  d.oval(x, y, 10, 10, id ? '#4777bd' : '#d45342')
  d.oval(x - 1, y - 2, 9, 8, c)
  d.ring(x, y, 9, 9, id ? '#73f4eb' : '#ffd767')
  for (const f of [-1, 1]) {
    const X = x + Math.cos(t) * 7 * f,
      Y = y + Math.sin(t) * 7 * f
    d.line(X, Y, x + Math.sin(t) * 3 * f, y - Math.cos(t) * 3 * f, id ? '#3bb7db' : '#e98440', 2)
  }
  d.oval(x - 4, y - 4, 2, 2, IVORY)
  if (high) gleam(d, x + 4, y - 8, 3, IVORY)
  if (id) emblem(d, 3, x, y, 4, IVORY)
}

function beacon(d: Ink, b: Pod) {
  const x = b.landing,
    c = b.id ? SURF : GOLD,
    open = Math.min(19, b.eta * 0.26) + 6
  d.oval(x, feet + 11, 24, 4, NIGHT)
  d.oval(x, feet + 11, 20, 2, mix(c, NIGHT, 0.36))
  for (const dir of [-1, 1]) {
    const X = x + dir * open
    d.poly(NIGHT, [
      X,
      feet + 5,
      X - dir * 7,
      feet + 11,
      X,
      feet + 17,
      X + dir * 4,
      feet + 17,
      X + dir * 4,
      feet + 5,
    ])
    d.poly(c, [
      X,
      feet + 7,
      X - dir * 5,
      feet + 11,
      X,
      feet + 16,
      X + dir * 2,
      feet + 16,
      X + dir * 2,
      feet + 7,
    ])
  }
  emblem(d, b.id ? 3 : 0, x, feet + 10, 4, c)
}
function pod(d: Ink, b: Pod, t: number) {
  const c = b.id ? SURF : GOLD
  if (b.wait > 45) return
  for (let i = 1; i < b.tail.length; i += 2) {
    const [x, y] = b.tail[i]
    const f = i / b.tail.length
    d.alpha(0.21 + f * 0.42)
    d.oval(x, y, 2 + f * 5, 2 + f * 5, c)
  }
  d.alpha(1)
  if (b.wait) {
    const x = clamp(b.x, 37, 603)
    label(d, 'Serve', x, b.y - 21, c)
    if (t) d.ring(b.x, b.y, 12 + b.wait * 0.3, 12 + b.wait * 0.3, c)
  }
  ball(d, b.x, b.y, b.id, t ? b.spin : 0, b.high)
}
function effects(d: Ink, m: Court, a: App) {
  for (const e of m.events) {
    const { age, kind, hue, x, y } = e
    const splash = kind === 'splash',
      big = kind === 'fire',
      chime = kind === 'ring'
    const c = splash ? SURF : chime || big ? shade[hue] : colors[hue]
    if (!a.opt.reduceMotion) {
      const n = big ? 22 : splash ? 14 : 9
      for (let j = 0; j < n; j++) {
        const f = (j * Math.PI * 2) / n
        const distance = age * (big ? 1.3 + (j % 3) * 0.36 : 1.1)
        const X = x + Math.cos(f) * distance
        const Y = y + Math.sin(f) * distance + (big ? 0.018 : 0.042) * age ** 2 - (splash ? age * 2 : 0)
        if (Y < 45 || Y > 309) continue
        if (big) gleam(d, X, Y, age < 32 && j % 2 === 0 ? 2 : 1, c)
        else d.r(X, Y, j % 2 ? 2 : 3, 2, splash ? SURF : GOLD)
      }
    }
    // Catch calls share the hint strip so a high catch never hides a player badge.
    if (e.value && kind !== 'catch')
      text(
        d,
        e.value,
        clamp(x, 36, 604),
        Math.max(48, y - 15 - (a.opt.reduceMotion ? 13 : age)),
        IVORY,
        1.5,
        'center',
        NIGHT,
      )
  }
}
export function rally(d: Ink, a: App, m: Court) {
  const t = a.opt.reduceMotion ? 0 : m.frames
  lake(d, m.rule, t, !!m.party)
  const pull = wind(m.rule, m.frames)
  for (let i = 0; i < 2; i++) {
    d.save(i ? 640 : 0, 0, i ? -1 : 1, 1)
    for (let j = 0; j < 4; j++) {
      const x = 17 + j * 16,
        y = 44 + 4 * Math.sin(j * 0.84),
        offset = pull * 440 * (i ? -1 : 1)
      d.poly(j % 2 ? '#ec655b' : GOLD, [x - 6, y, x + 6, y, x + offset, y + 14 - Math.abs(offset) * 0.44])
    }
    d.end()
  }
  for (const v of m.bells) chime(d, v, t, a.opt.reduceMotion)
  const tags: Tag[] = []
  for (const [seat, p] of m.hands.entries()) {
    if (p.id < 0) continue
    const moving = Math.abs(p.vx) > 0.45,
      id = p.id,
      c = colors[id],
      x = p.x
    const guard = p.swing / (24 + a.opt.assist * 6)
    const y =
      feet - (p.jump ? Math.sin((p.jump * Math.PI) / 26) * 27 : p.swing ? Math.sin(guard * Math.PI) * 13 : 0)
    const pose = p.jump
      ? 'jump'
      : p.swing
        ? guard > 0.9
          ? 'brace'
          : 'jump'
        : p.catch || p.land
          ? 'land'
          : moving
            ? p.roll
              ? 'roll'
              : 'run'
            : 'idle'
    d.oval(x, feet, 22, 4, NIGHT)
    const w = range(a.opt, !!p.swing)
    d.r(x - w, feet - 1, w * 2, 2, p.swing ? IVORY : c)
    if (p.swing) {
      d.halo(x, y - 27, 43, c, 0.48)
      gleam(d, x + p.face * 24, y - 38, 4, GOLD)
    }
    rock(d, a.party[id].look, x, y, t + seat * 21, pose, p.face, 1.42, true)
    tags.push({ x, y: Math.round(y - Math.max(86, 1.42 * headroom(a.party[id].look) + 20)), id, seat })
  }
  drawTags(d, tags, 0, 640)
  for (const b of m.pods) beacon(d, b)
  effects(d, m, a)
  for (const b of m.pods) pod(d, b, t)
}
