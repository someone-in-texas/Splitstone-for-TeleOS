import { boat } from './purl.ts'
import { type Look, categories, paint, pipLook } from '../looks.ts'
import { edge, seeded } from '../util.ts'
import { Ink, NIGHT, IVORY, GOLD, ROSE, MINT, mix, gem, gleam, round } from './ink.ts'
export type Pose =
  | 'idle'
  | 'step'
  | 'run'
  | 'roll'
  | 'jump'
  | 'fall'
  | 'land'
  | 'brace'
  | 'hit'
  | 'cheer'
  | 'ouch'
  | 'pound'
  | 'sleep'
  | 'wave'
// Width at each scanline from the crown to the sole. Paired outlines give the
// geode, boulder and shard their offset centers. The foot socket stays at 0,0.
const shapes = [
  [5, 8, 10, 11, 12, 12, 13, 13, 14, 14, 14, 14, 14, 14, 13, 13, 12, 11, 9, 6],
  [8, 11, 13, 15, 16, 16, 17, 17, 17, 16, 15, 13, 10, 6],
  [6, 9, 10, 10, 10, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 9, 6],
  [2, 4, 5, 6, 7, 7, 8, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15, 14, 13, 10],
  [5, 8, 9, 11, 12, 12, 13, 14, 14, 14, 14, 14, 14, 14, 14, 13, 13, 12, 11, 9, 7],
  [9, 11, 12, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 13, 12, 11, 9],
  [4, 7, 8, 9, 11, 12, 12, 13, 13, 14, 14, 14, 14, 15, 15, 15, 15, 14, 13, 12, 10, 8],
  [4, 6, 7, 7, 6, 4, 6, 8, 10, 10, 9, 8, 6, 9, 11, 13, 14, 14, 14, 14, 14, 14, 14, 13, 12, 10, 7],
]
const dark = '#15142d',
  white = '#fff9e3',
  pink = '#ff7583',
  brass = '#ed9254'
const cache = new Map<string, Ink>()
const bodies = new Map<string, Ink>()
// JSON members may arrive in any order when a file is imported.
const keys = (l: Look) => categories.map((k) => l[k]).join('.')
export function crown(l: Look) {
  return -shapes[l.shape].length - 2
}
// Upper bound for a standing portrait, including outline, feather and
// moving parts. Only decoration uses this. Hit boxes never depend on a look.
export function headroom(l: Look) {
  const crownSize = !l.hat ? 15 : [4, 6, 12, 14, 20, 21, 23, 24, 25, 26, 27, 28, 29].includes(l.hat) ? 23 : 20
  return crownSize - crown(l)
}
export function portraitScale(look: Look, height: number, scale = 1) {
  return Math.min(scale, height / headroom(look))
}
function body(l: Look) {
  const key = [l.shape, l.mineral, l.base, l.vein, l.crystal, l.chip].join(',')
  const saved = bodies.get(key)
  if (saved) return saved
  const a = paint[l.base],
    v = paint[l.vein],
    k = paint[l.crystal],
    row = shapes[l.shape],
    r = seeded(9972 + l.shape)
  const b = new Ink(40, row.length + 2),
    last = row.length - 1
  for (let i = 0; i <= last; i++) {
    const off = l.shape === 6 ? Math.max(-5, round(-6 + i * 0.42)) : l.shape === 3 ? round(4 - i * 0.2) : 0
    let left = off - row[i],
      right = off + row[i]
    if (l.chip === 1 && i > 1 && i < 5) right -= 3
    if (l.chip === 5 && i > last - 7) left += Math.max(0, 3 - (last - i))
    b.r(19 + left, i, right - left + 3, 3, dark)
  }
  for (let i = 0; i <= last; i++) {
    const off = l.shape === 6 ? Math.max(-5, round(-6 + i * 0.42)) : l.shape === 3 ? round(4 - i * 0.2) : 0
    let left = off - row[i],
      right = off + row[i]
    if (l.chip === 1 && i > 1 && i < 5) right -= 3
    if (l.chip === 5 && i > last - 7) left += Math.max(0, 3 - (last - i))
    for (let j = left; j <= right; j++) {
      let c = a
      const q = i + Math.round(Math.sin(j / 4) * 1.6) + Math.floor(j / 4),
        u = j - off,
        y = i / last
      const radial = Math.hypot(u * 0.8, i - 11),
        rand = r()
      switch (l.mineral) {
        case 0:
          if (q % 7 === 0 || q % 7 === 2) c = mix(a, v, 0.66)
          if (q % 7 === 1) c = mix(v, white, 0.3)
          break
        case 1:
          if (rand < 0.24) c = rand < 0.07 ? mix(a, dark, 0.5) : mix(v, a, 0.5)
          break
        case 2:
          c = mix(a, '#141127', 0.7)
          if ((i + u * 2 + 40) % 23 < 3) c = mix(a, v, 0.3)
          break
        case 3:
          c = mix(a, '#107565', 0.35)
          if (Math.floor(Math.hypot(u + 7, i - 4)) % 4 < 2) c = mix(v, '#198b72', 0.55)
          break
        case 4:
          c = mix(a, white, (u + i * 2 + 50) % 16 < 4 ? 0.36 : 0.18)
          break
        case 5:
          if (rand < 0.14) c = rand < 0.07 ? GOLD : '#fff2a1'
          break
        case 6:
          if (Math.abs(radial - 8) < 0.6 || (u < 0 && Math.abs(Math.hypot(u + 6, i - 6) - 3) < 0.8))
            c = mix(v, a, 0.18)
          break
        case 7:
          if ((u + 40 + i * 2) % 9 < 3) c = mix(a, v, 0.45)
          break
        case 8:
          if (Math.round(i * 1.7 + j + Math.sin(i) * 2) % 12 === 0) c = v
          break
        case 9:
          if (i % 5 <= 1) c = mix(a, v, 0.47)
          if (rand < 0.05) c = IVORY
          break
        case 10:
          c = mix(a, dark, 0.35)
          if ((u + 40 + Math.floor(i / 3) * 2) % 13 === 0) c = rand < 0.5 ? GOLD : ROSE
          break
        case 11:
          if ((i + Math.floor(j * 0.45) + 40) % 5 < 2) c = mix(a, v, 0.5)
      }
      if (l.shape === 4 && i < 8 && Math.abs(u + 2) < 6 - i * 0.6)
        c = rand < 0.33 ? mix(k, white, 0.5) : mix(k, dark, 0.18)
      if (l.shape === 7 && (i === 5 || i === 12)) c = dark
      const facet = (j > right - 4 && y > 0.3) || (y > 0.73 && j + i > 12)
      if (facet) c = mix(c, '#322258', 0.33)
      if (y > 0.84 || (j === right && y > 0.2)) c = mix(c, '#231741', 0.48)
      if (((i < 3 && u < 6) || (j - left < 3 && i < last * 0.6)) && !facet) c = mix(c, white, 0.35)
      if (i === 0 || (j === left && y < 0.58)) c = mix(c, white, 0.55)
      if (j === right && y < 0.45) c = mix(c, k, 0.65)
      b.dot(20 + j, i + 1, c)
    }
  }
  b.save(20, 1)
  if (l.chip === 2 || l.chip === 3) b.path(mix(a, NIGHT, 0.58), [1, 0, -1, 3, 2, 4, 0, 6])
  if (l.chip === 3) b.path(mix(a, NIGHT, 0.65), [-2, 3, -5, 3, -6, 5])
  if (l.chip === 4) {
    b.oval(6, 5, 2, 2, mix(a, white, 0.4))
    b.oval(6, 4, 2, 1, mix(a, dark, 0.42))
  }
  if (l.mineral === 7 || l.shape === 4) {
    gem(b, -5, 4, 2, 6, k, -1)
    gem(b, -2, 4, 2, 5, k, 1)
  }
  b.end()
  if (bodies.size > 120) bodies.clear()
  bodies.set(key, b)
  return b
}
function face(d: Ink, l: Look, blink: boolean, pose: Pose) {
  const happy = pose === 'cheer' || pose === 'wave',
    strain = pose === 'brace' || pose === 'pound' || pose === 'hit'
  const a = paint[l.base],
    light = mix(a, white, 0.45),
    c = mix(a, pink, 0.78)
  for (const i of [-1, 1]) {
    const x = i * 5
    if (l.cheeks === 0) d.oval(i * 8, 3, 2, 1, c)
    if (l.cheeks === 2) {
      d.dot(i * 7, 3, dark)
      d.dot(i * 9, 2, dark)
      d.dot(i * 9, 4, dark)
    }
    if (l.cheeks === 3) {
      d.line(i * 7, 4, i * 9, 2, GOLD)
      d.line(i * 7, 3, i * 9, 1, pink)
    }
    if (l.cheeks === 4) d.r(i * 7 - 1, 3, 2, 1, mix(a, dark, 0.48))
    if (l.cheeks === 5) gleam(d, i * 8, 3, 1, GOLD)
    if (l.cheeks === 6) {
      d.r(i * 9 - 2, 3, 5, 1, dark)
      d.line(i * 8, 5, i * 11, 6, dark)
    }
    if (l.brows || strain) {
      const B = strain ? 4 : l.brows
      d.line(
        x - i * 2,
        -4 + (B === 4 ? 1 : 0),
        x + i * 2,
        -4 + (B === 1 ? 1 : B === 4 ? -1 : B === 5 ? i : 0),
        dark,
        B === 3 ? 2 : 1,
      )
    }
    if (blink || pose === 'sleep' || (l.eyes === 9 && i === -1)) {
      d.r(x - 2, 0, 5, 1, dark)
      d.r(x - 2, 1, 4, 1, light)
    } else if (happy || l.eyes === 6 || pose === 'ouch') {
      if (pose === 'ouch') {
        d.path(dark, [x + 2 * i, -2, x - i, 0, x + 2 * i, 2], 2)
      } else {
        d.path(light, [x - 2, 1, x, -1, x + 2, 1], 2)
        d.path(dark, [x - 2, 0, x, -2, x + 2, 0], 2)
      }
    } else {
      const big = l.eyes === 5 || l.eyes === 11 || (l.eyes === 4 && i === 1)
      const rx = big ? 3 : l.eyes === 1 ? 1 : 2,
        ry = l.eyes === 2 || l.eyes === 8 ? 1 : l.eyes === 1 ? 2 : 3
      d.oval(x, 0, rx + 1, ry + 1, mix(a, white, 0.63))
      d.oval(x, 0, rx, ry, dark)
      if (l.eyes === 8 || l.eyes === 2) d.r(x - 2, -1, 5, 1, a)
      if (l.eyes === 10) gleam(d, x, 0, 1, GOLD)
      else if (l.eyes !== 7) d.r(x - (rx > 1 ? 1 : 0), ry > 2 ? -2 : 0, big ? 2 : 1, ry > 2 ? 2 : 1, white)
      if (l.eyes === 3 || big) d.dot(x + 1, 1, '#85d9f7')
    }
    if (l.extra === 1 || (l.extra === 5 && i === 1) || l.extra === 7) {
      d.ring(x, 0, 4, l.extra === 7 ? 3 : 4, l.extra === 5 ? GOLD : dark)
      d.line(x - 4, 0, x - 2, -3, IVORY)
    }
    if (l.extra === 3) {
      d.oval(x, 0, 4, 3, dark)
      d.r(x - 5, -3, 11, 2, dark)
      d.line(x - 2, 1, x + 1, -2, '#5872a1')
    }
  }
  if ([1, 3, 7].includes(l.extra)) d.r(-1, -1, 3, 1, dark)
  if (l.extra === 4) {
    d.oval(0, 6, 7, 4, '#704354')
    d.oval(0, 8, 4, 3, '#704354')
    d.r(-3, 5, 7, 1, '#b87964')
  }
  switch (happy ? 9 : pose === 'ouch' || pose === 'fall' ? 2 : strain ? 7 : pose === 'sleep' ? 1 : l.mouth) {
    case 0:
      d.r(-1, 4, 3, 1, dark)
      d.dot(-2, 3, dark)
      d.dot(2, 3, dark)
      break
    case 1:
      d.r(-1, 3, 2, 1, dark)
      break
    case 2:
      d.oval(0, 4, 1, 1, dark)
      break
    case 3:
      d.oval(0, 4, 3, 1, dark)
      d.r(-2, 3, 5, 1, white)
      break
    case 4:
      d.r(-2, 3, 5, 2, dark)
      d.r(-1, 3, 2, 2, white)
      break
    case 5:
      d.path(dark, [-3, 3, -2, 4, -1, 4, 0, 3, 1, 4, 2, 4, 3, 3])
      break
    case 6:
      d.r(-1, 4, 4, 1, dark)
      d.dot(3, 3, dark)
      break
    case 7:
      d.r(-2, 4, 5, 1, dark)
      break
    case 8:
      d.oval(0, 4, 2, 2, dark)
      d.dot(0, 5, pink)
      break
    case 9:
      d.oval(0, 4, 3, 2, dark)
      d.r(-2, 2, 5, 1, dark)
      d.r(-1, 5, 3, 1, pink)
  }
  if (l.extra === 2 || l.extra === 6)
    for (const i of [-1, 1]) {
      d.oval(3 * i, 3, 3, 1, '#4e3040')
      if (l.extra === 6) d.path('#4e3040', [4 * i, 3, 7 * i, 4, 9 * i, 2], 2)
    }
}
export function hat(d: Ink, l: Look, t: number) {
  const a = paint[l.fabric],
    b = mix(a, dark, 0.48),
    c = mix(a, white, 0.42),
    bob = round(Math.sin((t * Math.PI) / 2) * 2)
  function brim(x: number, y: number, w: number, col: string, h = 2) {
    d.r(x - 1, y - 1, w + 2, h + 2, dark)
    d.r(x, y, w, h, col)
    d.r(x, y, w, 1, mix(col, white, 0.35))
  }
  function dome(w: number, h: number, col: string) {
    d.oval(0, 0, w + 1, h + 1, dark)
    d.oval(0, 0, w, h, col)
    d.oval(-2, -1, w - 3, h - 2, mix(col, white, 0.19))
    brim(-w - 1, -1, w * 2 + 3, col)
  }
  function feather(x: number, y: number) {
    d.line(x, y, x + 7 + bob, y - 8, dark, 2)
    d.oval(x + 6 + bob, y - 6, 2, 4, ROSE)
    d.line(x + 2, y - 2, x + 8 + bob, y - 9, IVORY)
  }
  switch (l.hat) {
    case 1:
      dome(10, 7, '#eda243')
      d.r(-1, -6, 3, 6, '#ffd779')
      brim(-11, -2, 23, '#70414a')
      d.oval(1, -3, 5, 5, dark)
      d.oval(1, -3, 4, 4, brass)
      d.oval(1, -3, 3, 3, '#fff48b')
      d.r(-1, -5, 4, 3, white)
      break
    case 2:
      d.oval(0, -1, 14, 4, dark)
      d.oval(0, 0, 13, 2, '#fff2c2')
      d.oval(-2, -4, 10, 7, dark)
      d.oval(-2, -4, 9, 6, a)
      d.oval(0, -3, 13, 3, a)
      d.oval(-6, -6, 3, 2, white)
      d.oval(3, -4, 2, 2, white)
      d.oval(9, -2, 2, 1, white)
      d.r(-12, 0, 24, 1, b)
      break
    case 3:
      d.poly(dark, [-10, 0, -4, -10, 5, -8, 10, 1])
      d.poly(a, [-8, 0, -4, -9, 4, -7, 8, 1])
      brim(-11, 0, 24, b)
      d.r(-8, -3, 16, 2, brass)
      feather(5, -2)
      break
    case 4:
      brim(-9, -4, 19, '#97705d', 5)
      d.oval(-1, -5, 7, 6, dark)
      d.oval(-1, -5, 6, 5, '#708adc')
      d.r(-1, -10, 3, 6, NIGHT)
      brim(-10, -5, 20, GOLD, 1)
      d.line(0, -8, 9, -14, dark, 5)
      d.line(1, -8, 10, -14, GOLD, 3)
      d.r(9, -15, 4, 6, dark)
      d.r(10, -14, 2, 4, MINT)
      d.r(-6, -3, 4, 3, NIGHT)
      d.dot(-4, -2, GOLD)
      break
    case 5:
      brim(-8, -12, 17, '#302649', 12)
      d.r(-6, -10, 3, 9, '#493c6c')
      brim(-11, 0, 23, '#3b2d56')
      d.r(-8, -4, 17, 3, a)
      d.r(-8, -4, 17, 1, c)
      d.r(1, -4, 3, 3, GOLD)
      feather(6, -4)
      break
    case 6:
      dome(10, 8, b)
      for (let x = -8; x <= 8; x += 4) d.r(x, -4, 2, 5, a)
      brim(-11, -1, 23, a, 3)
      d.oval(0, -9 + bob, 3, 3, IVORY)
      break
    case 7:
      d.line(0, 1, bob, -7, '#317065', 2)
      d.oval(-3 + bob, -7, 4, 2, '#5fc15e')
      d.oval(4 + bob, -9, 4, 2, '#94de64')
      d.line(0, -6, 7 + bob, -10, '#e1f786')
      break
    case 8:
      dome(9, 6, a)
      d.poly(b, [-10, -3, 10, -3, 15, 3, -15, 3])
      brim(-14, 1, 29, a)
      d.r(-7, -3, 16, 1, IVORY)
      break
    case 9:
      d.poly(brass, [-9, 2, -10, -9, -4, -4, 0, -11, 5, -4, 10, -9, 9, 2])
      d.path(GOLD, [-9, -8, -4, -3, 0, -10, 5, -3, 10, -8], 2)
      brim(-9, 0, 19, GOLD)
      d.oval(0, -3, 2, 2, a)
      break
    case 10:
      brim(-8, -8, 17, '#a7563e', 9)
      d.oval(0, -8, 2, 1, '#68314b')
      d.r(-9, -3, 19, 2, b)
      brim(-13, 0, 27, '#bf6d44')
      d.oval(-12, -1, 3, 2, '#dd8b54')
      d.oval(12, -1, 3, 2, '#dd8b54')
      break
    case 11:
      d.poly(a, [-10, 0, -3, -11, 6, -11, 12, -4, 4, -6, 10, 2])
      d.line(-5, -7, 6, -7, c, 2)
      d.oval(12, -3 + bob, 3, 3, white)
      brim(-10, 0, 21, IVORY)
      break
    case 12:
      brim(-8, -7, 17, IVORY, 8)
      for (let j = -6; j <= 6; j += 6) d.oval(j, -9 + (j ? 0 : -3), 5, 5, white)
      d.r(-8, -2, 17, 1, '#b0ccdf')
      break
    case 13:
      dome(10, 7, a)
      brim(1, 0, 15, b)
      d.r(-3, -6, 5, 4, white)
      d.dot(-1, -4, a)
      break
    case 14:
      brim(-9, -2, 19, '#d6a166', 4)
      for (let j = -1; j <= 1; j++) d.oval(j * 5, j ? -5 : -10, 5, 5, [pink, IVORY, MINT][j + 1])
      d.oval(1, -15, 2, 2, '#ee4762')
      break
    case 15:
      brim(-11, -6, 23, b, 7)
      brim(-12, -7, 25, a, 3)
      brim(-7, 0, 19, dark)
      d.r(-10, -3, 21, 1, GOLD)
      d.oval(0, -4, 2, 2, GOLD)
      break
    case 16:
      dome(9, 6, a)
      d.r(-1, -10, 3, 5, GOLD)
      d.oval(bob * 2, -10, bob ? 6 : 11, 1, MINT)
      d.oval(0, -10, 2, 2, ROSE)
      break
    case 17:
      dome(10, 7, b)
      for (const i of [-1, 1]) d.oval(i * 10, 4, 3, 6, c)
      brim(-8, -3, 17, a, 5)
      break
    case 18:
      d.oval(-2, -3, 12, 5, dark)
      d.oval(-2, -3, 11, 4, a)
      d.r(-4, -10, 2, 4, b)
      brim(-8, 0, 17, b)
      break
    case 19:
      d.ring(6, -5, 4, 3, IVORY, 2)
      brim(-6, -9, 13, IVORY, 8)
      d.oval(0, -8, 5, 1, '#a56354')
      d.r(-5, -4, 11, 2, a)
      brim(-8, 0, 17, white, 1)
      break
    case 20: {
      brim(-12, 0, 25, '#55cbde')
      d.oval(-2, -4, 9, 5, dark)
      d.oval(-2, -4, 8, 4, GOLD)
      d.oval(-3, -4, 5, 2, '#ef8d45')
      d.oval(4, -9 + bob, 6, 6, dark)
      d.oval(4, -9 + bob, 5, 5, '#ffe466')
      d.r(6, -11 + bob, 2, 3, NIGHT)
      d.r(9, -9 + bob, 4, 2, '#f3733c')
      d.r(-7, -13, 2, 4, IVORY)
      d.r(-8, -12, 4, 2, IVORY)
      break
    }
    case 21: {
      for (let i = -2; i <= 2; i++) {
        const y = -14 + 4 * Math.abs(i),
          x = 4 * i - 2
        brim(x, y, 4, i % 2 ? brass : GOLD, -y)
        d.r(x + 1, y + 2, 2, 2, dark)
        d.r(x, y + 6, 1, -y - 5, IVORY)
      }
      brim(-11, -2, 23, '#b6514b', 4)
      for (let j = -3; j <= 3; j++) d.r(j * 3, -1, 2, 3, IVORY)
      break
    }
    case 22: {
      brim(-8, -7, 17, IVORY, 9)
      d.path(brass, [-8, -7, 0, -2, 8, -7])
      for (const i of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const x = i * (12 - j),
            y = -7 + 3 * j + bob
          d.oval(x, y, 4 - j, 2, dark)
          d.oval(x, y, 3 - j, 1, j === 1 ? '#96bdf9' : white)
        }
      d.oval(0, -2, 2, 2, '#d64b60')
      d.dot(-1, -3, pink)
      break
    }
    case 23: {
      brim(-10, -7, 21, '#bd4544', 6)
      brim(-11, -12, 10, '#dc5651', 8)
      d.r(-9, -10, 6, 5, '#8dfcf0')
      d.r(-7, -10, 1, 5, dark)
      brim(4, -12, 4, dark, 6)
      brim(3, -13, 6, brass)
      brim(-12, -1, 25, brass)
      d.oval(10, -5, 2, 2, GOLD)
      for (const x of [-6, 5]) {
        d.oval(x, 0, 3, 3, dark)
        d.oval(x, 0, 1, 1, IVORY)
      }
      d.line(-6, 0, 5, 0, '#d3925f')
      d.oval(7 + bob, -16, 2, 1, IVORY)
      break
    }
    case 24: {
      for (const i of [-1, 1]) {
        d.line(0, -6, 6 * i, -14, brass)
        d.oval(6 * i, -14, 1, 1, IVORY)
        d.oval(8 * i, -8 + bob, 6, 5, dark)
        d.oval(8 * i, -8 + bob, 5, 4, '#9682f6')
        d.oval(9 * i, -9 + bob, 2, 2, MINT)
        d.oval(6 * i, -3, 5, 3, '#645abe')
        d.r(6 * i, -4, 2, 2, IVORY)
      }
      d.oval(0, -5, 3, 6, dark)
      d.oval(0, -6, 2, 5, '#ffe7a4')
      brim(-9, 0, 19, b)
      break
    }
    case 25: {
      d.oval(0, -7, 9, 9, dark)
      d.oval(0, -7, 8, 8, '#86eaff')
      d.oval(1, -7, 7, 7, '#5766a7')
      d.poly(IVORY, [-7, -3, -2, -10, 1, -6, 3, -8, 7, -3])
      d.oval(0, -2, 8, 2, white)
      for (let i = -1; i <= 1; i++) d.r(4 * i, -13 + ((t + 3 * i + 4) % 4), 1, 1, white)
      d.line(-6, -11, -3, -14, white)
      brim(-10, -1, 21, brass, 3)
      d.r(-6, 0, 13, 1, GOLD)
      break
    }
    case 26: {
      brim(-8, -9, 17, '#433256', 11)
      brim(-11, 0, 23, dark)
      for (const i of [-1, 1]) {
        d.oval(11 * i, -3, 3, 5, brass)
        d.r(11 * i - 1, -6, 3, 6, GOLD)
      }
      d.path(GOLD, [-3, -5, -3, -13, 4, -15, 4, -6], 2)
      d.oval(-5, -4, 3, 2, GOLD)
      d.oval(2, -6, 3, 2, GOLD)
      gleam(d, 10, -13, 2 + bob, IVORY)
      break
    }
    case 27: {
      brim(-11, -1, 23, '#478d78')
      for (const i of [-1, 1]) {
        d.poly(dark, [0, -3, i * 16, -10, i * 11, 0, 0, 2])
        d.poly('#419e76', [0, -3, i * 14, -9, i * 10, -1, 0, 1])
        d.line(0, -2, i * 12, -7, MINT)
      }
      d.oval(0, -6, 7, 6, dark)
      d.poly(dark, [-6, -8, 0, -17, 6, -8])
      d.poly('#5ddcef', [-5, -7, 0, -15, 5, -7])
      d.oval(0, -6, 6, 5, '#52cce4')
      d.oval(1, -5, 4, 3, '#386fba')
      d.r(-3, -9, 2, 4, white)
      gleam(d, 3, -5 + bob, 1, IVORY)
      break
    }
    case 28: {
      d.poly(dark, [-12, -3, -11, -10, -2, -15, 9, -12, 13, -5, 11, 0, -10, 1])
      d.poly('#208584', [-11, -4, -10, -10, -2, -13, 9, -11, 11, -5, 10, 0, -9, 0])
      d.line(-8, -10, -1, -12, MINT)
      brim(-11, -5, 23, '#1b3653', 4)
      brim(-4, -2, 20, '#4fc3a8')
      d.r(-2, -11, 9, 7, brass)
      d.r(-2, -11, 9, 6, GOLD)
      d.path(dark, [-2, -10, 2, -7, 6, -10])
      break
    }
    case 29: {
      boat(d, 0, 1, a)
      break
    }
  }
}
function clothing(d: Ink, l: Look, w: number, t: number) {
  const a = paint[l.fabric],
    b = mix(a, dark, 0.5),
    c = mix(a, white, 0.5)
  const line = (y: number, h: number, col: string) => {
    d.r(-w, y, w * 2 + 1, h + 1, dark)
    d.r(-w + 1, y, w * 2 - 1, h, col)
  }
  switch (l.outfit) {
    case 1:
      d.r(-w - 4, -4, 9, 5, b)
      d.r(-w - 7, -4 + (t % 2), 7, 3, a)
      line(-3, 4, a)
      d.r(-w + 2, -3, w * 2 - 3, 1, c)
      d.r(-9, -1, 4, 5, b)
      d.r(-8, 0, 2, 3, a)
      break
    case 2:
      line(-4, 6, a)
      for (const i of [-1, 1]) {
        d.r(i * 6 - 1, -5, 3, 6, GOLD)
        d.r(i * 6 - 1, -4, 3, 1, white)
      }
      d.r(0, -4, 1, 6, b)
      break
    case 3:
      line(-5, 7, a)
      d.r(0, -5, 2, 7, b)
      d.r(-w + 2, -4, w * 2 - 4, 2, c)
      d.dot(0, 0, GOLD)
      break
    case 4:
    case 13:
      line(-4, 6, l.outfit === 4 ? '#24213d' : a)
      d.poly(IVORY, [-6, -4, 7, -4, 1, 2])
      d.r(-4, -4, 9, 2, l.outfit === 4 ? a : b)
      d.r(-1, -4, 3, 3, GOLD)
      break
    case 5:
      line(-4, 6, '#34539c')
      d.path(white, [-w + 1, -4, 0, 0, w - 1, -4])
      d.r(-1, -3, 3, 5, pink)
      break
    case 6:
      line(-2, 4, '#5160b6')
      for (const i of [-1, 1]) {
        d.r(i * 7 - 1, -6, 3, 6, '#5160b6')
        d.r(i * 7 - 1, -2, 2, 2, GOLD)
      }
      break
    case 7:
      d.poly(a, [-w, -4, w, -4, w + 3, 0, 1, 4, -w - 3, 0])
      d.path(IVORY, [-w, -3, 0, 2, w, -3])
      break
    case 8:
      d.poly(b, [-w, -5, w, -5, w + 2, 1, -w - 5, 3])
      line(-4, 2, a)
      d.oval(0, -3, 2, 2, GOLD)
      break
    case 9:
      line(-4, 6, a)
      for (let x = -w + 3; x < w; x += 4) d.r(x, -3, 2, 4, c)
      break
    case 10:
      for (let i = -3; i <= 3; i++) d.oval(i * 3, -Math.abs(i) - 1, 1, 1, white)
      break
    case 11:
      line(-5, 7, b)
      d.poly(a, [-w, -6, -2, 1, 4, 1, w, -6])
      d.r(0, -3, 1, 5, dark)
      d.dot(1, 0, GOLD)
      break
    case 12:
      line(-4, 5, b)
      d.r(-w + 1, -3, w * 2 - 2, 2, IVORY)
      d.r(-5, -4, 10, 5, a)
      d.r(1, -2, 2, 1, ROSE)
      break
    case 14:
      for (const i of [-1, 1]) d.oval(3 * i, -2, 3, 2, b)
      d.r(-1, -3, 3, 3, a)
      break
    case 15:
      line(-4, 3, a)
      d.poly(b, [-w, -2, 1, 3, w, -2])
  }
}
function gear(d: Ink, l: Look, top: number) {
  const a = paint[l.fabric]
  switch (l.accessory) {
    case 2:
      for (const i of [-1, 1]) {
        d.oval(i * 5, top, 5, 4, dark)
        d.oval(i * 5, top, 4, 3, brass)
        d.oval(i * 5, top, 3, 2, '#4d7393')
        d.r(i * 5 - 2, top - 1, 3, 1, white)
      }
      break
    case 3:
      d.line(9, top + 4, -11, -1, '#985040', 2)
      d.r(-15, -6, 8, 9, '#723d40')
      d.r(-14, -5, 7, 5, brass)
      d.dot(-11, -1, GOLD)
      break
    case 5:
      for (const i of [-1, 1]) {
        d.oval(i * 13, top + 10, 3, 6, dark)
        d.oval(i * 14, top + 9, 2, 4, a)
      }
      break
    case 6:
      for (let j = 0; j < 5; j++)
        d.oval(-9 + 3 * Math.cos(j * 1.26), top + 1 + 3 * Math.sin(j * 1.26), 2, 2, pink)
      d.oval(-9, top + 1, 2, 2, GOLD)
      break
    case 7:
      d.oval(-11, -4, 4, 4, '#f6a388')
      for (let x = -3; x < 4; x += 2) d.line(-11, -1, -11 + x, -6, IVORY)
      break
    case 8:
      d.line(-14, -1, -10, -11, dark, 5)
      d.line(-13, -1, -9, -11, brass, 3)
      d.r(-10, -11, 5, 3, GOLD)
      break
    case 9:
      d.oval(-12, top + 1, 4, 3, a)
      d.oval(-7, top - 2, 3, 4, a)
      d.oval(-9, top, 2, 2, IVORY)
      break
    case 10:
      d.oval(-10, top + 1, 5, 2, '#64ce74')
      d.line(-14, top + 1, -7, top + 2, '#337463')
      break
    case 11:
      d.line(-13, -6, -10, -16, brass, 2)
      d.r(-10, -17, 3, 3, pink)
      break
    case 13:
      d.ring(-11, -7, 2, 2, GOLD)
      d.r(-12, -5, 2, 7, GOLD)
      d.r(-12, 0, 4, 2, GOLD)
      break
    case 14:
      if (!l.hat) {
        d.oval(-10, top - 2, 2, 5, pink)
        d.line(-7, top + 3, -11, top - 7, GOLD)
      }
      break
  }
}
function frame(l: Look, pose: Pose, n: number, blink: boolean, bare: boolean, outline: boolean) {
  const key = keys(l) + pose + n + Number(blink) + Number(bare) + Number(outline)
  let b = cache.get(key)
  if (b) return b
  b = new Ink(54, 60)
  b.save(27, 54)
  const run = pose === 'step' || pose === 'run',
    fly = pose === 'jump' || pose === 'fall',
    roll = pose === 'roll' || pose === 'pound',
    squash = pose === 'land' || pose === 'brace' || roll
  const top = crown(l),
    foot = pose === 'brace' || pose === 'land' ? 2 : 4,
    offset = run ? [0, -2, 0, -1][n] : pose === 'idle' && n === 2 ? -1 : 0
  const a = paint[l.base],
    shade = mix(a, NIGHT, 0.32),
    shine = mix(a, white, 0.4)
  if (!roll)
    for (const i of [-1, 1]) {
      const x = i * (run ? [8, 4, 8, 5][n] : 6),
        y = fly ? (i === 1 ? -2 : -4) : run && i === (n === 0 || n === 1 ? -1 : 1) ? -4 : -2
      b.oval(x, y, 4, 3, dark)
      b.oval(x, y, 3, 2, shade)
      b.r(x - 1, y - 1, 4, 2, a)
      b.r(x, y - 2, 3, 1, shine)
    }
  b.save(run ? 1 : 0, -foot + offset)
  if (l.accessory === 1) {
    b.oval(-12, top + 12, 5, 7, dark)
    b.oval(-12, top + 12, 4, 6, '#aa5342')
    b.r(-16, top + 11, 7, 2, GOLD)
    b.r(-17, top + 5, 8, 4, '#7baf89')
  }
  if (l.accessory === 4)
    for (const i of [-1, 1]) {
      b.oval(14 * i, -8, 5, 3, white)
      b.oval(17 * i, -11 + (n % 2), 4, 3, IVORY)
    }
  if (l.accessory === 12) {
    b.r(-14, top - 8, 2, 22, brass)
    b.r(-21, top - 8, 8, 5, paint[l.fabric])
    b.dot(-18, top - 6, white)
  }
  if (roll) {
    b.ring(0, -10, 15, 12, shade, 2)
    b.path(IVORY, [-11, 0, -14, -3, -15, -7])
  }
  b.blit(body(l), -20, top - 1)
  const eyeY = Math.min(-8, round(top * 0.45)),
    sy = l.shape === 7 ? -8 : eyeY
  b.save(run ? 2 : 1, sy)
  face(b, l, blink, pose)
  b.end()
  b.save(0, 1)
  clothing(b, l, [12, 15, 10, 14, 12, 12, 13, 12][l.shape], n)
  b.end()
  if (!bare) {
    b.save(l.shape === 6 ? -3 : l.shape === 3 ? 3 : 0, top + (squash ? 1 : 0))
    hat(b, l, pose === 'land' ? 3 : n)
    b.end()
  }
  gear(b, l, top)
  for (const i of [-1, 1]) {
    const raised = pose === 'cheer' || (pose === 'wave' && i === 1) || pose === 'jump'
    const x = i * ((l.shape === 2 ? 10 : 13) + (pose === 'hit' && i === 1 ? 6 : 0)),
      y = raised ? sy - 4 - (n % 2) : pose === 'hit' && i === 1 ? -9 : run ? -5 + i * (n % 2 ? 2 : -2) : -4
    if (roll) continue
    b.oval(x, y, 3, 3, dark)
    b.oval(x, y, 2, 2, shade)
    b.oval(x, y - 1, 2, 1, a)
    b.dot(x - 1, y - 2, shine)
  }
  if (roll) {
    const x = Math.cos((n * Math.PI) / 2),
      y = Math.sin((n * Math.PI) / 2)
    b.line(x * 14, y * 14 - 10, x * 12 - y * 5, y * 12 - 10 + x * 5, IVORY, 2)
  }
  b.end()
  b.end()
  if (outline) {
    const mask = new Ink(b.w, b.h),
      edged = new Ink(b.w, b.h)
    mask.blit(b, 0, 0)
    mask.c.globalCompositeOperation = 'source-in'
    mask.r(0, 0, b.w, b.h, IVORY)
    for (const [x, y] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ])
      edged.blit(mask, x, y)
    edged.blit(b, 0, 0)
    b = edged
  }
  if (cache.size > 640) cache.clear()
  cache.set(key, b)
  return b
}
export function rock(
  d: Ink,
  l: Look,
  x: number,
  y: number,
  t = 0,
  pose: Pose = 'idle',
  dir = 1,
  scale = 1,
  outline = false,
  bare = false,
) {
  const n = Math.floor(t / (pose === 'idle' ? 23 : pose === 'roll' ? 3 : 6)) % 4,
    blink = pose === 'idle' && t % 179 >= 172
  const sprite = frame(l, pose, n, blink, bare, outline || l.base === 10 || l.base === 5)
  d.save(x, y, dir * scale, scale)
  const squeeze = pose === 'roll' || pose === 'land' || pose === 'pound' || pose === 'brace'
  const h = pose === 'roll' ? 47 : squeeze ? 49 : pose === 'jump' || pose === 'fall' ? 63 : 60
  const w = squeeze ? 58 : 54
  d.blit(sprite, -w / 2, 6 - h, w, h)
  d.end()
}
export function pip(d: Ink, x: number, y: number, t: number, pose: Pose = 'idle', size = 1) {
  d.halo(x, y - 7, 30, '#ffca45', 0.72)
  rock(d, pipLook, x, y, t, pose, 1, size * 0.74, true)
  gleam(d, x + 8, y - 17, edge(t, 16) ? 2 : 1, '#fff6a1')
}
