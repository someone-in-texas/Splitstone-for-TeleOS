// A wide jacket for the repository, drawn at the game's native pixel grid.
import { Ink, NIGHT, IVORY, GOLD, MINT, gem, gleam } from '../src/art/ink.ts'
import {
  blossom,
  cliff,
  cloud,
  grass,
  lamp,
  moon,
  pine,
  ridge,
  skyDots,
  train,
  trestle,
} from '../src/art/scenery.ts'
import { rock } from '../src/art/rock.ts'
import { wordmark } from '../src/art/title.ts'
import { text } from '../src/art/type.ts'
import { defaults } from '../src/looks.ts'
import { seeded } from '../src/util.ts'

export function banner() {
  const d = new Ink(640, 320),
    r = seeded(715)
  d.gradient(0, 0, 640, 225, ['#090e31', '#252263', '#643581', '#ce5486', '#ff9274', '#ffd18e'], 2)
  skyDots(d, 640, 137)
  moon(d, 584, 82, 28)
  for (let i = 0; i < 14; i++) {
    const high = i < 7
    cloud(
      d,
      r(780) - 140,
      (high ? 75 : 129) + r(35),
      52 + r(141),
      5 + r(13),
      high ? '#803d86' : '#de6383',
      high ? '#c96398' : '#ffac83',
      133 + i,
    )
  }
  ridge(d, 640, 224, 100, 170, ['#984278', '#d86580', '#ffad84'], 423)
  ridge(d, 640, 234, 92, 150, ['#422959', '#773973', '#b4557c'], 268, true)
  ridge(d, 640, 237, 57, 127, ['#191a43', '#382755'], 240, true)
  for (const x of [70, 114, 141, 177, 197, 429, 451, 484, 568]) {
    pine(d, x, 241, 53 + ((x * 19) % 38), '#1b183c', '#502959')
  }
  trestle(d, -4, 196, 653, 47, 54)
  d.save(451, 196, 0.84)
  train(d, 0, 0, 36)
  d.end()
  for (let x = 48; x < 600; x += 54) lamp(d, x, 203)
  d.gradient(0, 234, 640, 86, ['#fb906d', '#9f4c81', '#404684', '#173353', '#121a43'], 2)
  for (let j = 0; j < 430; j++) {
    const x = 200 + r(229),
      y = 234 + r(88)
    const light = Math.abs(x - 320) < 7 + (y - 234) * 0.38
    d.r(x, y, 1 + r(18), 1, light ? (j % 2 ? GOLD : '#ffa55d') : j % 2 ? '#524984' : '#775490')
  }
  for (const sign of [1, -1]) {
    d.save(sign > 0 ? 0 : 640, 0, sign, 1)
    for (const x of [0, 22, 38, 74, 94, 122, 148]) {
      pine(d, x, 256, 71 + r(39) + Math.max(0, 89 - x), '#13142f', '#4f3160')
    }
    d.r(71, 177, 5, 81, NIGHT)
    d.r(72, 179, 2, 78, '#8b4452')
    d.r(65, 174, 28, 4, NIGHT)
    d.r(66, 174, 26, 1, '#d16e52')
    d.line(73, 193, 89, 177, NIGHT, 3)
    d.r(88, 176, 2, 12, NIGHT)
    lamp(d, 89, 194)
    const mineral = ['#0c122c', '#191b38', '#30244a', '#523661', '#925077']
    for (const [x, y, w] of [
      [0, 252, 162],
      [162, 271, 84],
      [246, 291, 22],
      [268, 309, 13],
    ]) {
      cliff(d, x, y, w, 327 - y, mineral, 322 + x + sign)
      d.r(x, y - 3, w, 5, '#754054')
      d.r(x, y - 3, w, 2, '#e08459')
      for (let j = x + 1; j < x + w - 5; j += 4 + r(8)) {
        grass(d, j, y - 3, 4 + r(9), '#2b595c', '#77ad78')
        if (r() > 0.67) blossom(d, j + 2, y - 4, '#ff9b67')
      }
    }
    for (const x of [0, 19, 35, 48, 55, 68]) {
      gem(d, x, 259, 5 + r(7), 14 + r(31), r() > 0.47 ? '#6785d8' : '#40d8c9', r(21) - 7)
    }
    d.halo(32, 242, 42, '#51cadc', 0.35)
    d.end()
  }
  for (const [i, x] of [124, 206, 434, 516].entries()) {
    const y = i === 0 || i === 3 ? 249 : 268
    d.oval(x, y, 28, 4, NIGHT)
    rock(d, defaults[i], x, y, 12 + i * 6, ['idle', 'wave', 'cheer', 'idle'][i], i < 2 ? 1 : -1, 1.72, true)
  }
  // The folded invitation drifts between the banks.
  d.save(320, 276)
  d.halo(0, -12, 65, '#ffb22e', 0.53)
  d.oval(0, 2, 44, 4, '#342342')
  d.poly(NIGHT, [-39, -23, -13, -14, 1, -34, 16, -13, 40, -23, 22, 2, -22, 2])
  d.poly('#f39e55', [-33, -19, -10, -11, 1, -31, 15, -11, 35, -19, 20, 0, -20, 0])
  d.poly(IVORY, [-34, -19, 15, 0, -20, 0])
  d.poly('#ffe986', [35, -19, 20, 0, -14, 0])
  d.poly(IVORY, [1, -31, 2, -10, -12, -10])
  d.line(-34, -19, 0, -6, '#ffffe3', 2)
  d.line(35, -19, 1, -6, '#fff7d9', 2)
  d.oval(1, -7, 5, 5, '#a43649')
  d.oval(1, -8, 4, 4, '#f0574c')
  gleam(d, 1, -8, 2, GOLD)
  for (const x of [-42, -28, -7, 11, 30]) d.r(x, 6 + r(7), 4 + r(12), 1, IVORY)
  d.end()
  d.blit(wordmark(), 87, 13)
  text(d, 'THE FIFTH NOTE', 320, 113, IVORY, 2, 'center', NIGHT, 3)
  for (const sign of [-1, 1]) {
    d.r(320 + sign * 153 - 26, 119, 53, 1, GOLD)
    gem(d, 320 + sign * 115, 125, 3, 11, MINT)
  }
  for (const [x, y] of [
    [95, 36],
    [286, 26],
    [426, 50],
    [543, 39],
    [33, 67],
    [306, 219],
    [340, 232],
    [252, 265],
    [384, 252],
    [525, 131],
    [73, 103],
    [331, 293],
  ]) {
    gleam(d, x, y, 3, IVORY)
  }
  return d
}
