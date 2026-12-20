import { Ink, GOLD, round, MINT, gleam, IVORY } from './ink.ts'
import { cloud, pine, ridge, lamp, blossom } from './scenery.ts'
import { seeded, wrap } from '../util.ts'

type District = 'karst' | 'post' | 'spring'
// Panoramas are rasterized once. Their top margin also covers the tall
// camera lift on a jump from an upper shelf.
export const ceiling = 150
function flowstone(d: Ink, x: number, y: number, w: number, h: number, colors: string[]) {
  const [dark, mid, edge, shine] = colors
  const r = seeded(round(50 + x * 71 + y * 273 + h * 13))
  d.save(x, y, h < 0 ? -1 : 1, h < 0 ? -1 : 1)
  h = Math.abs(h)
  for (let i = 0; i < h; i++) {
    const t = i / h,
      k = round(w * (1 - Math.sqrt(t) * 0.55 - t * 0.44)),
      lean = round(Math.sin(t * 4) * w * 0.12 + t * w * 0.14)
    const u = lean - k,
      len = k * 2
    d.r(u, i, len, 1, dark)
    d.r(u, i, k * 1.38, 1, mid)
    d.r(u + k * 0.36, i, k * 0.65, 1, edge)
    d.r(u + k * 0.47, i, 1, 1, shine)
    if (i % 9 === 0 || r() > 0.94) {
      d.r(u - 1, i, 2 * k * 0.91 + 2, 1, mid)
      d.r(u + 1, i, k * 0.73 + 1, 1, shine)
    }
    if (i < h * 0.7) d.r(lean + 2, i, 1, 1, dark)
  }
  d.end()
}
function pond(d: Ink, y: number, stops: string[], shine: string) {
  const r = seeded(24237)
  d.gradient(0, y, d.w, 125, stops, 3)
  for (let i = 0; i < 790; i++) {
    const v = r(74)
    d.r(r(d.w), y + v, 2 + r(16), 1, v > 20 && r() < 0.7 ? stops[1] : shine)
  }
}
function deep(d: Ink, front: boolean) {
  const r = seeded(5494)
  if (!front) {
    d.gradient(0, -ceiling, d.w, 300, ['#070e2b', '#1a1851', '#32306a', '#236091', '#49bfc2', '#60d4cc'], 3)
    for (let i = 0; i < 34; i++) {
      const x = i * 49 + r(22),
        h = 53 + r(129)
      flowstone(d, x, 139, 15 + r(21), -h, ['#19345a', '#26517a', '#37678c', '#427b92'])
      if (i % 3 === 0) flowstone(d, x + 8, -119, 49, 99 + r(89), ['#162c52', '#1e4266', '#2a5579', '#376989'])
    }
    for (const x of [167, 507, 802, 1233, 1471]) {
      d.poly('#55deea26', [x - 28, -150, x + 63, -150, x - 41, 133, x - 180, 133])
      d.poly('#aaf7da19', [x - 18, -150, x, -150, x - 71, 133, x - 123, 133])
      d.halo(x - 42, 30, 93, '#54edeb', 0.31)
    }
    for (let i = 0; i < 14; i++) {
      const x = i * 119
      d.oval(x, 128, 66, 30 + r(21), '#19455e')
      for (let j = 0; j < 8; j++) {
        const u = x - 46 + r(85)
        d.r(u, 83 + r(17), 2, 23, '#266376')
        d.r(u, 81 + r(12), 2, 4, '#3a8d90')
      }
      if (i % 3 === 0) {
        d.r(x + 10, -60, 18, 193, '#5ed9da5c')
        d.r(x + 16, -60, 4, 185, '#8cebd39c')
        d.oval(x + 18, 129, 25, 5, '#68ceb8')
      }
    }
    pond(d, 120, ['#3692a7', '#204f74', '#112444'], '#55a3b4')
    return
  }
  const palette = ['#0e1738', '#112d4c', '#18526a', '#29838a']
  for (let i = 0; i < 50; i++) {
    const x = i * 33 + r(19)
    d.oval(x, -128, 48, 66 + r(34), palette[0])
    const y = -68 + r(31)
    flowstone(d, x, y, r(21) + 6, (i % 5 === 0 ? 85 : 38) + r(36), palette)
    if (i % 5 === 0) {
      d.r(x - 6, -150, 19, 134, palette[0])
      d.r(x - 4, -110, 10, 126, palette[1])
      flowstone(d, x + 2, -41, 30, 137, palette)
    }
  }
  for (let i = 0; i < 17; i++) {
    const x = 13 + i * 102 + r(35)
    d.oval(x, 137, 32, 11, palette[0])
    for (let k = 0; k < 5; k++) {
      const xx = x + r(44) - 22
      flowstone(d, xx, 144, 5 + r(10), -(26 + r(55)), palette)
    }
    for (let k = 0; k < 8; k++) {
      const u = x + r(45) - 26,
        v = 130 - r(20),
        n = 2 + r(4)
      d.line(u, v, u + 3, 134, '#135351', 2)
      d.oval(u, v, n, n * 0.61, '#188174')
      d.oval(u, v - 1, n - 1, n * 0.42, '#69e3c4')
      d.halo(u, v, 14, MINT, 0.22)
    }
    // Broken reflections anchor the flowstone in the lake even when a
    // two-player camera exposes the whole waterline beside a small pier.
    const wash = seeded(41 + i)
    d.r(x - 31, 143, 63, 3, palette[0])
    for (let j = 0; j < 26; j++) {
      const dx = wash(40) - 20,
        y = 146 + wash(21)
      d.r(x + dx - 8, y, 5 + wash(15), 1, y < 152 ? palette[0] : palette[1])
      if (j % 3 === 0) d.r(x + dx, y + 1, 2 + wash(8), 1, y < 156 ? '#349b9f' : '#347c8c')
    }
  }
}
function hand(d: Ink, x: number, y: number, n: number, span: number, c: string) {
  const a = (n / 6) * Math.PI
  d.line(x, y, x + Math.sin(a) * span, y - Math.cos(a) * span, c, 2)
}
function mailroom(d: Ink, front: boolean) {
  const r = seeded(4296)
  if (!front) {
    d.gradient(0, -ceiling, d.w, 350, ['#140f2d', '#321b40', '#763347', '#c87554', '#341634'], 3)
    for (let i = 0; i <= 9; i++) {
      const x = i * 192 + 81,
        y = 26
      // Rose windows and the postmaster's immense station clock.
      d.oval(x, y, 83, 127, '#211832')
      d.oval(x, y, 72, 113, '#a3545a')
      d.oval(x, y, 70, 111, '#412342')
      d.oval(x, y, 66, 107, '#b76456')
      d.oval(x, y, 61, 103, '#ef9f5f')
      for (let j = 0; j < 6; j++) {
        d.r(x - 55 + j * 21, -28, 5, 163, '#9b4d4d')
        d.r(x - 54 + j * 21, -27, 1, 163, '#6f3451')
      }
      d.r(x - 71, y - 13, 143, 8, '#8d3e46')
      if (i % 2 === 0) {
        d.r(x - 35, y - 30, 71, 46, '#642542')
        d.r(x - 32, y - 27, 65, 40, '#e38a56')
        d.path('#a0434a', [x - 31, y - 25, x, y - 1, x + 31, y - 25], 3)
        d.line(x - 31, y + 11, x - 10, y - 9, '#a0434a', 2)
        d.line(x + 31, y + 11, x + 10, y - 9, '#a0434a', 2)
        d.oval(x, y - 1, 8, 8, '#833644')
        d.oval(x, y - 1, 5, 5, '#b75047')
        d.halo(x, y, 75, '#ff6d48', 0.21)
        continue
      }
      d.oval(x, y - 8, 41, 41, '#512541')
      d.oval(x, y - 8, 38, 38, '#d78d50')
      d.ring(x, y - 8, 34, 34, '#6b3045', 2)
      d.oval(x, y - 8, 32, 32, '#f6b76b')
      for (let k = 0; k < 12; k++) {
        const a = (k / 6) * Math.PI
        d.oval(x + Math.cos(a) * 27, y - 8 + Math.sin(a) * 27, 1, 2, '#81403e')
      }
      hand(d, x, y - 8, 10, 20, '#6d2f3c')
      hand(d, x, y - 8, 2, 25, '#6d2f3c')
      d.oval(x, y - 8, 3, 3, '#632d42')
      d.halo(x, y, 85, '#ff6d48', 0.26)
    }
    for (let k = 0; k < 12; k++) {
      const x = k * 137,
        y = round(57 + r(31))
      d.r(x - 4, y - 3, 142, 155, '#2c1737')
      d.r(x, y, 133, 158, '#79344b')
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 6; j++) {
          const X = x + 3 + i * 26,
            Y = y + 2 + j * 15
          d.r(X, Y, 24, 14, '#4b213e')
          d.r(X + 1, Y + 2, 22, 11, '#662b3c')
          if (r() < 0.6) {
            d.r(X + 4, Y + 5, 16, 5, '#b6684a')
            d.r(X + 6, Y + 6, 11, 1, '#e2915d')
          }
          d.r(X + 10, Y + 11, 5, 1, '#d5895e')
        }
    }
    return
  }
  // Brass vacuum mail tubes descend from the vault to banks of letter boxes.
  for (let i = 0; i < 10; i++) {
    const x = 38 + i * 168,
      y = round(r(37) + 35)
    d.r(x + 22, -150, 13, 312, '#21112e')
    d.r(x + 25, -150, 5, 312, '#562542')
    for (let j = 0; j < 3; j++) {
      const X = x + j * 13,
        Y = y - j * 15,
        u = X + 47
      const path = [X, -150, X, Y - 16, X + 14, Y, u, Y, u + 11, Y + 11, u + 11, 145]
      d.path('#24152e', path, 10)
      d.path('#9a4345', path, 7)
      d.path('#e1834c', path, 3)
      d.path('#ffc66e', path, 1)
      for (let k = 0; k < 5; k++) {
        const v = Y - 27 - 44 * k
        d.r(X - 2, v, 13, 6, '#3a1a39')
        d.r(X - 1, v, 11, 2, '#d47249')
      }
    }
    const x1 = x + 126
    d.r(x1, -150, 2, 151 + y, '#301332')
    lamp(d, x1, y)
    for (let j = 0; j < 5; j++) {
      const X = x + 34 * j,
        Y = 142 - r(36)
      d.r(X, Y, 32, 62, '#291632')
      d.r(X + 2, Y + 2, 28, 58, '#703145')
      d.r(X + 2, Y + 3, 28, 1, '#c8604d')
      d.r(X + 4, Y + 5, 10, 6, '#dc8b63')
      d.line(X + 3, Y + 20, X + 27, Y + 11, '#a84543', 3)
    }
  }
}
function springs(d: Ink, front: boolean) {
  const r = seeded(84673)
  if (!front) {
    d.gradient(0, -ceiling, d.w, 305, ['#14275e', '#346ba3', '#66b2cf', '#fed18a', '#f79e6d'], 3)
    d.halo(247, -6, 128, '#ffcf6a', 0.55)
    d.oval(247, -6, 31, 31, '#fff3b4')
    for (let i = 0; i < 20; i++)
      cloud(d, r(d.w), r(99) - 67, 63 + r(140), 10 + r(19), '#f4c997', '#ffebbf', 265 + i)
    ridge(d, d.w, 100, 134, 224, ['#677ba4', '#9a83a3', '#ffcf9a'], 4835)
    ridge(d, d.w, 105, 82, 151, ['#316576', '#4a7b8b'], 9934, true)
    for (let i = 0; i <= 14; i++) {
      const x = i * 119 - 47,
        y = round(22 + r(55))
      d.r(x, y, 82, 131, '#225165')
      for (let j = 0; j < 12; j++) {
        const u = x + j * 7
        d.r(u, y + r(4), 5 + r(4), 87, '#3e7279')
        d.r(u + 1, y + 6, 2, r(67), '#569183')
        d.oval(u, y + 2, 10, 4, '#5fa27d')
        d.oval(u, y, 8, 2, '#c8c96d')
      }
      if (i % 2 === 0) {
        const u = x + 37
        d.r(u, y - 1, 18, 132 - y, '#76c7cb')
        d.r(u + 4, y - 1, 7, 134 - y, '#abead6')
        for (let k = 0; k < 7; k++) d.oval(u + r(24), 110 + r(12), 5, 4, '#ade3c9')
      }
    }
    pond(d, 117, ['#6bbfb4', '#3c919d', '#265e78'], '#c3edd1')
    return
  }
  for (let i = 0; i < 28; i++) {
    const x = i * 59 + r(30),
      h = 43 + r(65)
    d.oval(x, 138, 41, 22, '#173d51')
    pine(d, x, 136, h, '#1e4957', '#308177')
    pine(d, x + 18, 128, h * 0.5, '#204f5b', '#44856f')
    for (let j = 0; j < 8; j++) {
      const u = x + r(59) - 30,
        v = round(118 + r(20))
      d.oval(u, v, 9, 9, '#236360')
      d.oval(u, v - 5, 8, 6, '#3e8a69')
      d.oval(u, v - 7, 5, 3, '#86af67')
      if (j % 2) blossom(d, u, v - 6, j % 3 ? '#f98070' : '#ffe58b')
    }
  }
  for (let j = 0; j < 8; j++) {
    const x = 3 + j * 226,
      y = -12
    d.r(x - 2, y - 7, 5, 154, '#433348')
    d.r(x - 1, y - 5, 2, 151, '#a25b4c')
    d.oval(x, y - 7, 4, 4, '#433348')
    d.oval(x, y - 7, 3, 3, GOLD)
    const arc = (s: number) => y + round(34 * Math.sin((s / 226) * Math.PI))
    for (let s = 0; s < 226; s += 2) d.line(x + s, arc(s), x + s + 2, arc(s + 2), '#3a3541')
    for (let k = 0; k < 14; k++) {
      const s = 12 + 15 * k,
        u = x + s,
        v = arc(s)
      d.poly(k % 2 ? '#dd615f' : '#efab5e', [u, v, u + 10, arc(s + 10), u + 4, v + 13])
    }
  }
}
export function underLayer(d: Ink, scene: District, front: boolean) {
  d.save(0, ceiling)
  if (scene === 'karst') deep(d, front)
  else if (scene === 'post') mailroom(d, front)
  else springs(d, front)
  d.end()
}

export function motes(d: Ink, scene: District, x: number, width: number, t: number, lane: number) {
  const scroll = Math.max(0, x)
  for (let j = 0; j < 20; j++) {
    const u =
      x + wrap(251 * j + 61 * lane - scroll * 0.68 + (scene === 'karst' ? 0 : t * 0.11), width + 25) - 10
    const v = wrap(51 * j + t * (scene === 'karst' ? 0.97 : 0.15), 209) - 63
    if (scene === 'karst') {
      d.r(u, v, 1, j % 3 === 0 ? 5 : 2, j % 2 ? '#65b1cf' : '#4780a0')
      if (v > 137) d.ring(u, 142, v - 133, 2, '#7caaba')
    } else if (scene === 'spring') {
      const a = round(2 * Math.sin(t * 0.07 + j))
      d.line(u, v, u + a, v + 2, '#ffce82')
      d.dot(u, v, IVORY)
    } else if (j % 4 === 0) gleam(d, u, v, 1 + Math.sin(j + t * 0.12), GOLD)
    else d.dot(u, v, '#dd9d68')
  }
}
