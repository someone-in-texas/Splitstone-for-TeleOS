import { Ink, IVORY, GOLD, gem, gleam, emblem } from './ink.ts'
import { lamp } from './scenery.ts'
import { seeded } from '../util.ts'

const cream = '#fff2db',
  white = '#fffcf1',
  low = '#968ca3',
  brass = '#ab5f41',
  plum = '#452749'
export function marble(d: Ink, x: number, y: number, w: number, h: number) {
  const r = seeded(286 + x)
  d.r(x, y, w, h, '#695572')
  d.r(x + 4, y + 5, w - 8, h - 8, low)
  d.r(x + 9, y + 4, w - 20, h - 6, '#d6cace')
  d.r(x + 14, y + 8, w - 30, h - 18, cream)
  for (let i = 0; i < w / 14; i++) {
    const a = x + 21 + r(w - 40),
      b = y + 3 + r(h - 3)
    d.path('#ead8c9', [a, b, a - 5, b + 3, a + 1, b + 4, a - 10, b + 7])
  }
  d.r(x, y, w, 12, plum)
  d.r(x + 1, y + 1, w - 2, 10, brass)
  d.r(x + 1, y + 1, w - 2, 7, GOLD)
  d.r(x, y, w, 6, low)
  d.r(x, y, w, 4, cream)
  d.r(x, y, w, 2, white)
  d.r(x + 4, y + 8, w - 8, 1, '#fdd696')
  for (let i = x + 14; i < x + w - 15; i += 48) {
    d.r(i - 7, y + 15, 15, h - 16, '#ded0ce')
    d.r(i - 4, y + 15, 5, h - 16, white)
    d.r(i + 3, y + 16, 2, h - 16, '#bdacbb')
  }
}
export function vitrine(d: Ink, x: number, y: number, w: number, h: number) {
  d.r(x, y - h, w, h, '#301c37')
  d.r(x + 2, y - h + 2, w - 4, h - 2, '#68425c')
  d.gradient(x + 4, y - h + 4, w - 8, h - 4, ['#4b3861', '#7b6481', '#c99478'], 4)
  d.poly('#fff1d328', [x + 4, y - h + 3, x + w * 0.6, y - h + 3, x + 6, y - 9])
  d.line(x + 7, y - h + 8, x + 7, y - 4, IVORY)
  d.line(x + w - 6, y - h + 8, x + w - 6, y - 4, '#dfedff')
  d.r(x - 1, y - h - 2, w + 2, 4, brass)
  d.r(x, y - h - 1, w, 1, GOLD)
  d.r(x - 2, y - 5, w + 4, 6, plum)
  d.r(x - 1, y - 4, w + 2, 3, GOLD)
}
export function atrium(d: Ink) {
  const w = d.w,
    r = seeded(914)
  d.gradient(0, -120, w, 345, ['#211e3f', '#512948', '#774060', '#b5656c', '#542f4d', '#211d38'], 4)
  for (let i = 0; i < 14; i++) {
    const x = i * 107 + 5
    d.oval(x + 44, 13, 47, 62, plum)
    d.oval(x + 44, 14, 45, 60, '#af6e60')
    d.oval(x + 44, 14, 42, 57, '#463351')
    d.r(x - 3, 11, 94, 146, plum)
    d.r(x, 11, 88, 128, '#8c5270')
    d.oval(x + 44, 14, 39, 53, '#e19d78')
    d.gradient(x + 5, 13, 78, 136, ['#d88d72', '#ab6475', '#573556'], 5)
    for (let j = 0; j < 4; j++) d.r(x + j * 19 + 13, 9, 2, 94, '#995469')
    d.r(x + 2, 15, 83, 5, '#624165')
    d.r(x + 2, 18, 83, 1, '#f2be86')
    for (let j = -2; j <= 2; j++)
      d.line(x + 44, 14, x + 44 + j * 17, 13 - Math.sqrt(39 ** 2 - (j * 17) ** 2) * 1.32, '#a55b65', 2)
    d.oval(x + 44, 15, 12, 12, '#95546a')
    emblem(d, 3, x + 44, 15, 8, '#edc284')
    d.r(x - 14, -18, 11, 178, '#382340')
    d.r(x - 13, -16, 8, 178, '#743857')
    d.r(x - 12, -16, 2, 178, '#ba6963')
    d.r(x - 17, 23, 18, 8, plum)
    d.r(x - 17, 24, 18, 2, GOLD)
    d.r(x - 17, 29, 18, 1, brass)
    d.r(x - 8, -31, 1, 91, plum)
    lamp(d, x - 8, 55)
    const w = 55 + r(29),
      h = 36 + r(22)
    marble(d, x + 5, 99, w, 48)
    vitrine(d, x + 11, 99, w - 12, h)
    for (let j = 0; j < 3; j++) {
      gem(
        d,
        x + 24 + (j * (w - 39)) / 3,
        93,
        5 + r(4),
        10 + r(h - 19),
        ['#cc6866', '#887db6', '#469592', '#f29840'][i % 4],
        j * 6 - 7,
      )
    }
    gleam(d, x + 16, 104 - h, 3, white)
    d.r(x + w / 2 - 8, 116, 27, 9, brass)
    d.r(x + w / 2 - 7, 117, 25, 6, GOLD)
  }
  d.r(0, 136, w, 115, '#422541')
  d.r(0, -108, w, 258, '#20103245')
}
