import { Ink, IVORY, GOLD, NIGHT, round } from './ink.ts'
// Seven-pixel face. Each hexadecimal pair is one column, least significant bit on top.
const columns: Record<string, string> = {
  A: '7e0909097e',
  B: '7f49494936',
  C: '3e41414122',
  D: '7f4141221c',
  E: '7f494941',
  F: '7f090901',
  G: '3e41415172',
  H: '7f0808087f',
  I: '417f41',
  J: '2040413f',
  K: '7f08142241',
  L: '7f404040',
  M: '7f020c027f',
  N: '7f0408107f',
  O: '3e4141413e',
  P: '7f09090906',
  Q: '3e4151215e',
  R: '7f09192946',
  S: '2649494932',
  T: '01017f0101',
  U: '3f4040403f',
  V: '1f2040201f',
  W: '3f4030403f',
  X: '6314081463',
  Y: '0304780403',
  Z: '6151494543',
  a: '20545478',
  b: '7f444438',
  c: '38444444',
  d: '3844447f',
  e: '38545458',
  f: '087e0901',
  g: '18a4a47c',
  h: '7f040478',
  i: '7d',
  j: '80807d',
  k: '7f102844',
  l: '3f40',
  m: '7c04780478',
  n: '7c040478',
  o: '38444438',
  p: 'fc242418',
  q: '182424fc',
  r: '7c080404',
  s: '48545424',
  t: '043f4440',
  u: '3c40407c',
  v: '1c2040201c',
  w: '3c4020403c',
  x: '4428102844',
  y: '1ca0a07c',
  z: '64544c44',
  '0': '3e5149453e',
  '1': '427f40',
  '2': '4261514946',
  '3': '2241494936',
  '4': '1814127f10',
  '5': '2745454539',
  '6': '3e49494932',
  '7': '0161110907',
  '8': '3649494936',
  '9': '264949493e',
  '?': '0201590906',
  '!': '5f',
  '.': '60',
  ',': '8060',
  ':': '36',
  '-': '08080808',
  '=': '14141414',
  '+': '08083e0808',
  '^': '0402010204',
  '/': '6010080403',
  '<': '081422',
  '>': '221408',
  '%': '6314081360',
  "'": '03',
  '"': '030003',
  '(': '3e41',
  ')': '413e',
  '[': '7f41',
  ']': '417f',
  '&': '3649552050',
  '*': '14083e0814',
  ' ': '0000',
  _: '40404040',
  '|': '7f',
  '•': '1c1c1c',
  '×': '2214081422',
  '~': '08040804',
  '#': '147f147f14',
  '↑': '04027f0204',
  '↓': '10207f2010',
  '→': '08082a1c08',
  '←': '081c2a0808',
  '◆': '081c3e1c08',
  '♪': '60e07f03060c',
  '★': '2468386824',
  '✓': '1020100804',
  '…': '6000600060',
  '@': '3e415d553e',
}
const glyphs = new Map<string, { id: number; w: number }>()
const entries = Object.entries(columns)
entries.forEach(([key, code], i) => glyphs.set(key, { id: i, w: code.length / 2 }))
for (const [a, b] of Object.entries({
  '’': "'",
  '‘': "'",
  '“': '"',
  '”': '"',
  '–': '-',
  '—': '-',
  '·': '•',
  '−': '-',
}))
  glyphs.set(a, glyphs.get(b)!)
const atlas = new Map<string, Ink>()
function sheet(c: string) {
  let a = atlas.get(c)
  if (a) return a
  a = new Ink(entries.length * 7, 9)
  for (let i = 0; i < entries.length; i++) {
    const code = entries[i][1]
    for (let x = 0; x < code.length / 2; x++) {
      const n = parseInt(code.substring(2 * x, 2 * x + 2), 16)
      for (let y = 0; y < 8; y++) if (n & (1 << y)) a.dot(i * 7 + x, y, c)
    }
  }
  if (atlas.size > 80) atlas.clear()
  atlas.set(c, a)
  return a
}
const letter = (k: string) => glyphs.get(k) || glyphs.get('?')!
export const width = (s: string, size = 1, spacing = 1) =>
  Math.max(0, Array.from(s).reduce((w, k) => w + letter(k).w + spacing, 0) - spacing) * size
export type Align = 'left' | 'center' | 'right'
export function text(
  d: Ink,
  s: string,
  x: number,
  y: number,
  color = IVORY,
  size = 1,
  align: Align = 'left',
  shadow?: string,
  spacing = 1,
) {
  const a = sheet(color)
  if (shadow) text(d, s, x, y + Math.max(1, size * 0.75), shadow, size, align, undefined, spacing)
  if (align !== 'left') x -= width(s, size, spacing) * (align === 'right' ? 1 : 0.5)
  x = round(x * 2) / 2
  y = round(y * 2) / 2
  for (const k of s) {
    const { w, id } = letter(k)
    if (k !== ' ') d.c.drawImage(a.canvas, id * 7, 0, w, 8, x, y, w * size, 8 * size)
    x += (w + spacing) * size
  }
}
export function fit(
  d: Ink,
  s: string,
  x: number,
  y: number,
  max: number,
  color = IVORY,
  size = 1,
  align: Align = 'left',
  shadow?: string,
) {
  const w = width(s, size)
  if (w <= max) return text(d, s, x, y, color, size, align, shadow)
  d.c.save()
  d.c.translate(x, y)
  d.c.scale(max / w, 1)
  text(d, s, 0, 0, color, size, align, shadow)
  d.end()
}
export function lines(s: string, max: number, size = 1) {
  const rows: string[] = []
  for (const str of s.split('\n')) {
    let row = ''
    for (const w of str.split(' ')) {
      if (row && width(row + ' ' + w, size) > max) {
        rows.push(row)
        row = ''
      }
      row += (row ? ' ' : '') + w
    }
    rows.push(row)
  }
  return rows
}
export function block(
  d: Ink,
  s: string,
  x: number,
  y: number,
  max: number,
  color = IVORY,
  size = 1,
  align: Align = 'left',
  height = 11,
) {
  const rows = lines(s, max, size)
  rows.forEach((r, i) => text(d, r, x, y + height * size * i, color, size, align))
  return rows.length * height * size
}
export function plate(
  d: Ink,
  x: number,
  y: number,
  w: number,
  h: number,
  fill = '#161933',
  rim = '#67608b',
  cut = 3,
) {
  const draw = (x: number, y: number, w: number, h: number, c: string, r: number) => {
    d.r(x + r, y, w - 2 * r, h, c)
    d.r(x, y + r, w, h - 2 * r, c)
    if (r > 1) d.r(x + 1, y + 1, w - 2, h - 2, c)
  }
  draw(x - 1, y - 1, w + 2, h + 3, NIGHT, cut + 1)
  draw(x, y, w, h, rim, cut)
  draw(x + 1, y + 1, w - 2, h - 2, fill, Math.max(1, cut - 1))
}
export function label(d: Ink, s: string, x: number, y: number, c = GOLD, fill = NIGHT) {
  const w = width(s) + 10
  plate(d, x - Math.floor(w / 2), y - 4, w, 15, fill, c, 2)
  text(d, s, x, y, c, 1, 'center')
}
