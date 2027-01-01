import { Ink, NIGHT, IVORY, GOLD, MINT, mix, round, gem, gleam } from './ink.ts'
import { cliff, pine, cloud, moon, skyDots, trestle, train, lamp, grass, blossom, ridge } from './scenery.ts'
import { rock, pip } from './rock.ts'
import { seeded, wrap } from '../util.ts'
import { defaults, type Look } from '../looks.ts'
import { text } from './type.ts'
import { opening, passing, waving, type TitleSequence } from './twilight.ts'
// Chisel outlines in a ten-unit cap grid. Nested paths cut out the counters.
const cuts: Record<string, number[][]> = {
  S: [[1, 0, 7, 0, 7, 2, 2, 2, 2, 4, 6, 4, 7, 5, 7, 9, 6, 10, 0, 10, 0, 8, 5, 8, 5, 6, 1, 6, 0, 5, 0, 1]],
  P: [
    [0, 0, 6, 0, 7, 1, 7, 6, 6, 7, 2, 7, 2, 10, 0, 10],
    [2, 2, 5, 2, 5, 5, 2, 5],
  ],
  L: [[0, 0, 2, 0, 2, 8, 6, 8, 6, 10, 0, 10]],
  I: [[0, 0, 4, 0, 4, 1, 3, 2, 3, 8, 4, 9, 4, 10, 0, 10, 0, 9, 1, 8, 1, 2, 0, 1]],
  T: [[0, 0, 7, 0, 7, 2, 4.6, 2, 4.6, 10, 2.4, 10, 2.4, 2, 0, 2]],
  O: [
    [1.4, 0, 5.6, 0, 7, 1.4, 7, 8.6, 5.6, 10, 1.4, 10, 0, 8.6, 0, 1.4],
    [2.2, 2.6, 2.8, 2, 4.5, 2, 4.9, 2.5, 4.9, 7.6, 4.4, 8, 2.7, 8, 2.2, 7.4],
  ],
  N: [[0, 0, 2.3, 0, 5, 5.5, 5, 0, 7, 0, 7, 10, 4.8, 10, 2, 4.5, 2, 10, 0, 10]],
  E: [[0, 0, 6, 0, 6, 2, 2, 2, 2, 4, 5.3, 4, 5.3, 6, 2, 6, 2, 8, 6, 8, 6, 10, 0, 10]],
}
let logo: Ink | undefined
export function wordmark() {
  if (logo) return logo
  const mask = new Ink(464, 98),
    d = new Ink(mask.w, mask.h),
    r = seeded(9085)
  let x = 9
  const starts: number[] = []
  for (const [i, ch] of [...'SPLITSTONE'].entries()) {
    const y = [17, 14, 12, 10, 9, 9, 10, 12, 14, 17][i]
    const scale = i === 0 || i === 9 ? 6.5 : 6
    starts.push(x)
    for (const [n, points] of cuts[ch].entries()) {
      mask.c.globalCompositeOperation = n ? 'destination-out' : 'source-over'
      mask.poly(
        IVORY,
        points.map((v, j) => (j % 2 ? round(y + v * scale) : round(x + v * scale))),
      )
    }
    x += [51, 47, 41, 29, 47, 47, 47, 47, 47, 45][i]
  }
  const data = mask.c.getImageData(0, 0, d.w, d.h).data
  const on = (x: number, y: number) => !!data[(x + y * d.w) * 4 + 3]
  // Deep cobalt outline, copper extrusion and polished limestone faces.
  for (let y = 0; y < d.h; y++)
    for (let x = 0; x < d.w; x++) {
      if (on(x, y)) continue
      let c = ''
      for (const dy of [0, 4, 9, 12])
        if (
          on(x, y - dy - 4) ||
          on(x, y - dy + 4) ||
          on(x - 4, y - dy) ||
          on(x + 4, y - dy) ||
          on(x + 3, y - dy - 3) ||
          on(x - 3, y - dy - 3) ||
          on(x - 3, y - dy + 3) ||
          on(x + 3, y - dy + 3)
        ) {
          c = '#0c102b'
          break
        }
      if (on(x, y - 9) || on(x, y - 5) || on(x, y - 2)) c = '#6b3147'
      if (on(x, y - 6) || on(x, y - 2)) c = x % 32 < 6 ? '#ff9949' : '#bb5251'
      if (on(x + 1, y) || on(x - 1, y) || on(x, y + 1)) c = '#55324b'
      if (c) d.dot(x, y, c)
    }
  for (let y = 0; y < d.h; y++)
    for (let x = 0; x < d.w; x++) {
      if (!on(x, y)) continue
      const yy = y - ((x - 230) / 82) ** 2,
        dx = Math.sin(x * 0.078) * 1.5
      let c =
        yy < 23
          ? '#fff9c7'
          : yy < 37 + dx
            ? '#ffe99c'
            : yy < 51 + dx
              ? '#ffcf69'
              : yy < 63 + dx
                ? '#ffb34a'
                : '#ec7840'
      if (r() < 0.038) c = mix(c, r() > 0.44 ? '#fff9c0' : '#b7554a', 0.37)
      if (!on(x + 3, y) || !on(x, y + 4)) c = '#d56a3e'
      if (!on(x + 1, y) || !on(x, y + 2)) c = '#9e4641'
      if (!on(x - 2, y) || !on(x, y - 3)) c = IVORY
      if (!on(x - 1, y) || !on(x, y - 1)) c = '#ffffef'
      d.dot(x, y, c)
    }
  for (const [x, y, s] of [
    [25, 17, 1],
    [107, 12, 1],
    [158, 70, -1],
    [219, 9, -1],
    [257, 70, -1],
    [371, 74, -1],
    [434, 17, -1],
  ]) {
    let X = x,
      Y = y
    for (let i = 0; i < 13; i++) {
      const sign = y > 50 ? -1 : 1
      for (let j = -1; j <= 1; j++)
        if (on(X + j, Y)) d.dot(X + j, Y, j === 1 ? '#ffea9a' : i < 4 ? '#793648' : '#bc643f')
      Y += sign
      X += i < 4 ? s : i < 8 ? -s : s
    }
  }
  for (const [x, y] of [
    [9, 29],
    [61, 17],
    [113, 64],
    [249, 14],
    [378, 16],
    [418, 36],
  ]) {
    if (on(x + 2, y)) d.r(x, y, 6, 1, IVORY)
  }
  gem(d, 337, 58, 6, 28, '#44efcf', 3)
  gleam(d, 339, 35, 3, '#fffce0')
  logo = d
  return d
}
const titleCliff = ['#0c1025', '#1a1a34', '#27214a', '#463362', '#86496a']
function crag(d: Ink, x: number, y: number, w: number, h: number, seed: number) {
  const r = seeded(seed)
  cliff(d, x, y, w, h, titleCliff, seed)
  for (let i = x; i < x + w; i++) {
    const a = Math.floor(r(4))
    d.r(i, y - 2, 1, 3 + a, '#604361')
    d.r(i, y - 2, 1, 2 + a * 0.47, '#a65363')
    if (r() > 0.5) d.dot(i, y - 2, '#ed9862')
  }
  for (let i = 2; i < w - 4; i += 5 + r(12)) {
    if (r() < 0.63) grass(d, x + i, y - 2, 3 + r(11), '#30545a', '#529975')
    if (r() < 0.19) blossom(d, x + i, y - 2, '#ed7159')
  }
}
function canyon(d: Ink) {
  const r = seeded(34879)
  d.gradient(0, 0, 640, 247, ['#0b143a', '#202061', '#49337d', '#a24985', '#fa7c75', '#ffc17b'], 3)
  skyDots(d, 640, 146)
  moon(d, 545, 67, 34)
  for (let j = 0; j < 17; j++) {
    const x = r(691) - 57,
      y = 60 + r(110)
    cloud(
      d,
      x,
      y,
      60 + r(168),
      8 + r(13),
      y < 96 ? '#514286' : y < 125 ? '#944385' : '#df6383',
      y < 106 ? '#9660ae' : '#ff9a87',
      j + 37,
    )
  }
  ridge(d, 640, 212, 89, 146, ['#823976', '#a2477c', '#ef877e'], 893)
  ridge(d, 640, 235, 101, 176, ['#472d66', '#68306f', '#b35689'], 156)
  ridge(d, 640, 235, 76, 156, ['#282451', '#3a2c5d'], 234, true)
  d.gradient(0, 235, 640, 125, ['#584278', '#313264', '#25315e', '#151632'], 2)
  for (let j = 0; j < 225; j++) {
    const x = r(640),
      y = 236 + r(102)
    d.r(x, y, r(36), 1, x > 257 && x < 398 ? '#895481' : '#414075')
  }
  for (let i = 0; i < 9; i++) {
    const x = i * 79 + 22,
      y = 198 + r(46)
    pine(d, x, y + 40, 50 + r(66), '#16183e', '#312950')
  }
  for (const i of [-1, 1]) {
    d.save(i === 1 ? 0 : 640, 0, i, 1)
    for (let j = 0; j < 5; j++) {
      const x = j * 25,
        y = 102 + j * 30
      crag(d, x, y, 34, 355 - y, j * 678 + 1)
      pine(d, x + 6, y + 4, 67 + r(41), '#101431', '#302652')
      if (j === 1 || j === 3) pine(d, x + 19, y, 58, '#171839', '#3c2b55')
    }
    for (let j = 0; j < 2; j++) {
      const x = 35 + j * 39,
        y = 169 + j * 69
      d.oval(x, y, 25, 26, '#372d58')
      d.oval(x, y, 22, 23, '#0a0c22')
      d.r(x - 22, y, 45, 11, '#0a0c22')
      d.r(x - 22, y + 11, 45, 1, '#a76155')
    }
    d.end()
  }
  trestle(d, 88, 204, 470, 143, 54)
}
let scenery: Ink | undefined, front: Ink | undefined
function foreground() {
  const d = new Ink(640, 360),
    r = seeded(84854)
  for (const i of [-1, 1]) {
    d.save(i === 1 ? 0 : 640, 0, i, 1)
    for (let j = 0; j < 20; j++) pine(d, 30 + r(157), 323, 43 + r(56), '#131434', '#34234f')
    crag(d, 0, 278, 240, 94, 534)
    crag(d, 0, 257, 129, 112, 643)
    crag(d, 0, 236, 41, 41, 605)
    for (let j = 0; j < 7; j++) {
      const x = 29 + r(75)
      gem(d, x, 258, 5 + r(5), 9 + r(32), j % 3 ? '#4368a6' : '#42bac1', r(23) - 9)
    }
    d.halo(73, 250, 37, '#58abdf', 0.32)
    d.r(120, 219, 4, 42, NIGHT)
    d.r(122, 222, 1, 36, '#995359')
    d.r(112, 223, 20, 3, NIGHT)
    lamp(d, 121, 226)
    d.end()
  }
  d.gradient(0, 319, 640, 41, ['#14132c', '#090e22'], 1)
  return d
}
export function titleArt(
  d: Ink,
  t: number,
  looks: Look[] = defaults,
  motion = true,
  scene?: TitleSequence,
  flashes = true,
) {
  if (!scenery) {
    scenery = new Ink(640, 360)
    canyon(scenery)
    front = foreground()
  }
  if (!motion) t = 10
  const event = motion && scene ? scene.event : opening
  d.blit(scenery, 0, 0)
  for (let j = 0; j < 14; j++) {
    const x = (j * 171 + 23) % 640,
      y = 6 + ((j * 631) % 96)
    gleam(d, x, y, Math.sin((flashes ? t : 10) * (0.013 + (j % 5) * 0.002) + j * 178) * 2.4)
  }
  for (let j = 0; j < 4; j++) {
    const x =
        (j % 2 ? 640 : 0) +
        (j % 2 ? -1 : 1) * (35 + (j > 1 ? 39 : 0) + Math.sin(t * (0.009 + j * 0.0013) + j * 3) * 10),
      y = j > 1 ? 240 : 171
    d.oval(x, y + 6, 6, 4, '#48315a')
    d.oval(x, y + 2, 4, 3, '#ba6947')
    d.halo(x, y + 1, 24, GOLD, 0.68)
    d.oval(x, y + 1, 2, 2, IVORY)
    d.r(x - 3, y + 5, 2, 1, '#dbb17b')
    d.r(x + 2, y + 5, 2, 1, '#dbb17b')
  }
  if (event) passing(d, event, t)
  for (let i = 0; i < 6; i++) lamp(d, 108 + i * 84, 209)
  d.blit(front!, 0, 0)
  for (let j = 0; j < 4; j++)
    rock(
      d,
      looks[j],
      [157, 206, 433, 482][j],
      277,
      t + 17 * j,
      waving(event, t, j) ? 'wave' : 'idle',
      j < 2 ? 1 : -1,
      1.22,
      true,
    )
  for (let j = 0; j < 16; j++) {
    const x = wrap(j * 117 + t * (0.037 + (j % 5) * 0.012), 640),
      y = 226 + ((j * 157) % 55) + 4 * Math.sin(t * 0.014 + j)
    const glow = Math.sin((flashes ? t : 10) * (0.019 + (j % 7) * 0.003) + j * 7)
    if (glow > 0) {
      d.alpha(glow)
      d.halo(x, y, 7, '#ffac47', 0.51)
      d.r(x, y, 2, 1, IVORY)
      d.alpha(1)
    }
  }
  d.blit(wordmark(), 87, 16)
  for (const [i, j] of [
    [99, 37],
    [285, 28],
    [295, 69],
    [427, 51],
    [505, 41],
  ])
    gleam(d, i, j, round(Math.sin((flashes ? t : 10) * (0.016 + (i % 5) * 0.002) + i) * 3.9), IVORY)
  for (const s of [-1, 1]) {
    d.r(320 + s * 126 - 32, 120, 65, 1, '#ed9665')
    d.r(320 + s * 113 - 18, 122, 36, 1, '#a95960')
    gem(d, 320 + s * 93, 125, 3, 10, MINT)
  }
  text(d, 'THE FIFTH NOTE', 320, 115, IVORY, 1.5, 'center', NIGHT, 3)
}
export function cover() {
  const d = new Ink(256, 256),
    r = seeded(348)
  d.gradient(0, 0, 256, 200, ['#111937', '#37307b', '#b34984', '#ff9469'], 2)
  skyDots(d, 256, 111)
  moon(d, 193, 96, 27)
  ridge(d, 256, 174, 84, 114, ['#593065', '#a24979', '#f88c73'], 948)
  ridge(d, 256, 176, 64, 83, ['#242252', '#322859'], 182, true)
  trestle(d, 0, 136, 256, 120, 38)
  d.save(227, 135, 0.73)
  train(d, 0, 0, 9)
  d.end()
  for (let i = 0; i < 7; i++) pine(d, r(260), 229, 63 + r(38), '#16132e')
  for (const j of [0, 1]) {
    d.save(j ? 256 : 0, 0, j ? -1 : 1, 1)
    crag(d, 0, 135, 22, 136, 821)
    pine(d, 6, 136, 86, NIGHT, '#443164')
    d.end()
  }
  crag(d, 0, 232, 256, 30, 214)
  d.halo(128, 168, 74, GOLD, 0.84)
  d.halo(128, 157, 29, '#ffed85', 0.84)
  pip(d, 128, 174, 2, 'cheer', 2)
  for (let j = 0; j < 4; j++) {
    const x = [35, 95, 160, 220][j]
    rock(d, defaults[j], x, [217, 232, 232, 217][j], 89, 'idle', j < 2 ? 1 : -1, 1.84, true)
  }
  for (let j = 0; j < 14; j++) {
    const x = j < 7 ? Math.floor(r(44)) - 5 : 222 + r(44)
    gem(d, x, 242 + r(17), 4 + r(7), 10 + r(30), j % 2 ? '#4695c4' : '#59f1c2', r(17) - 6)
  }
  d.blit(wordmark(), 2, 9, 252, 56)
  for (const [x, y] of [
    [13, 25],
    [184, 27],
    [148, 147],
    [55, 119],
    [39, 235],
  ])
    gleam(d, x, y, 3)
  text(d, 'THE FIFTH NOTE', 128, 70, IVORY, 1, 'center', NIGHT, 2)
  return d
}
