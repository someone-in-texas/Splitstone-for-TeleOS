import { clamp, lerp } from '../util.ts'
export const NIGHT = '#100f29',
  IVORY = '#fff4ce',
  MINT = '#71ffcf',
  GOLD = '#ffc65d',
  ROSE = '#ff857c',
  PALE = '#b7c7eb',
  SURF = '#5ee3ff'
export const colors = ['#5deede', '#ffad52', '#ff779b', '#b4a0ff']
export type Rect = [number, number, number, number]
export function mix(a: string, b: string, t: number) {
  let n = 0
  for (let i = 1; i < 6; i += 2)
    n =
      n * 256 +
      Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp(t, 0, 1)))
  return '#' + n.toString(16).padStart(6, '0')
}
export const round = Math.round
// One unit is one art pixel. All paths are rasterized to runs, including slopes.
export class Ink {
  c: CanvasRenderingContext2D
  canvas: HTMLCanvasElement
  w: number
  h: number
  constructor(w: number, h: number, canvas?: HTMLCanvasElement) {
    this.w = w
    this.h = h
    this.canvas = canvas || document.createElement('canvas')
    this.canvas.width = w
    this.canvas.height = h
    this.c = this.canvas.getContext('2d')!
    this.c.imageSmoothingEnabled = false
  }
  save(x = 0, y = 0, s = 1, h = s) {
    this.c.save()
    this.c.translate(round(x), round(y))
    this.c.scale(s, h)
  }
  clip(x: number, y: number, w: number, h: number) {
    this.c.beginPath()
    this.c.rect(x, y, w, h)
    this.c.clip()
  }
  end() {
    this.c.restore()
  }
  alpha(a: number) {
    this.c.globalAlpha = clamp(a, 0, 1)
  }
  r(x: number, y: number, w: number, h: number, color: string) {
    this.c.fillStyle = color
    this.c.fillRect(round(x), round(y), round(w), round(h))
  }
  dot(x: number, y: number, color: string) {
    this.r(x, y, 1, 1, color)
  }
  clear() {
    this.c.clearRect(0, 0, this.w, this.h)
  }
  blit(s: Ink, x: number, y: number, w = s.w, h = s.h) {
    this.c.drawImage(s.canvas, round(x), round(y), round(w), round(h))
  }
  line(x: number, y: number, X: number, Y: number, color: string, size = 1) {
    x = round(x)
    y = round(y)
    X = round(X)
    Y = round(Y)
    const dx = Math.abs(X - x),
      dy = -Math.abs(Y - y),
      sx = x < X ? 1 : -1,
      sy = y < Y ? 1 : -1
    if (!(dx - dy <= 8192)) return
    let error = dx + dy
    this.c.fillStyle = color
    while (true) {
      this.c.fillRect(x, y, size, size)
      if (x === X && y === Y) break
      const e = 2 * error
      if (e >= dy) {
        error += dy
        x += sx
      }
      if (e <= dx) {
        error += dx
        y += sy
      }
    }
  }
  path(color: string, points: number[], width = 1) {
    for (let i = 2; i < points.length; i += 2)
      this.line(points[i - 2], points[i - 1], points[i], points[i + 1], color, width)
  }
  poly(color: string, p: number[]) {
    let min = 1e6,
      max = -1e6
    for (let i = 1; i < p.length; i += 2) {
      min = Math.min(p[i], min)
      max = Math.max(p[i], max)
    }
    if (max - min > 8192) return
    for (let y = Math.ceil(min); y < max; y++) {
      const cuts: number[] = []
      for (let i = 0; i < p.length; i += 2) {
        const j = (i + 2) % p.length,
          y0 = p[i + 1],
          y1 = p[j + 1]
        if ((y0 <= y && y < y1) || (y1 <= y && y < y0))
          cuts.push(round(lerp(p[i], p[j], (y - y0) / (y1 - y0))))
      }
      cuts.sort((a, b) => a - b)
      for (let i = 1; i < cuts.length; i += 2) this.r(cuts[i - 1], y, cuts[i] - cuts[i - 1], 1, color)
    }
  }
  oval(x: number, y: number, rx: number, ry: number, c: string) {
    rx = round(rx)
    ry = round(ry)
    if (ry < 1) {
      this.r(x - rx, y, rx * 2 + 1, 1, c)
      return
    }
    this.c.fillStyle = c
    for (let i = -ry; i <= ry; i++) {
      const n = round(rx * Math.sqrt(1 - (i * i) / (ry + 0.18) ** 2))
      this.c.fillRect(round(x) - n, round(y) + i, 2 * n + 1, 1)
    }
  }
  ring(x: number, y: number, rx: number, ry: number, c: string, size = 1) {
    let a = x + rx,
      b = y
    const n = Math.max(10, Math.ceil(Math.max(rx, ry) * 3))
    for (let i = 1; i <= n; i++) {
      const t = (i * Math.PI * 2) / n,
        X = x + Math.cos(t) * rx,
        Y = y + Math.sin(t) * ry
      this.line(a, b, X, Y, c, size)
      a = X
      b = Y
    }
  }
  gradient(x: number, y: number, w: number, h: number, stops: string[], step = 1) {
    for (let i = 0; i < h; i += step) {
      const k = (i / h) * (stops.length - 1),
        j = Math.floor(k)
      this.r(x, y + i, w, Math.min(step, h - i), mix(stops[j], stops[j + 1], k - j))
    }
  }
  halo(x: number, y: number, r: number, color: string, strength = 0.4) {
    const key = r + color
    let b = glows.get(key)
    if (!b) {
      b = new Ink(r * 2, r * 2)
      const g = b.c.createRadialGradient(r, r, 0, r, r, r)
      g.addColorStop(0, color)
      g.addColorStop(0.32, color + '89')
      g.addColorStop(1, color + '00')
      b.c.fillStyle = g
      b.c.fillRect(0, 0, r * 2, r * 2)
      if (glows.size > 120) glows.clear()
      glows.set(key, b)
    }
    const a = this.c.globalAlpha
    this.alpha(a * strength)
    this.blit(b, x - r, y - r)
    this.alpha(a)
  }
}
const glows = new Map<string, Ink>()
export function gleam(d: Ink, x: number, y: number, n = 3, c = IVORY) {
  n = Math.round(n)
  if (n < 1) return
  d.r(x - n, y, n * 2 + 1, 1, c)
  d.r(x, y - n - 1, 1, n * 2 + 3, c)
  if (n >= 3) d.r(x - 1, y - 1, 3, 3, c)
}
export function gem(d: Ink, x: number, y: number, w: number, h: number, color: string, slant = 0) {
  const X = x + slant,
    Y = y - h,
    s = round(w * 0.37),
    k = round(h * 0.23)
  d.poly(NIGHT, [
    x - w - 1,
    y,
    X - w - 1,
    Y + k,
    X,
    Y - 2,
    X + w + 1,
    Y + k,
    X + w + 1,
    Y + k + 2,
    x + w + 1,
    y,
  ])
  d.poly(mix(color, NIGHT, 0.25), [x - w, y, X - w, Y + k, X, Y, X + w, Y + k, x + w, y])
  d.poly(color, [x - w, y, X - w, Y + k, X, Y, X + s, Y + k, x + s, y])
  d.poly(mix(color, IVORY, 0.56), [X - w, Y + k, X, Y, X + s, Y + k, X - w + 1, Y + k + 2])
  d.line(X, Y, X + s, Y + k, IVORY)
  d.line(X - w, Y + k, x - w, y - 1, mix(color, IVORY, 0.36))
  d.line(X + s, Y + k, x + s, y - 1, mix(color, IVORY, 0.75))
  d.line(x + w - 1, y - 1, x + s, y - 1 - h * 0.18, mix(color, NIGHT, 0.47))
}
export function emblem(d: Ink, i: number, x: number, y: number, r: number, c: string) {
  if (!i) d.oval(x, y, r, r, c)
  if (i === 1) d.poly(c, [x, y - r - 1, x + r + 1, y + r + 1, x - r, y + r + 1])
  if (i === 2) d.r(x - r, y - r, 2 * r + 1, 2 * r + 1, c)
  if (i === 3) d.poly(c, [x, y - r - 1, x + r + 1, y, x, y + r + 2, x - r, y])
}
