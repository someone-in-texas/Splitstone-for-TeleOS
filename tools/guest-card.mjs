import {
  Ink,
  IVORY,
  PALE,
  ROSE,
  NIGHT,
  GOLD,
  MINT,
  SURF,
  colors,
  emblem,
  gleam,
  gem,
} from '../src/art/ink.ts'
import { text, fit, plate } from '../src/art/type.ts'
import { moon, ridge, train, skyDots, pine, trestle, lamp } from '../src/art/scenery.ts'
import { wordmark } from '../src/art/title.ts'
import { ball, chime } from '../src/art/lake.ts'
import { prop } from '../src/art/dash.ts'
import { geode } from '../src/art/arcade.ts'
import { rock } from '../src/art/rock.ts'
import { cart, rail } from '../src/art/river.ts'
import { defaults } from '../src/looks.ts'

// A phone-sized card. Guests can check the next game while the TV stays
// on the ballot. Everything is drawn with the cartridge's own painters.
export function guestCard() {
  const d = new Ink(1024, 1824)
  d.c.scale(2, 2)
  const navy = '#161636',
    sand = '#ffd886',
    brown = '#542d40'
  d.r(0, 0, 512, 912, NIGHT)
  d.save()
  d.clip(0, 0, 512, 142)
  d.gradient(0, 0, 512, 142, ['#111738', '#3f3b7f', '#df6f86', '#ffd68c'], 2)
  skyDots(d, 512, 94)
  moon(d, 438, 51, 31)
  ridge(d, 512, 130, 68, 104, ['#805481', '#be7485', '#544176'], 420)
  for (const x of [8, 23, 455, 496, 502]) pine(d, x, 155, 94 - (x % 40), '#292249')
  trestle(d, -4, 126, 534, 66, 46)
  train(d, 386, 126, 38)
  for (const x of [23, 113, 205, 297, 391, 482]) lamp(d, x, 133)
  d.blit(wordmark(), 21, 5, 335, 71)
  for (const x of [34, 177, 334]) gleam(d, x, 17 + (x % 9), 4)
  rock(d, defaults[0], 421, 127, 16, 'wave', -1, 1.13, true)
  rock(d, defaults[2], 464, 127, 7, 'cheer', -1, 1.1, true)
  d.end()
  d.r(0, 141, 512, 2, '#764367')
  text(d, 'ARCADE', 20, 155, GOLD, 2.5)
  fit(d, '1-4 PLAYERS   /   PRESS A TO JOIN', 492, 158, 331, MINT, 2, 'right')
  fit(d, 'Quick Mix plays three rounds. X toggles Practice.', 20, 182, 472, IVORY, 2)
  // A punched rail ticket doubles as the ballot legend.
  d.r(18, 209, 476, 74, '#ad5b47')
  d.r(18, 205, 476, 75, sand)
  for (const x of [18, 494]) d.oval(x, 243, 8, 8, NIGHT)
  for (let x = 27; x < 490; x += 8) for (const y of [210, 274]) d.r(x, y, 4, 1, '#eb964b')
  for (let y = 216; y < 274; y += 6) d.r(128, y, 1, 3, '#c16648')
  text(d, 'PARTY', 73, 220, brown, 2.5, 'center')
  text(d, 'NIGHT', 73, 245, brown, 2.5, 'center')
  fit(d, 'Vote   ← → Board    ↑ Guest    ↓ Undo', 144, 222, 331, NIGHT, 2)
  fit(d, 'A Next    X Retry    View Set list', 144, 248, 331, brown, 2)
  const games = [
    ['SPECIAL DELIVERY', MINT, 'Catch a geode. Match the cart.', 'B Load   X Pass   LB / RB Switch'],
    ['THE FLOOR IS BASALT', GOLD, 'Jump to a gold pillar with A.', 'Stomp with X to lift a friend.'],
    ['CRYSTAL RADIO', colors[3], 'B Arm   ← → Pick   ↑ Turn', 'Line up the beam. A sends it.'],
    ['MOONBALL', SURF, 'Get under the pod to catch it.', 'Tap A before a catch to aim high.', '75 sec'],
    ['TRESTLE DASH', ROSE, 'Tap as the sign reaches you.', 'A Jump   Y Duck   X Ring', '80 sec'],
    ['DAY TRIPS', GOLD, 'Try The Midnight Local together.', 'B Brace   ↑ ↓ Set rail   A Test'],
  ]
  for (const [i, [name, tone, first, second, time]] of games.entries()) {
    const y = 298 + i * 76
    if (i) d.r(19, y - 7, 474, 1, '#383555')
    d.save(20, y)
    plate(d, 0, 0, 119, 61, navy, '#50476e')
    d.save()
    d.clip(2, 2, 115, 57)
    d.gradient(0, 0, 119, 61, [['#372c59', '#923e53', '#18284c', '#244276', '#ec6674', '#2c2545'][i], navy])
    vignette(d, i)
    d.end()
    fit(d, name, 134, 2, time ? 232 : 336, tone, 2)
    if (time) text(d, time, 470, 3, PALE, 1.5, 'right')
    fit(d, first, 134, 24, 336, IVORY, 2)
    fit(d, second, 134, 44, 336, IVORY, 2)
    d.end()
  }
  d.r(0, 756, 512, 156, '#202045')
  d.r(0, 756, 512, 2, '#6d5375')
  const rows = [
    ['Pad', 'Move', 'A', 'B', 'X', 'Y', 'LB/RB', 'Menu'],
    ['Keys 1', 'WASD', 'Space', 'E', 'F', 'Shift', 'Q/R', 'Esc'],
    ['Keys 2', 'IJKL', 'H', 'Y', 'U', 'O', 'N/M', ']'],
  ]
  const cols = [47, 120, 190, 246, 287, 337, 407, 471]
  for (const [i, row] of rows.entries()) {
    const y = 772 + i * 26
    for (const [j, v] of row.entries())
      text(d, v, cols[j], y, [GOLD, IVORY, MINT][i], j === 0 ? 1.5 : 2, 'center')
  }
  d.r(20, 847, 472, 1, '#5a507f')
  fit(d, 'Standard pad shown. On Switch, swap X and Y.', 256, 858, 474, PALE, 1.5, 'center')
  fit(d, 'Menu then X opens Pip’s guide', 256, 880, 472, IVORY, 2, 'center')
  for (const j of [0, 1, 2, 3]) emblem(d, j, [25, 46, 466, 487][j], 887, 6, colors[j])
  return d
}

function vignette(d, i) {
  if (i === 0) {
    rail(d, 0, 52, 119)
    cart(d, 87, 53, 28, '#287c7b', 47)
    geode(d, 87, 37, 0, 22)
    rock(d, defaults[1], 29, 52, 38, 'run')
    geode(d, 50, 24, 0, 9)
  } else if (i === 1) {
    for (const [j, x] of [4, 44, 84].entries()) {
      const y = [50, 34, 26][j]
      d.r(x, y, 32, 46, NIGHT)
      d.r(x + 1, y + 1, 30, 44, '#625078')
      d.r(x, y, 32, 3, GOLD)
      d.r(x + 6, y + 4, 3, 42, '#98789c')
    }
    rock(d, defaults[2], 21, 51, 44, 'brace')
    rock(d, defaults[0], 62, 30, 6, 'jump', 1, 0.8)
    text(d, '↑', 99, 7, MINT, 2, 'center')
  } else if (i === 2) {
    for (const x of [10, 87, 105]) gem(d, x, 62, 9, 28 + (x % 13), '#553772', 8)
    d.path(MINT, [0, 42, 32, 42, 32, 17, 83, 17, 83, 42, 118, 42], 2)
    for (const [x, y] of [
      [32, 42],
      [32, 17],
      [83, 17],
      [83, 42],
    ]) {
      d.oval(x, y, 10, 10, NIGHT)
      d.oval(x, y, 8, 8, '#6763ae')
      const slope = (x === 32) === (y === 42) ? 1 : -1
      d.line(x - 5, y + 5 * slope, x + 4, y - 4 * slope, IVORY, 2)
    }
    gleam(d, 54, 17, 6)
  } else if (i === 3) {
    skyDots(d, 119, 49, 825)
    d.r(0, 51, 119, 15, '#357495')
    for (let x = 4; x < 120; x += 17) d.r(x, 52 + (x % 4), 11, 1, SURF)
    chime(d, { idx: 1, x: 31, y: 24, flash: 4 }, 22, true)
    d.line(31, 1, 31, 3, GOLD)
    ball(d, 76, 17, 0, 7, true)
    rock(d, defaults[0], 92, 54, 19, 'jump', -1, 0.8)
  } else if (i === 4) {
    ridge(d, 119, 48, 34, 48, ['#752f60', '#bc4365', '#44315f'], 86)
    d.r(0, 53, 119, 15, NIGHT)
    d.r(0, 53, 119, 2, GOLD)
    rock(d, defaults[3], 29, 52, 1, 'run')
    d.save(81, 53, 0.74)
    prop(d, 0, 0, 0, 38)
    d.end()
  } else {
    for (const j of [0, 1, 2]) {
      const y = 15 + 16 * j
      d.path(j === 0 ? MINT : '#64536f', [0, 47, 35, 47, 82, y, 119, y], 3)
    }
    lamp(d, 97, 13)
    rock(d, defaults[1], 25, 49, 12, 'brace')
    d.oval(46, 48, 6, 6, NIGHT)
    d.line(46, 48, 58, 23, GOLD, 3)
    d.oval(59, 22, 6, 6, NIGHT)
    d.oval(59, 22, 4, 4, ROSE)
  }
}
