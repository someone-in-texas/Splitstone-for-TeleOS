import { Ink, GOLD, MINT, NIGHT, IVORY, ROSE, colors, mix, round, gleam, emblem } from './ink.ts'
import { moon, ridge, skyDots, cloud, pine, trestle, wheel } from './scenery.ts'
import { rock, pip, type Pose } from './rock.ts'
import { fit, text, plate, label } from './type.ts'
import { wrap, clamp, seeded } from '../util.ts'
import { seatX, signX, arrival, early, prompts, speed, reverses, type Roof } from '../arcade/dash.ts'
import type { App } from '../app.ts'

export const cues = [GOLD, MINT, '#ff9eb2']
const skies = ['#f58166', '#49a9be', '#ed9a58', '#be7fb2', '#696dd0', '#d35d8b']
const carriage = ['#b74048', '#186b77', '#a35d42', '#674991', '#2d5689', '#b53d54']
const floor = 212
const valley: Ink[] = [],
  cut: Ink[] = []
function horizon(id: number) {
  if (valley[id]) return valley[id]
  const d = (valley[id] = new Ink(640, 235)),
    sky = skies[id],
    r = seeded(1742 + id)
  d.gradient(0, 0, 640, 214, ['#101736', mix(sky, '#211d57', 0.77), sky, mix(sky, '#ffd674', 0.41)], 3)
  skyDots(d, 640, 114, 492 + id)
  const x = [504, 469, 147, 537, 437, 131][id],
    y = id === 1 ? 112 : 94
  if (id === 0 || id === 2 || id === 5) {
    d.halo(x, y, 96, '#ffad49', 0.55)
    d.oval(x, y, 33, 33, '#ffdf87')
    for (let j = 0; j < 6; j++) d.r(x - 40, y + 3 + j * 5, 82, j < 3 ? 1 : 2, mix(sky, '#ef965e', 0.38))
    d.oval(x, y - 7, 24, 18, '#ffe893')
  } else moon(d, x, y, 25)
  for (let i = 0; i < 12; i++) {
    const xx = r(695) - 55,
      yy = 64 + r(71),
      t = mix(sky, '#764574', 0.48)
    cloud(d, xx, yy, 35 + r(67), 4 + r(7), t, mix(sky, '#ffc498', 0.48), 117 + i)
  }
  ridge(
    d,
    640,
    203,
    86,
    133,
    [mix(sky, '#382455', 0.56), mix(sky, '#45305b', 0.36), mix(sky, '#fbba85', 0.37)],
    331 + id,
  )
  ridge(d, 640, 211, 60, 112, [mix(sky, '#261e46', 0.73), '#583862'], 505 + id, true)
  if (id === 1 || id === 4) {
    trestle(d, 0, 145, 660, 82, 55)
    for (let j = 0; j < 12; j++) {
      d.r(j * 62 + 6, 133, 59, 10, '#171732')
      for (let i = 0; i < 8; i++) d.r(j * 62 + 10 + i * 7, 135, 4, 4, i === 3 ? '#9f5569' : GOLD)
    }
  }
  return d
}
function countryside(id: number) {
  if (cut[id]) return cut[id]
  const d = (cut[id] = new Ink(1136, 137)),
    r = seeded(12275 + id)
  for (let j = 0; j < 97; j++) {
    const x = r(1136),
      y = 124 - r(18),
      h = 16 + r(41)
    if ((id === 2 || id === 5) && j % 3 === 0) {
      const w = 8 + r(13)
      d.r(x, y - h, w, h + 18, '#261d40')
      d.r(x + 2, y - h, w - 4, 2, '#90516b')
      for (let k = 3; k < h - 3; k += 7) d.r(x + 3, y - h + k, 4, 3, r(2) > 1 ? '#f58457' : '#534260')
    } else if (id !== 0) pine(d, x, y, h, '#231b39', '#41274e')
    else {
      d.r(x, y - h, 3, h + 12, '#302343')
      d.oval(x, y - h, 17, 14, '#422747')
      d.oval(x - 3, y - h - 4, 12, 9, '#62304c')
      for (let k = 0; k < 5; k++) d.r(x - 9 + r(17), y - h - 9 + r(12), 2, 2, '#e65c4c')
    }
  }
  for (let j = 0; j < 8; j++) {
    const x = 45 + j * 142,
      h = 38 + r(14),
      w = 16 + r(9)
    d.r(x - w, 130 - h, 2 * w, h, '#1e1734')
    d.poly('#322345', [x - w - 3, 131 - h, x, 116 - h, x + w + 4, 131 - h])
    d.r(x + 10, 122 - h, 4, 8, '#211b33')
    for (let k = -1; k < 2; k++) d.r(x + 10 * k - 2, 137 - h, 5, 9, k === 0 ? '#c9694f' : '#f9bb65')
  }
  return d
}
function landscape(d: Ink, id: number, t: number) {
  d.blit(horizon(id), 0, 0)
  const v = countryside(id),
    dx = round(wrap(t * 0.42, v.w))
  d.blit(v, -dx, 85)
  d.blit(v, v.w - dx, 85)
  for (let j = 0; j < 12; j++) {
    const x = wrap(j * 111 - t * 0.16, 722) - 40,
      y = 74 + 12 * Math.sin(j * 4 + t * 0.017)
    if (j % 5 === 0) {
      const h = round(Math.sin(t * 0.21 + j) * 2)
      d.path('#211838', [x - 4, y + h, x, y + 1, x + 4, y + h])
    } else d.r(x, 57 + j * 7, 4 + (j % 5) * 2, 1, '#fdc1a257')
  }
  d.r(0, 137, 640, 81, '#120f314c')
}
function roof(d: Ink, a: App, id: number, t: number) {
  const paint = carriage[id],
    dark = mix(paint, '#1c1231', 0.58),
    light = mix(paint, '#ffad69', 0.46)
  const y = floor
  d.r(0, y, 640, 62, NIGHT)
  for (let x = -60; x < 670; x += 186) {
    d.r(x, y + 3, 179, 52, dark)
    d.r(x + 4, y + 5, 171, 38, paint)
    d.r(x + 2, y + 46, 177, 2, light)
    d.r(x + 2, y + 50, 177, 1, GOLD)
    d.r(x, y + 11, 180, 2, GOLD)
    d.r(x + 1, y + 14, 178, 23, dark)
    d.r(x + 1, y + 37, 178, 2, light)
    for (let i = 0; i < 6; i++) {
      const X = x + 9 + i * 28
      d.r(X - 2, y + 14, 25, 23, NIGHT)
      d.r(X, y + 16, 21, 19, '#b35248')
      d.r(X + 1, y + 16, 20, 17, '#f89850')
      d.r(X + 1, y + 16, 19, 12, '#ffcf78')
      d.r(X + 3, y + 17, 2, 10, IVORY)
      d.r(X + 6, y + 17, 1, 6, IVORY)
      d.r(X + 13, y + 16, 1, 18, dark)
      if (i === 2 || i === 4) d.poly('#803847', [X + 21, y + 16, X + 11, y + 16, X + 21, y + 28])
      if (i === 5) {
        d.oval(X + 10, y + 35, 7, 6, '#562c42')
        d.r(X + 8, y + 28, 5, 4, '#562c42')
      }
    }
    for (const X of [x + 22, x + 42, x + 132, x + 152]) wheel(d, X, y + 55, 10, t * 0.78)
    d.r(x + 20, y + 56, 24, 2, '#cb684e')
    d.r(x + 130, y + 56, 24, 2, '#cb684e')
    for (let i = 4; i < 179; i += 12) d.r(x + i, y + 41, 2, 2, light)
  }
  d.r(0, y - 1, 640, 7, NIGHT)
  d.r(0, y, 640, 2, '#ffce93')
  d.r(0, y + 2, 640, 3, light)
  d.r(0, y + 5, 640, 2, dark)
  for (let i = 0; i < 655; i += 14) d.r(i - wrap(round(t * speed(id)), 14), y + 2, 5, 2, dark)
  // Unclaimed rocks watch through the restaurant car.
  for (let i = 0; i < 4; i++)
    if (a.crew.owner(i) < 0) {
      const x = 143 + i * 28
      d.save()
      d.clip(x - 10, y + 16, 21, 19)
      rock(d, a.party[i].look, x, y + 37, t, 'wave', 1, 0.53)
      d.end()
    }
  pip(d, 517, 247, t, 'wave', 0.58)
}
export function prop(d: Ink, x: number, y: number, kind: number, t: number, direction = 1) {
  const c = cues[kind]
  d.save(x, y)
  if (kind === 0) {
    d.oval(0, 0, 20, 3, NIGHT)
    d.oval(0, -14, 15, 8, NIGHT)
    for (const i of [-1, 0, 1]) {
      const X = i * 10,
        Y = i ? -17 : -21
      d.oval(X, Y, 6, 6, NIGHT)
      d.oval(X, Y, 5, 5, '#e34b54')
      d.r(X - 3, Y - 3, 2, 2, '#ffb27d')
      d.r(X, Y - 8, 1, 4, '#754444')
      d.oval(X + 2, Y - 7, 2, 1, '#a1d858')
    }
    d.poly(NIGHT, [-18, -16, 18, -16, 13, 0, -13, 0])
    d.poly('#ad6041', [-15, -14, 15, -14, 12, -2, -12, -2])
    d.r(-16, -14, 32, 4, '#f1a34f')
    d.r(-14, -8, 28, 2, '#713435')
    for (let j = -1; j <= 1; j++) d.r(j * 8, -13, 2, 10, '#facc6a')
  } else if (kind === 1) {
    for (const i of [-1, 1]) {
      d.r(i * 19 - 1, -162, 3, 111, NIGHT)
      d.r(i * 19, -162, 1, 111, '#946370')
    }
    d.r(-26, -58, 53, 24, NIGHT)
    d.r(-24, -56, 49, 20, '#136568')
    for (let j = 0; j < 6; j++) d.line(-22 + j * 8, -38, -15 + j * 8, -52, '#249995', 4)
    d.r(-24, -38, 49, 3, c)
    d.r(-24, -56, 49, 1, IVORY)
    for (const i of [-1, 1]) d.r(i * 20, -53, 2, 2, c)
  } else {
    d.r(-1, -155, 3, 122, NIGHT)
    d.r(0, -155, 1, 122, ROSE)
    d.ring(0, -40, 4, 4, GOLD, 2)
    d.oval(0, -27, 14, 12, NIGHT)
    d.oval(0, -27, 12, 10, '#c74b59')
    d.r(-11, -26, 23, 9, '#e46858')
    d.oval(0, -13, 5, 5, NIGHT)
    d.oval(0, -13, 4, 4, GOLD)
    d.r(-16, -21, 33, 7, NIGHT)
    d.r(-14, -20, 29, 4, GOLD)
    d.r(-7, -34, 4, 7, '#ffbbbb')
    gleam(d, 13, -33, 2 + Math.sin(t * 0.21), IVORY)
  }
  const v = kind === 1 ? -74 : -52
  d.oval(0, v, 13, 13, NIGHT)
  d.oval(0, v, 11, 11, c)
  text(d, ['↑', '↓', '♪'][kind], 0, v - 7, NIGHT, 2, 'center')
  for (let i = 0; i < 3; i++) d.r(direction * (19 + i * 9), v - 1, 6 - i * 2, 2, c)
  d.end()
}

export function dashCard(d: Ink, a: App, id: number, x: number, y: number, w: number, h: number, t: number) {
  d.save(x, y)
  d.clip(0, 0, w, h)
  const zoom = Math.min(w / 385, h / 142)
  d.c.scale(zoom, zoom)
  d.c.translate((w / zoom - 640) / 2, h / zoom - 230)
  const tick = t % 300
  landscape(d, id, t)
  roof(d, a, id, t)
  const k = [0, id === 0 ? 0 : id === 2 ? 2 : 1, id >= 4 ? 2 : 0][Math.floor(tick / 100)]
  const dx = 529 - 4 * (tick % 100)
  prop(d, dx, 212, k, t)
  for (const [i, X] of [356, 284].entries()) {
    const u = clamp((X - dx + 60) / 125, 0, 1),
      on = u > 0 && u < 1
    const pose = on ? (['jump', 'roll', 'hit'] as Pose[])[k] : 'run'
    const dy = k === 0 ? Math.sin(u * Math.PI) * 58 : 0
    rock(d, a.party[i].look, X, 212 - dy, t, pose, 1, 1.12, true)
    if (on) gleam(d, X - 22, 201, 3)
  }
  d.end()
}

export function runRoof(d: Ink, a: App, m: Roof) {
  const move = a.opt.reduceMotion ? 0 : m.clock,
    id = m.id,
    time = m.ticks
  const direction = m.direction
  landscape(d, id, move)
  roof(d, a, id, move)
  for (const s of m.signs) {
    const x = signX(id, s, time)
    if (x < -40 || x > 680) continue
    prop(d, x, floor, s.kind, move, s.direction)
  }
  for (const [i, r] of m.riders.entries()) {
    if (!r.joined) continue
    const x = seatX(id, i),
      c = colors[i],
      age = m.clock - r.started
    const jumping = r.action === 0 && age < 34,
      ducking = r.action === 1 && age < 31,
      belling = r.action === 2 && age < 25
    const dy = jumping ? Math.round(((64 * 4 * age) / 34) * (1 - age / 34)) : 0
    const pose: Pose = jumping
      ? age < 17
        ? 'jump'
        : 'fall'
      : ducking
        ? 'roll'
        : belling
          ? 'hit'
          : r.action === 3 && age < 19
            ? 'ouch'
            : age >= 34 && age < 38 && r.action === 0
              ? 'land'
              : 'run'
    const next = m.upcoming(i)
    const now = next && arrival(next, i) - time <= early(a.opt.assist) && !next.queued[i]
    d.oval(x, floor, 22, 3, NIGHT)
    d.r(x - 23, floor + 1, 46, 3, now ? IVORY : c)
    d.r(x - 23, floor - 4, 2, 7, now ? IVORY : c)
    d.r(x + 21, floor - 4, 2, 7, now ? IVORY : c)
    if (now) d.halo(x, floor - 19, 38, c, 0.43)
    d.save(x, floor - dy, 1, ducking ? 0.78 : 1)
    rock(d, a.party[i].look, 0, 0, m.clock, pose, direction, 1.16, true)
    d.end()
    const person = a.crew.owner(i)
    const y = round(Math.min(floor - dy - 80, floor - 101))
    const cue = next && !next.queued[i] && arrival(next, i) - time <= 45
    // Let players watch their rock. A bright keycap is the same timing
    // window as the lower card. A new cue takes priority over an old stamp.
    if (cue) {
      const tone = cues[next.kind]
      plate(d, x - 27, y - 5, 54, 20, now ? tone : NIGHT, now ? IVORY : tone)
      const ink = now ? NIGHT : IVORY
      text(d, 'P' + (person + 1), x - 16, y + 1, ink, 1, 'center')
      fit(d, a.key(prompts[next.kind], person), x + 9, y, 31, now ? NIGHT : tone, 1.5, 'center')
    } else if (r.flash && r.action !== 3) label(d, r.stamp, x, y, c)
    else {
      plate(d, x - 16, y - 2, 32, 14, NIGHT, c)
      emblem(d, i, x - 9, y + 4, 4, c)
      text(d, 'P' + (person + 1), x + 5, y + 1, c, 1, 'center')
    }
    if (r.flash && r.action !== 3 && !a.opt.reduceMotion) {
      for (let j = 0; j < 7; j++) {
        const phase = j * 0.91,
          k = 26 - r.flash
        gleam(
          d,
          x + Math.cos(phase) * (10 + k * 0.7),
          floor - 11 - Math.sin(phase) * (11 + k) - k,
          1 + r.flash * 0.056,
          c,
        )
      }
    }
  }
  if (m.burst && !a.opt.reduceMotion) {
    for (let j = 0; j < 20; j++) {
      const u = 37 - m.burst,
        f = j * 0.314
      gleam(
        d,
        509 + Math.sin(f) * u * 1.6,
        110 + Math.cos(f) * u + u * 0.42,
        1 + m.burst * 0.045,
        j % 2 ? GOLD : MINT,
      )
    }
  }
  if (reverses(id) && ((time % 960 > 873 && time < 4 * 960) || (time % 960 < 43 && time > 60))) {
    const after = time % 960 < 43
    const next = after ? direction : -direction
    label(d, next > 0 ? 'Look right  →' : '←  Look left', 320, 51, GOLD)
  }
}
