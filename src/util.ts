export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
export const wrap = (v: number, n: number) => ((v % n) + n) % n
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const toward = (a: number, b: number, step: number) => a + clamp(b - a, -step, step)
export const seq = <T>(n: number, fn: (i: number) => T) => Array.from({ length: n }, (_, i) => fn(i))
export const four = <T>(fn: (i: number) => T) => seq(4, fn)
export const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v))
export const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
export const duration = (seconds: number) => Math.floor(seconds / 60) + ':' + pad(seconds % 60)
export function seeded(seed: number) {
  let s = seed | 0
  return (max = 1) => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0
    return ((s >>> 0) / 4294967296) * max
  }
}
export const pick = <T>(a: T[], rng = Math.random) => a[Math.floor(rng() * a.length)]
export const edge = (t: number, n: number) => Math.floor(t / n) % 2 === 0
export interface Point {
  x: number
  y: number
}
