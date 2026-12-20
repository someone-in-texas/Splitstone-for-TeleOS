import { clamp, seeded, wrap } from '../util.ts'
import { Ink, NIGHT, IVORY, GOLD, round } from './ink.ts'
export function pine(d: Ink, x: number, y: number, h: number, c: string, lit?: string) {
  h = round(h)
  const r = seeded(round(x * 53 + y * 117 + h))
  const w = Math.max(1, round(h * 0.022))
  d.r(x - w + 1, y - h, w * 2 - 1, h, c)
  for (let k = 3; k < h * 0.89; k += 2 + r(3)) {
    const a = k / h,
      reach = (0.065 + a * 0.18) * h * (0.55 + r(0.47))
    for (const s of [-1, 1]) {
      const X = round(x + reach * s * (0.66 + r(0.44))),
        Y = round(y - h + k + r(2))
      d.poly(c, [x, y - h + k - h * 0.18, x, Y + 1, X, Y + 2, X - s * reach * 0.39, Y - h * 0.05])
      d.r(X, Y, 2, 1, c)
      if (lit && s === -1) {
        d.line(X, Y + 1, X + reach * 0.4, Y - h * 0.05, lit)
        d.r(X + 1, Y + 1, 2, 1, lit)
      }
    }
  }
}
export function skyDots(d: Ink, w: number, h: number, seed = 56) {
  const r = seeded(seed)
  for (let i = 0; i < w * 0.53; i++) {
    const x = r(w),
      y = r(h)
    d.alpha(0.24 + r(0.69))
    d.r(x, y, r() > 0.96 ? 2 : 1, 1, r() > 0.45 ? '#fff1c6' : '#89cbff')
  }
  d.alpha(1)
}
export function moon(d: Ink, x: number, y: number, s: number) {
  d.halo(x, y, s * 4, '#54a9ff', 0.36)
  d.halo(x, y, s * 2, '#aff6ff', 0.58)
  d.oval(x, y, s + 2, s + 2, '#92dbe7')
  d.oval(x, y, s, s, '#ffffd9')
  const r = seeded(56478)
  for (let i = 0; i < 55; i++) {
    const t = r(6.28),
      rad = s * (0.4 + r(0.48))
    const X = x + Math.cos(t) * rad,
      Y = y + Math.sin(t) * rad
    if (X > x && Y < y) continue
    d.oval(X, Y, r(s * 0.145), r(s * 0.08), i % 3 ? '#faefbf' : '#ffe6ac')
  }
  d.oval(x + s * 0.54, y - s * 0.55, round(s * 0.24), round(s * 0.11), '#fff8c8')
}
export function cloud(
  d: Ink,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
  shine: string,
  seed: number,
) {
  const r = seeded(seed)
  d.r(x, y, w, 1, c)
  for (let i = 0; i < 17; i++) {
    const X = x + w * (0.12 + r(0.77)),
      size = h * (0.18 + r(0.68)) * Math.sin(((X - x) * Math.PI) / w)
    const W = (r(0.07) + 0.06) * w
    d.oval(X, y - size * 0.43, W, size * 0.54, c)
    d.r(X - W, y - size * 0.48, W * 2, size * 0.5, c)
  }
  for (let i = 0; i < 8; i++) {
    const X = x + r(0.8) * w
    d.r(X, y + r(4), w * (0.05 + r(0.32)), 1, i % 3 ? shine : c)
  }
}
export function ridge(
  d: Ink,
  w: number,
  y: number,
  h: number,
  period: number,
  colors: string[],
  seed: number,
  trees = false,
) {
  const r = seeded(seed)
  let dx = -period,
    a = y
  while (dx < w) {
    const rise = h * (0.4 + r(0.62)),
      px = dx + period * (0.29 + r(0.41)),
      py = y - rise,
      x1 = dx + period * (0.77 + r(0.59))
    const right = y - h * r(0.36)
    const outline = [dx, y + 40, dx, a],
      ridgeY: number[] = []
    let n = 0
    for (let x = round(dx); x <= x1; x++) {
      const f = x < px ? (x - dx) / (px - dx) : (x - px) / (x1 - px)
      const Y = x < px ? a + (py - a) * f : py + (right - py) * f
      n = clamp(n + (r(3) - 1.5), -3, 3)
      const top = round(Y + n)
      d.r(x, top, 1, y - top + 185, colors[0])
      if (colors[1] && x >= px) {
        const hh = (x - px) * 0.64 + h * 0.06
        d.r(x, top, 1, hh * (1 + r(0.15)), colors[1])
      }
      if (colors[2] && Y < py + rise * 0.23 && r() > 0.16)
        d.r(x, top, 1, (py + rise * 0.23 - Y) * 0.72 + 1, colors[2])
      if (trees && r() < 0.23) pine(d, x, top + 3, 5 + r(12), colors[0])
      outline.push(x, top)
      ridgeY.push(top)
    }
    if (!trees)
      for (let i = 0; i < 16; i++) {
        const q = Math.floor(r(ridgeY.length * 0.42)),
          X = dx + q
        const dy = r(h * 0.56)
        d.line(X, ridgeY[q] + 2, X - dy * 0.58, ridgeY[q] + dy, colors[1] || colors[0], 1)
      }
    dx = x1
    a = right
  }
}
// Broken cliff strata, cut by faults and little exposed bands of light.
export function cliff(d: Ink, x: number, y: number, w: number, h: number, pal: string[], seed = 81) {
  const r = seeded(seed),
    [black, shade, mid, light, rim] = pal
  d.r(x, y, w, h, black)
  for (let row = y; row < y + h - 1;) {
    const H = round(4 + r(11)),
      he = Math.min(y + h - row, H)
    let i = x
    while (i < x + w) {
      const W = Math.min(round(10 + r(32)), x + w - i),
        tone = r()
      const base = tone > 0.76 ? mid : tone > 0.18 ? shade : black
      const cut = Math.min(round(r(5)), Math.floor(W / 3))
      d.r(i, row, W, he, base)
      d.r(i + cut, row, W - cut, 1, r() > 0.47 ? light : mid)
      d.r(i + 1, row + 1, Math.max(0, W * 0.6 - cut), 1, mid)
      d.poly(black, [i, row, i + cut, row, i, row + cut])
      if (he > 5 && W > 8) {
        const n = Math.floor(W * 0.18)
        d.poly(black, [i + W, row + 2, i + W, row + he, i + W - n, row + he])
        d.r(i, row + he - 1, W, 1, black)
        if (r() < 0.5) d.r(i + 1, row + 2, W * (0.1 + r(0.46)), 1, light)
        for (let j = 0; j < W / 4; j++)
          d.r(i + r(W - 3), row + 2 + r(he - 4), 1 + r(3), 1, r() > 0.42 ? mid : black)
      }
      if (r() > 0.83) d.r(i + cut, row, 3, 1, rim)
      i += W
    }
    row += H
  }
}
export function lamp(d: Ink, x: number, y: number, bright = true) {
  d.r(x - 4, y - 6, 9, 12, NIGHT)
  d.r(x - 2, y - 8, 5, 2, '#794258')
  d.r(x - 5, y - 5, 11, 2, '#c46748')
  d.r(x - 3, y - 3, 7, 7, '#ff912b')
  d.r(x - 2, y - 3, 5, 6, '#ffd35d')
  d.r(x - 1, y - 2, 3, 5, IVORY)
  d.r(x - 5, y + 4, 11, 1, '#e88543')
  if (bright) {
    d.halo(x, y, 26, '#ff841b', 0.52)
    d.halo(x, y, 12, '#ffce49', 0.7)
    d.r(x - 1, y - 2, 3, 4, '#ffffe7')
  }
}
export function trestle(d: Ink, x: number, y: number, w: number, h: number, n = 49) {
  const dark = '#171530',
    b = '#39213e',
    c = '#804157',
    high = '#ec8154'
  for (let i = x; i < x + w; i += n) {
    for (let s = 0; s < h; s += 36) {
      d.line(i, y + s, i + n, y + s + 36, dark, 3)
      d.line(i + n, y + s, i, y + s + 36, dark, 3)
      d.line(i, y + s, i + n, y + s + 36, c)
      d.line(i + n, y + s, i, y + s + 36, b)
      d.r(i, y + s, n, 3, dark)
      d.r(i, y + s, n, 1, c)
    }
    d.r(i - 3, y, 7, h, dark)
    d.r(i - 2, y, 2, h, b)
    d.r(i + 2, y, 1, h, c)
    d.r(i - 8, y + 5, 17, 5, dark)
    d.r(i - 7, y + 5, 16, 1, c)
    d.line(i, y + 20, i + 15, y, dark, 4)
    d.line(i, y + 20, i - 15, y, dark, 4)
    d.r(i - 1, y + 6, 2, 2, high)
  }
  d.r(x, y - 2, w, 7, dark)
  d.r(x, y - 3, w, 1, high)
  d.r(x, y - 1, w, 1, c)
  for (let i = x; i < x + w; i += 7) d.r(i, y, 2, 2, b)
}
export function wheel(d: Ink, x: number, y: number, s: number, t: number) {
  d.oval(x, y, s, s, NIGHT)
  d.oval(x, y, s - 1, s - 1, '#8b5057')
  d.oval(x, y, s - 2, s - 2, '#29203c')
  for (let i = 0; i < 6; i++) {
    const a = t * 0.14 + (i * Math.PI) / 3
    d.line(x, y, x + Math.cos(a) * (s - 2), y + Math.sin(a) * (s - 2), '#a45b50')
  }
  d.oval(x, y, 1, 1, GOLD)
}
export function train(d: Ink, x: number, y: number, t: number, freight = false) {
  d.save(x, y)
  const black = '#100e26',
    navy = '#24203d',
    brass = '#e98a43',
    copper = '#ad4843',
    hot = '#ffd26c'
  d.poly('#ffd77444', [-6, -17, 90, -30, 90, 0, -6, -10])
  d.halo(0, -14, 34, '#ffc74c', 0.61)
  for (let j = 1; j < 5; j++) {
    const X = -81 - j * 70
    d.r(X + 18, -7, 64, 3, black)
    for (const k of [8, 18, 44, 54]) wheel(d, X + k, -7, 4, t)
    d.r(X, -29, 64, 22, black)
    d.r(X + 1, -28, 62, 18, navy)
    d.r(X, -30, 64, 1, brass)
    d.r(X + 2, -31, 60, 1, copper)
    d.r(X + 1, -13, 62, 2, copper)
    d.r(X + 1, -10, 62, 1, brass)
    if (j === 1) {
      d.r(X + 16, -32, 32, 22, '#6c383d')
      d.r(X + 18, -30, 28, 17, black)
      d.r(X + 19, -29, 26, 16, '#382842')
      d.halo(X + 32, -22, 28, hot, 0.68)
      d.oval(X + 32, -20, 7, 6, hot)
      d.oval(X + 31, -21, 5, 4, IVORY)
      d.r(X + 29, -21, 1, 3, black)
      d.r(X + 34, -21, 1, 3, black)
      for (let u = 0; u < 4; u++) d.r(X + 17 + u * 9, -30, 2, 18, '#843f44')
      d.r(X + 16, -30, 32, 1, brass)
      d.r(X + 15, -14, 34, 3, copper)
      if (freight) d.r(X + 11, -8, 10, 4, GOLD)
    } else {
      for (let z = 0; z < 6; z++) {
        d.r(X + 4 + z * 10, -25, 7, 9, black)
        d.r(X + 5 + z * 10, -25, 6, 8, z === j ? '#97465b' : brass)
        d.r(X + 6 + z * 10, -25, 4, 6, z === j ? '#c65841' : hot)
        d.r(X + 6 + z * 10, -24, 3, 3, z === j ? brass : IVORY)
      }
      d.halo(X + 32, -21, 29, '#fa743d', 0.25)
    }
  }
  d.r(-80, -14, 75, 8, black)
  d.r(-81, -15, 79, 3, copper)
  d.r(-81, -15, 79, 1, brass)
  d.r(-77, -35, 29, 22, black)
  d.r(-75, -32, 24, 16, copper)
  d.r(-80, -37, 34, 4, black)
  d.r(-79, -37, 32, 1, hot)
  for (let i = 0; i < 2; i++) {
    d.r(-73 + 11 * i, -31, 10, 11, black)
    d.r(-72 + 11 * i, -30, 8, 9, brass)
    d.r(-71 + 11 * i, -30, 7, 6, hot)
  }
  d.r(-53, -28, 41, 13, black)
  d.r(-50, -27, 37, 10, navy)
  d.r(-49, -27, 35, 2, '#735575')
  d.r(-51, -23, 39, 1, '#a1595e')
  for (let i = -48; i < -7; i += 11) d.r(i, -27, 2, 12, brass)
  d.r(-21, -37, 9, 12, black)
  d.r(-24, -41, 15, 5, black)
  d.r(-24, -40, 15, 1, brass)
  d.r(-20, -36, 2, 8, copper)
  d.oval(-35, -29, 5, 4, copper)
  d.r(-39, -32, 9, 2, hot)
  d.r(-13, -28, 5, 13, copper)
  d.r(-12, -27, 2, 10, brass)
  d.poly(copper, [-10, -13, 1, -4, -11, -4])
  d.r(-8, -23, 4, 4, IVORY)
  for (const z of [-69, -52, -35]) wheel(d, z, -10, 7, t)
  wheel(d, -16, -7, 4, t)
  d.r(-69 + Math.sin(t * 0.14) * 3, -10 + Math.cos(t * 0.14) * 3, 35, 2, brass)
  d.halo(-7, -21, 18, '#ffe45b', 0.65)
  d.oval(-7, -21, 2, 2, IVORY)
  for (let i = 0; i < 18; i++) {
    const s = wrap(t * 0.72 + i * 7, 126) / 126
    const X = -17 - 148 * s,
      Y = -43 - 26 * Math.sqrt(s) + Math.sin(s * 18) * 3,
      R = 4 + s * 9
    d.alpha((1 - s) * 0.86)
    d.oval(X, Y, R * 1.42, R, '#a37686')
    d.oval(X + 2, Y - 3, R * 1.19, R * 0.68, '#ffd7a6')
  }
  d.alpha(1)
  d.end()
}
export function grass(d: Ink, x: number, y: number, h: number, a: string, b: string) {
  for (let i = -2; i <= 2; i++) {
    const X = x + i * h * 0.63,
      Y = y - h * (1 - 0.24 * Math.abs(i))
    d.poly(a, [x - 1, y, X, Y, x + 2, y])
    d.line(x, y, X, Y, i % 2 ? a : b)
  }
}
export function blossom(d: Ink, x: number, y: number, c: string) {
  d.line(x, y, x - 1, y - 6, '#519264')
  d.r(x - 3, y - 8, 5, 3, c)
  d.r(x - 2, y - 9, 3, 5, c)
  d.r(x - 2, y - 7, 2, 2, GOLD)
}
