import { purl } from './purl.ts'
import { Ink, NIGHT, GOLD, IVORY, MINT, SURF, ROSE, gleam, emblem } from './ink.ts'
import { headroom, pip, rock } from './rock.ts'
import { cast, type Bubble, type Role } from '../play/story.ts'
import type { Hero } from '../play/world.ts'

const ice = '#fffcf1',
  peach = '#ffe5bf',
  brass = '#c26d42',
  plum = '#552b51',
  wine = '#ae335c',
  blush = '#f5948c'

// A 48-pixel cabinet portrait. The uniform sits behind the chin so each
// head can have its own silhouette and a slight nod as a line begins.
function jacket(d: Ink, coat: string, shadow: string, lapel: string) {
  d.poly(NIGHT, [3, 48, 6, 41, 16, 36, 16, 33, 31, 33, 34, 37, 42, 41, 45, 48])
  d.poly(shadow, [5, 48, 8, 41, 18, 36, 31, 36, 39, 41, 43, 48])
  d.poly(coat, [9, 48, 11, 41, 19, 37, 31, 38, 37, 42, 39, 48])
  d.poly(lapel, [13, 38, 21, 35, 29, 37, 26, 48, 19, 42, 20, 41])
  d.poly(IVORY, [21, 38, 31, 36, 26, 46])
  d.poly(lapel, [33, 36, 38, 39, 33, 41, 35, 42, 27, 48])
  d.line(6, 44, 11, 40, lapel)
  d.oval(27, 45, 2, 2, NIGHT)
  d.oval(27, 45, 1, 1, GOLD)
}
function eye(d: Ink, x: number, y: number, blink: boolean, brow = NIGHT) {
  if (blink) {
    d.r(x - 2, y, 5, 2, brow)
    d.dot(x - 3, y - 1, brow)
    return
  }
  d.oval(x, y, 3, 4, brow)
  d.oval(x, y + 1, 2, 3, NIGHT)
  d.r(x - 1, y - 2, 2, 2, ice)
  d.dot(x + 1, y + 2, '#7494cb')
}
function venn(d: Ink, blink: boolean, t: number) {
  // A meticulous ermine, with one magnifying lens on a gold chain.
  const lilac = '#c29eda',
    velvet = '#542d83',
    purple = '#8b47ad',
    berry = '#ed4985'
  jacket(d, velvet, '#321c53', purple)
  d.oval(22, 24, 17, 15, NIGHT)
  d.oval(22, 24, 16, 14, lilac)
  d.oval(25, 24, 13, 13, ice)
  d.poly(ice, [9, 25, 18, 13, 35, 15, 35, 23, 42, 28, 42, 32, 29, 36, 15, 31, 9, 32])
  d.oval(36, 31, 7, 4, NIGHT)
  d.oval(36, 30, 7, 4, ice)
  d.r(28, 33, 11, 2, peach)
  d.path(plum, [30, 31, 34, 32, 38, 30])
  for (const x of [21, 34]) {
    eye(d, x, 24, blink, plum)
    d.line(x - 3, 19, x + 2, 17, velvet)
  }
  d.r(37, 24, 3, 1, plum)
  d.dot(39, 23, plum)
  d.r(15, 29, 5, 2, blush)
  d.oval(40, 28, 4, 2, plum)
  d.r(38, 27, 3, 1, ROSE)
  d.oval(21, 24, 7, 7, '#69bbfa32')
  d.ring(21, 24, 7, 7, brass, 2)
  d.ring(21, 24, 7, 7, GOLD)
  d.path(ice, [15, 23, 16, 21, 18, 20])
  d.path(brass, [16, 30, 13, 36, 10, 41, 8, 48])
  for (let i = 0; i < 4; i++) d.r(15 - i * 2, 31 + i * 4, 2, 2, GOLD)
  d.oval(9, 17, 7, 7, NIGHT)
  d.oval(9, 17, 6, 6, ice)
  d.oval(9, 17, 4, 4, blush)
  d.oval(10, 17, 3, 3, '#c25b82')
  d.poly(NIGHT, [10, 11, 6, 4, 8, 2, 26, 0, 34, 9, 39, 9, 39, 12, 21, 16, 8, 16, 5, 14])
  d.poly(velvet, [12, 12, 8, 4, 24, 1, 33, 10, 23, 14])
  d.line(9, 4, 22, 2, purple, 2)
  d.line(13, 10, 30, 7, berry, 2)
  d.line(8, 14, 37, 10, purple, 2)
  for (let j = 0; j < 3; j++) d.oval(8 + j * 2, 5 + j, 2, 4, j === 1 ? ROSE : berry)
  emblem(d, 3, 15, 12, 4, NIGHT)
  emblem(d, 3, 15, 12, 3, SURF)
  d.r(14, 10, 2, 2, ice)
  d.oval(31, 36, 2, 2, GOLD)
  d.oval(31, 36, 1, 1, MINT)
  for (let i = 0; i < 6; i++) d.oval(14 + i * 3, 36 + [0, 1, 2, 2, 2, 1][i], 1, 1, ice)
  gleam(d, 26, 19, t % 137 < 9 ? 2 : 1, ice)
}
function orr(d: Ink, blink: boolean) {
  const slate = '#595878',
    silver = '#a4abc3',
    soot = '#26243c',
    cap = '#ff9237'
  jacket(d, cap, '#8d3e27', GOLD)
  d.oval(23, 25, 19, 16, NIGHT)
  d.oval(23, 25, 18, 15, slate)
  for (const x of [6, 38]) {
    d.oval(x, 16, 5, 6, NIGHT)
    d.oval(x, 16, 4, 5, silver)
    d.oval(x, 17, 3, 4, soot)
  }
  d.poly(
    silver,
    [5, 22, 21, 15, 38, 18, 42, 30, 39, 36, 20, 39, 7, 35, 3, 32, 7, 32, 2, 29, 6, 28, 2, 24, 6, 24],
  )
  d.poly(ice, [6, 24, 14, 18, 37, 20, 39, 33, 31, 37, 21, 38, 9, 31, 4, 30, 8, 29])
  for (const x of [17, 34]) {
    d.oval(x, 25, 7, 6, soot)
    d.oval(x, 26, 4, 4, silver)
    eye(d, x + 1, 25, blink)
    d.line(x - 5, 21, x + 3, 20, ice, 2)
  }
  d.oval(28, 32, 10, 5, slate)
  d.oval(28, 31, 9, 5, ice)
  d.poly(silver, [27, 32, 21, 29, 13, 33, 8, 38, 18, 37, 25, 35, 30, 35, 36, 37, 44, 36, 38, 31, 33, 30])
  d.path(ice, [11, 35, 20, 30, 25, 30], 2)
  d.line(32, 30, 41, 34, ice, 2)
  d.oval(29, 30, 5, 3, NIGHT)
  d.r(26, 28, 5, 1, slate)
  d.oval(28, 37, 3, 1, NIGHT)
  d.oval(21, 14, 17, 12, NIGHT)
  d.oval(21, 14, 16, 11, brass)
  d.oval(20, 12, 15, 9, cap)
  d.line(10, 9, 15, 5, GOLD, 3)
  d.r(18, 1, 8, 16, NIGHT)
  d.r(19, 2, 6, 14, cap)
  d.r(19, 3, 2, 8, GOLD)
  d.r(3, 14, 40, 5, NIGHT)
  d.r(4, 14, 38, 3, cap)
  d.r(5, 14, 36, 1, IVORY)
  d.oval(26, 13, 6, 6, soot)
  d.oval(26, 13, 5, 5, slate)
  d.oval(26, 13, 4, 4, GOLD)
  d.oval(25, 12, 3, 3, ice)
  d.r(13, 40, 3, 8, IVORY)
  d.r(36, 41, 3, 7, IVORY)
}
function clerk(d: Ink, blink: boolean) {
  const brown = '#743644',
    rust = '#c05a44',
    orange = '#f08a4f'
  jacket(d, '#386775', '#243457', MINT)
  d.oval(23, 22, 20, 18, NIGHT)
  d.oval(23, 22, 19, 17, brown)
  d.oval(24, 21, 18, 16, rust)
  for (const [x, dir] of [
    [4, 1],
    [42, -1],
  ]) {
    d.poly(NIGHT, [x, 3, x + dir * 14, 11, x + dir * 5, 21])
    d.poly(rust, [x + dir * 2, 6, x + dir * 12, 11, x + dir * 5, 16])
  }
  for (const x of [15, 33]) {
    d.oval(x, 23, 10, 12, peach)
    d.oval(x, 22, 8, 10, ice)
    d.oval(x, 23, 8, 7, plum)
    d.oval(x, 23, 7, 6, GOLD)
    eye(d, x + 1, 22, blink, brown)
    d.ring(x, 26, 8, 7, NIGHT)
    d.line(x - 6, 29, x - 2, 31, '#5b9baf')
  }
  d.poly(NIGHT, [19, 27, 24, 24, 29, 27, 24, 35])
  d.poly(orange, [20, 27, 24, 26, 28, 27, 24, 33])
  d.r(22, 27, 4, 2, GOLD)
  d.path(brown, [7, 13, 14, 12, 23, 16, 32, 12, 40, 13], 2)
  for (let i = 0; i < 3; i++) {
    d.line(16 + i * 5, 9, 18 + i * 5, 11, orange, 2)
    d.line(15 + i * 7, 33, 17 + i * 7, 35, rust, 2)
  }
  d.poly(NIGHT, [13, 38, 17, 39, 23, 41, 33, 37, 34, 46, 24, 44, 13, 47])
  d.poly(wine, [14, 40, 23, 42, 33, 39, 32, 44, 24, 43, 15, 45])
  d.oval(24, 42, 3, 3, ROSE)
  d.line(39, 43, 45, 21, NIGHT, 3)
  d.line(40, 43, 46, 21, GOLD)
  d.line(44, 27, 46, 21, ice, 2)
}
function nell(d: Ink, blink: boolean) {
  // Graphite on the cuff, a pencil behind one tiny ear.
  const fur = '#69445a',
    light = '#ae6874',
    black = '#301e3e',
    apron = '#298487'
  jacket(d, apron, '#194166', MINT)
  d.oval(21, 24, 17, 17, NIGHT)
  d.oval(21, 24, 16, 16, fur)
  d.oval(22, 21, 15, 13, light)
  d.oval(24, 24, 15, 12, fur)
  d.poly(black, [5, 17, 7, 7, 12, 11, 15, 3, 21, 8, 28, 3, 27, 7, 35, 5, 30, 14, 19, 18, 16, 15, 13, 19])
  d.path(light, [10, 14, 10, 10, 15, 14, 16, 8, 20, 10], 2)
  d.line(8, 34, 4, 7, NIGHT, 4)
  d.line(9, 33, 5, 9, GOLD, 2)
  d.poly(peach, [5, 11, 6, 4, 8, 11])
  d.r(5, 3, 2, 4, NIGHT)
  d.r(9, 30, 4, 4, ROSE)
  d.oval(11, 25, 5, 6, NIGHT)
  d.oval(11, 25, 4, 5, light)
  d.oval(12, 25, 2, 3, fur)
  d.oval(28, 32, 11, 6, black)
  d.oval(29, 31, 11, 6, peach)
  d.r(26, 34, 7, 1, black)
  d.dot(25, 33, black)
  d.r(33, 28, 6, 2, blush)
  for (const x of [21, 35]) {
    d.oval(x, 21, 7, 7, NIGHT)
    d.oval(x, 21, 6, 6, brass)
    d.oval(x, 21, 5, 5, '#71bbb5')
    eye(d, x + 1, 21, blink)
    d.line(x - 4, 21, x - 1, 18, ice)
  }
  d.oval(37, 28, 6, 4, plum)
  d.oval(38, 27, 5, 3, '#eb7390')
  d.r(37, 25, 4, 1, ice)
  for (const [x, y] of [
    [17, 28],
    [20, 30],
    [22, 28],
    [16, 31],
  ])
    d.r(x, y, 2, 2, black)
  d.r(17, 39, 5, 10, black)
  d.r(18, 39, 3, 10, '#4c4161')
  d.dot(19, 42, IVORY)
  d.r(32, 38, 4, 10, black)
  d.r(33, 38, 2, 10, brass)
  d.line(39, 38, 41, 46, black, 3)
  d.r(38, 42, 6, 4, GOLD)
  d.r(36, 46, 10, 2, black)
}
function pella(d: Ink, blink: boolean, t: number) {
  const navy = '#1d3162',
    blue = '#255cb4',
    aqua = '#24b2c0'
  jacket(d, blue, navy, SURF)
  d.poly(
    NIGHT,
    [11, 34, 3, 34, 7, 26, 1, 26, 7, 16, 2, 14, 13, 10, 10, 8, 24, 4, 37, 13, 40, 26, 36, 34, 26, 42, 15, 37],
  )
  d.poly(blue, [9, 32, 5, 33, 10, 23, 4, 24, 11, 16, 7, 14, 19, 11, 30, 9, 37, 17, 36, 32, 25, 40, 16, 36])
  d.oval(22, 22, 15, 14, aqua)
  d.oval(25, 26, 14, 12, ice)
  d.oval(21, 32, 9, 6, peach)
  d.poly(navy, [3, 14, 20, 9, 11, 5, 27, 4, 25, 1, 36, 7, 38, 15, 26, 11, 16, 16])
  d.poly(SURF, [8, 13, 25, 8, 16, 6, 27, 5, 34, 9, 35, 12, 25, 10, 16, 13])
  for (let i = 0; i < 3; i++) {
    d.line(6 + i * 2, 21 + i * 5, 16 + i * 2, 18 + i * 4, navy, 2)
    d.line(6 + i * 2, 20 + i * 5, 14 + i * 2, 18 + i * 4, SURF)
  }
  d.oval(25, 21, 11, 8, navy)
  d.oval(26, 21, 10, 7, ice)
  d.oval(27, 21, 6, 6, blue)
  eye(d, 28, 21, blink)
  d.ring(26, 21, 10, 8, '#643254', 2)
  d.ring(26, 21, 10, 8, GOLD)
  d.line(17, 18, 21, 15, ice)
  d.line(33, 16, 35, 18, ice)
  d.r(18, 29, 5, 2, ROSE)
  d.poly(NIGHT, [31, 25, 36, 22, 47, 28, 32, 34, 28, 32])
  d.poly('#ff8451', [31, 27, 36, 24, 45, 28, 32, 32])
  d.line(33, 26, 43, 27, GOLD)
  d.line(31, 29, 43, 28, brass)
  d.poly(plum, [9, 36, 17, 34, 25, 39, 35, 35, 32, 43, 17, 47])
  d.line(13, 37, 22, 42, ROSE, 2)
  emblem(d, 3, 24, 42, 5, NIGHT)
  emblem(d, 3, 24, 42, 4, MINT)
  gleam(d, 25, 41, t % 123 < 12 ? 2 : 1, ice)
}
function via(d: Ink, blink: boolean) {
  const fur = '#e4a282',
    shadow = '#af5e68',
    blue = '#394c8f',
    edge = '#818bd2'
  jacket(d, blue, '#1b2450', GOLD)
  for (const [x, a] of [
    [16, 4],
    [31, 40],
  ]) {
    d.line(x - 4, 18, a - 3, 4, NIGHT, 7)
    d.oval(a, 5, 4, 5, NIGHT)
    d.line(x - 3, 17, a - 3, 4, fur, 6)
    d.oval(a, 6, 3, 5, fur)
    d.line(x, 16, a, 4, wine, 2)
  }
  d.oval(24, 26, 16, 14, NIGHT)
  d.oval(24, 26, 15, 13, shadow)
  d.oval(25, 25, 14, 12, fur)
  d.oval(25, 32, 12, 6, peach)
  for (const x of [19, 33]) {
    eye(d, x, 25, blink, plum)
    d.line(x - 2, 20, x + 1, 19, plum)
  }
  d.r(12, 30, 6, 2, blush)
  d.r(23, 33, 6, 2, plum)
  d.r(25, 34, 2, 3, ice)
  d.oval(26, 30, 3, 2, plum)
  d.r(25, 29, 3, 1, ROSE)
  for (const y of [30, 33]) {
    d.line(4, 2 * y - 31, 17, y, plum)
    d.line(36, y, 44, 2 * y - 31, plum)
  }
  d.poly(NIGHT, [5, 10, 19, 5, 32, 7, 41, 12, 36, 20, 12, 20])
  d.poly(blue, [7, 11, 19, 7, 31, 8, 39, 12, 34, 18, 13, 18])
  d.line(9, 11, 21, 7, edge)
  d.line(21, 7, 34, 10, edge)
  d.r(11, 15, 28, 4, NIGHT)
  d.r(12, 15, 25, 2, GOLD)
  d.r(25, 17, 17, 2, NIGHT)
  d.oval(26, 13, 4, 4, plum)
  d.oval(26, 13, 3, 3, GOLD)
  d.r(24, 12, 5, 1, brass)
  d.r(25, 14, 3, 1, brass)
  d.dot(25, 11, ice)
  d.r(9, 42, 6, 2, GOLD)
  d.r(37, 42, 4, 2, GOLD)
}
function exhibit(d: Ink, id: Role | undefined, t: number) {
  if (id === 'speaker') {
    d.poly(NIGHT, [4, 19, 19, 19, 36, 7, 36, 41, 19, 29, 4, 29])
    d.poly(brass, [6, 20, 18, 20, 35, 9, 35, 38, 18, 27, 6, 27])
    d.oval(35, 24, 7, 16, NIGHT)
    d.oval(35, 24, 6, 15, GOLD)
    d.oval(36, 24, 4, 13, plum)
    d.line(17, 20, 31, 13, IVORY, 2)
    d.r(7, 18, 6, 12, GOLD)
    d.r(14, 29, 5, 8, brass)
    d.r(11, 36, 15, 4, GOLD)
    d.ring(39, 24, 4 + (t % 12) / 3, 7, MINT)
    return
  }
  if (id === 'tag') {
    d.ring(13, 12, 9, 7, brass, 2)
    d.ring(13, 12, 9, 7, GOLD)
  }
  d.r(10, 10, 29, 33, NIGHT)
  d.r(10, 9, 27, 32, brass)
  d.r(11, 9, 26, 30, GOLD)
  d.r(11, 9, 25, 29, peach)
  d.r(11, 9, 24, 2, ice)
  d.r(13, 12, 4, 4, brass)
  d.r(14, 13, 2, 2, NIGHT)
  d.r(20, 12, 13, 2, wine)
  if (id === 'scratch') {
    for (let i = 0; i < 5; i++) d.line(14 + i * 4, 25, 18 + i * 4, 18, plum, 2)
    d.path(brass, [15, 31, 31, 31, 28, 28], 2)
    d.line(31, 31, 28, 34, brass, 2)
  } else {
    for (let i = 0; i < 4; i++) d.r(14, 18 + i * 4, 15 + (i % 2) * 4, 1, brass)
    d.oval(32, 33, 6, 6, wine)
    d.oval(32, 33, 5, 5, ROSE)
    emblem(d, 3, 32, 33, 4, wine)
    emblem(d, 3, 32, 33, 2, IVORY)
  }
}

export function speakerRole(line: Bubble, party: Hero[]): Role | undefined {
  if (line.role !== undefined) return line.role
  // Older saves have only a printed name.
  const found = (Object.keys(cast) as (keyof typeof cast)[]).find((k) => cast[k] === line.speaker)
  if (found) return found
  const who = party.find((p) => p.name === line.speaker)
  return who?.id
}
export function portrait(d: Ink, id: Role | undefined, party: Hero[], t: number) {
  d.clip(0, 0, 48, 48)
  d.gradient(0, 0, 48, 48, id === 'pip' ? ['#392253', '#895153'] : ['#222148', '#4c3e67'], 2)
  d.oval(24, 26, 22, 22, '#f4b7dc20')
  const blink = t % 169 >= 161
  if (typeof id === 'number') {
    // Leave room for even the chef's toque on a tower of pebbles.
    const look = party[id].look,
      scale = Math.min(1, 42 / headroom(look))
    rock(d, look, 24, 44, t, t > 0 && t < 17 ? 'wave' : 'idle', 1, scale)
  } else if (id === 'pip') {
    pip(d, 22, 36, t, t > 0 && t < 17 ? 'wave' : 'idle', 1.29)
    gleam(d, 10, 12, 2, IVORY)
    gleam(d, 40, 10, 3, GOLD)
  } else {
    d.save(0, t > 0 && t < 12 ? 1 : 0)
    switch (id) {
      case 'purl':
        purl(d, 23, 47, t)
        break
      case 'venn':
        venn(d, blink, t)
        break
      case 'orr':
        orr(d, blink)
        break
      case 'clerk':
        clerk(d, blink)
        break
      case 'via':
        via(d, blink)
        break
      case 'nell':
        nell(d, blink)
        break
      case 'pella':
        pella(d, blink, t)
        break
      default:
        exhibit(d, id, t)
    }
    d.end()
  }
}
