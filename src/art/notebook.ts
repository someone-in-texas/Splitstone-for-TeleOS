import { Ink, IVORY, GOLD, ROSE, MINT, SURF, PALE, NIGHT, colors, gleam, gem } from './ink.ts'
import { label, text } from './type.ts'
import { millWheel, water, rail } from './river.ts'
import { lamp, pine } from './scenery.ts'
import { pip, rock } from './rock.ts'
import type { Journey } from '../saves.ts'
import { clamp, seeded } from '../util.ts'

const paper = '#f1d59a',
  edge = '#a16948',
  walnut = '#6e3d39'
export const sepia = '#482c39'
export function book(d: Ink) {
  d.r(38, 77, 568, 229, NIGHT)
  for (const i of [0, 1]) {
    d.save(i ? 602 : 38, 62, i ? -1 : 1, 1)
    d.r(-2, 9, 284, 232, NIGHT)
    d.r(0, 7, 282, 232, '#793440')
    d.r(3, 2, 279, 232, '#ba5844')
    d.r(7, 4, 275, 226, walnut)
    for (let j = 4; j >= 0; j--) {
      d.r(9, j * 2, 271, 219, j % 2 ? edge : j ? '#ecb876' : paper)
    }
    d.r(11, 1, 267, 2, '#ffe7b3')
    d.r(10, 3, 2, 214, '#fff0b7')
    d.r(263, 1, 13, 218, '#e3bd82')
    d.r(269, 1, 7, 218, '#d6a675')
    d.r(275, 0, 7, 232, walnut)
    for (let k = 0; k < 5; k++) {
      const y = 20 + k * 44
      d.oval(270, y + 1, 6, 6, edge)
      d.oval(270, y, 4, 4, NIGHT)
    }
    d.end()
  }
  for (let k = 0; k < 5; k++) {
    const y = 82 + k * 44
    d.r(307, y - 3, 26, 7, walnut)
    d.r(307, y - 3, 26, 5, '#d69d5b')
    d.r(307, y - 3, 26, 2, '#fff0be')
  }
  d.poly('#af3b47', [542, 269, 562, 269, 562, 316, 552, 308, 542, 316])
  d.r(545, 272, 2, 34, '#ef8061')
  d.r(557, 271, 2, 35, '#823749')
  d.r(61, 79, 235, 156, edge)
  d.r(62, 80, 233, 154, sepia)
  for (let y = 137; y <= 243; y += 17) d.r(356, y, 215, 1, '#deb884')
}

type Study = { page: number; step: number; age: number; alternate: boolean; t: number; still: boolean }
function frame(
  d: Ink,
  x: number,
  y: number,
  scale: number,
  l: Journey['party'][number],
  t: number,
  wave = false,
) {
  d.oval(x, y, 15 * scale, 3, NIGHT)
  rock(d, l.look, x, y, t, wave ? 'wave' : 'idle', 1, scale, true)
}
function lake(d: Ink, f: Journey, { step, age, t, still }: Study) {
  const down = step % 2 === 1
  const progress = still || !step ? 1 : clamp(age / 38, 0, 1)
  const lift = down ? progress : 1 - progress
  d.gradient(0, 0, 231, 152, ['#242350', '#bb5a62', '#ffc776'], 2)
  d.oval(52, 59, 22, 22, '#ffecad')
  for (let i = 0; i < 26; i++) pine(d, i * 11, 108, ((i * 41) % 38) + 32, '#353155', '#66415a')
  d.r(0, 100, 231, 54, '#443047')
  d.save(121, 74, 0.8)
  millWheel(d, 0, 0, 0.72 * lift)
  d.end()
  d.r(0, 101, 73, 56, '#27213a')
  d.r(0, 101, 73, 4, edge)
  const up = 92 + 12 * lift,
    h = 130 - lift * 31
  for (let y = up; y < 154; y += 8) d.line(36, y, 44, y + 6, GOLD, 2)
  d.r(16, up, 50, 6, NIGHT)
  d.r(17, up, 48, 2, GOLD)
  frame(d, 40, up, 1, f.party[0], t, down)
  d.r(213, 47, 8, 106, walnut)
  d.r(216, 49, 2, 103, edge)
  for (let n = 0; n < 6; n++) d.r(210, 103 + n * 6, 8, 2, SURF)
  water(d, 73, h + 5, 159, t)
  d.r(126, h, 68, 10, NIGHT)
  d.r(127, h + 1, 66, 2, GOLD)
  d.r(127, h + 4, 66, 4, '#a65a3a')
  for (let i = 0; i < 5; i++) d.r(132 + 13 * i, h + 2, 1, 5, NIGHT)
  frame(d, 160, h, 1, f.party[1], t + 12, down)
  label(d, down ? '↓' : '↑', 39, 21, GOLD)
  label(d, down ? '↑' : '↓', 169, 21, MINT)
}
function basalt(d: Ink, f: Journey, { step, t }: Study) {
  d.gradient(0, 0, 231, 152, ['#4c385a', '#e86f55', '#ffba6b'], 2)
  d.oval(43, 45, 26, 26, '#ffda73')
  d.r(0, 117, 231, 35, '#3f2e4b')
  const five = step % 2 === 1
  function prism(x: number, y: number, n: number, r: number, hot: boolean) {
    const pts = Array.from({ length: n }, (_, j) => {
      const a = -Math.PI / 2 + (j * Math.PI * 2) / n
      return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55]
    })
    for (let i = 0; i < n; i++) {
      const [u, v] = pts[i],
        [X, Y] = pts[(i + 1) % n]
      if (X >= u) continue
      d.poly(['#764659', '#603f58', '#362c4a', '#594058', '#463452'][i % 5], [u, v, X, Y, X, 155, u, 155])
      d.r(u, v, 2, 155 - v, NIGHT)
      d.r(X + 2, Y, 1, 155 - Y, '#91606a')
    }
    d.poly(hot ? '#976068' : '#674457', pts.flat())
    d.path(NIGHT, [...pts.flat(), ...pts[0]], 3)
    d.path(hot ? GOLD : '#bd766d', [...pts.flat(), ...pts[0]], 1)
    if (hot)
      for (const [u, v] of pts) {
        d.oval(u, v, 4, 4, NIGHT)
        d.oval(u, v, 2, 2, IVORY)
      }
  }
  for (let i = 0; i < 8; i++) prism(i * 39 - 12, 64 - (i % 3) * 19, i % 4 ? 6 : 5, 25, false)
  prism(41, 109, 6, 34, false)
  prism(200, 103, 5, 46, false)
  prism(124, 80, five ? 5 : 6, 53, true)
  frame(d, 41, 109, 1.07, f.party[1], t, true)
  label(d, five ? '5 sides' : '6 sides', 125, 76, GOLD)
}
function calcite(d: Ink, f: Journey, { step, alternate, t }: Study) {
  d.gradient(0, 0, 231, 152, ['#39263e', '#884440'], 4)
  for (let j = 0; j < 12; j++) d.r(j * 21, 0, 2, 154, walnut)
  d.r(10, 10, 135, 133, NIGHT)
  d.r(12, 12, 131, 129, '#f1bd72')
  d.r(15, 15, 125, 123, '#ffdfa1')
  for (let i = 0; i < 6; i++) {
    d.r(22 + i * 22, 22, 1, 111, '#e7ac66')
    d.r(22, 22 + i * 22, 111, 1, '#e7ac66')
  }
  const x = 77,
    y = 77,
    a = step * Math.PI * 0.5
  d.oval(x, y, 6, 6, NIGHT)
  if (!alternate) d.oval(x + 22 * Math.cos(a), y + 22 * Math.sin(a), 6, 6, NIGHT)
  const x0 = alternate ? 169 : x
  const vertices = [
    [-49, -54],
    [56, -40],
    [49, 54],
    [-56, 40],
  ].map(([u, v]) => [x0 + u * Math.cos(a) - v * Math.sin(a), y + v * Math.cos(a) + u * Math.sin(a)])
  d.poly('#6ae5fe52', vertices.flat())
  d.path('#b2f6ff', [...vertices.flat(), ...vertices[0]], 2)
  const [u, v] = vertices[0]
  gleam(d, u + 3, v + 4, 4, IVORY)
  d.ring(x0, y, 46, 46, '#e0ffff65')
  frame(d, 183, 136, 1.14, f.party[2], t, true)
  label(d, alternate ? '1 dot' : '2 dots', 186, 24, SURF)
}
function sample(d: Ink, f: Journey, { step, t }: Study) {
  const on = step % 2 === 1
  d.gradient(0, 0, 231, 152, ['#191936', '#452b44'], 2)
  for (let j = 0; j < 9; j++) d.r(8 + j * 27, 8, 1, 109, '#60435c')
  d.r(0, 119, 231, 34, '#46273b')
  d.r(0, 119, 231, 4, '#ba724b')
  const wire = [29, 86, 29, 38, 114, 38, 114, 16, 200, 16, 200, 82, 171, 82]
  d.path(NIGHT, wire, 7)
  d.path(on ? MINT : '#846766', wire, 3)
  d.r(17, 85, 55, 34, NIGHT)
  d.r(19, 86, 50, 31, '#a94442')
  d.r(21, 88, 46, 4, GOLD)
  text(d, '+   -', 45, 99, IVORY, 1.5, 'center')
  for (const x of [78, 169]) {
    d.r(x - 6, 79, 12, 39, NIGHT)
    d.r(x - 4, 80, 8, 37, '#da8249')
    d.oval(x, 80, 6, 6, GOLD)
  }
  d.r(68, 88, 12, 4, '#ffc769')
  if (on) {
    d.line(77, 80, 169, 80, NIGHT, 4)
    d.line(77, 80, 169, 80, '#a3a4b3', 2)
    d.save(120, 76)
    d.poly(IVORY, [1, 1, -3, -13, 11, -6])
    d.line(4, -10, 30, -36, NIGHT, 11)
    d.line(5, -9, 31, -35, GOLD, 8)
    d.line(6, -9, 31, -34, IVORY, 2)
    d.line(27, -34, 32, -29, ROSE, 6)
    d.end()
    for (let i = 0; i < 5; i++) d.r(78 + ((i * 18 + Math.floor(t * 0.8)) % 91), 80, 2, 2, MINT)
  } else {
    d.poly('#85d8ee', [78, 77, 101, 53, 146, 53, 169, 77, 123, 111])
    d.poly('#577acd', [78, 77, 169, 77, 123, 111])
    d.poly('#caedff', [103, 77, 124, 53, 146, 77])
    d.poly('#87b7fd', [103, 77, 146, 77, 124, 111])
    d.path(IVORY, [78, 77, 101, 53, 146, 53, 169, 77, 78, 77, 123, 111, 169, 77], 2)
    gleam(d, 102, 54, 4)
  }
  d.oval(114, 24, 14, 13, NIGHT)
  d.oval(114, 24, 11, 10, on ? GOLD : '#63617e')
  d.r(109, 35, 11, 5, edge)
  d.path(on ? IVORY : NIGHT, [110, 34, 110, 21, 114, 25, 118, 21, 118, 34])
  d.r(107, 18, 3, 4, IVORY)
  if (on) d.halo(114, 24, 35, GOLD, 0.73)
  frame(d, 206, 133, 0.92, f.party[3], t, on)
  label(d, on ? 'Graphite' : 'Diamond', 111, 131, on ? MINT : PALE)
}
function cave(d: Ink, t: number) {
  d.gradient(0, 0, 231, 152, ['#101333', '#453353', '#754760'], 3)
  const rand = seeded(844)
  for (let j = 0; j < 27; j++) {
    const x = rand(240),
      y = rand(95)
    if (j % 5) d.dot(x, y, '#918bbb')
    else gleam(d, x, y, 2 + Math.sin(j + t * 0.07), GOLD)
    if (j % 2) gem(d, x, 157, 6 + rand(10), 27 + rand(50), '#3d3c76', rand(12) - 6)
  }
}
function knocks(d: Ink, f: Journey, { step, age, t, still }: Study) {
  cave(d, t)
  rail(d, 0, 101, 240)
  for (let j = 0; j < 9; j++) d.r(4 + j * 29, 109, 14, 49, '#2a2746')
  const place = age / 77,
    fromLeft = step % 2 === 1
  const x = fromLeft ? 34 + place * 163 : 197 - place * 163
  frame(d, 34, 102, 1.16, f.party[1], t, fromLeft)
  frame(d, 197, 102, 1.12, f.party[2], t + 37, !fromLeft)
  if (step && age < 82) {
    const X = still ? 117 : x
    for (let j = 1; j <= 3; j++) d.ring(X, 105, j * 9, 5 * j, '#7fe8d5', 1)
    gleam(d, X, 104, 6, IVORY)
  }
  for (let i = 0; i < 23; i++) {
    const u = 7 + 10 * i,
      on = step > 0 && age < 90 && (still || Math.abs(x - u) < 26)
    const dx = on && !still ? Math.sin((x - u) * 0.16) * 4 : 0
    d.oval(u + dx, 134, 4, 4, NIGHT)
    d.oval(u + dx, 134, 3, 3, on ? MINT : '#62719a')
  }
  label(d, step === 0 ? 'Ready' : fromLeft ? 'Tap →' : '← Tap', 116, 28, MINT)
}
function resonators(d: Ink, _f: Journey, { step, age, t, still }: Study) {
  cave(d, t)
  const pitch = step - 1
  for (let j = 0; j < 5; j++) {
    const x = 31 + j * 42,
      n = [5, 3, 4, 4, 2][j] * 9,
      on = pitch === j
    const active = on && age < 83
    if (active) {
      d.halo(x, 84, 30, j > 3 ? GOLD : colors[j], 0.56)
      for (let i = 0; i < 2; i++) {
        const radius = still ? 23 : 20 + ((i * 8 + age * 0.45) % 16)
        d.ring(x, 83, radius, radius * 0.62, '#d3ebee9a')
      }
    }
    const y = 93 - (!still && active ? Math.abs(Math.sin(age * 0.08)) * 3 : 0)
    d.r(x - 18, 93, 37, 7, NIGHT)
    d.r(x - 17, 93, 35, 2, active ? MINT : GOLD)
    if (j < 4) {
      gem(d, x - 5, y, 7, n + 5, colors[j], -4)
      gem(d, x + 6, y, 6, n, colors[j], 3)
    } else pip(d, x, y, t, active ? 'cheer' : 'idle', 1.08)
    d.oval(x, 117, 13, 13, NIGHT)
    d.ring(x, 117, 12, 12, on ? GOLD : '#736291')
    const note = ['D', 'A', 'F', 'E', 'D'][j]
    text(d, note, x, 111, on ? GOLD : IVORY, on ? 2 : 1.5, 'center')
    if (on) gleam(d, x, 133, 3, GOLD)
  }
  label(d, 'The river call', 116, 17, GOLD)
}
function sinkhole(d: Ink, f: Journey, { step, age, t, still }: Study) {
  d.gradient(0, 0, 231, 152, ['#32669c', '#a6e6d0', '#f1cd86'], 2)
  d.oval(162, 27, 18, 18, '#fff4b1')
  const land = [0, 43, 51, 43, 67, 40, 93, 45, 127, 57, 157, 80, 184, 103, 231, 111]
  for (let i = 0; i < 14; i++) {
    const x = 68 + i * 14,
      y = x < 92 ? 42 : x < 162 ? 42 + (x - 92) * 0.65 : 103
    pine(d, x, y + 2, ((i * 29) % 22) + 17, '#225368', '#43826a')
  }
  // A limestone section, with the spring lower than the sinking stream.
  d.poly('#a77960', [...land, 231, 152, 0, 152])
  for (let i = 0; i < 8; i++) {
    const y = 47 + 15 * i
    for (let j = 0; j < 7; j++) {
      const x = j * 39 - (i % 2) * 22
      if (y < 46 + Math.max(x - 67, 0) * 0.62 && y < 113) continue
      d.r(x, y, 37, 14, i % 2 ? '#b28060' : '#c38f66')
      d.r(x, y, 37, 2, '#dbaf7b')
      d.r(x + 9, y + 5, 17, 1, '#daa473')
    }
  }
  d.path('#387264', land, 5)
  d.path('#cfe481', land, 2)
  const path = [
    [0, 43],
    [51, 43],
    [51, 71],
    [78, 89],
    [97, 89],
    [109, 104],
    [142, 104],
    [155, 106],
    [185, 106],
    [202, 110],
    [233, 110],
  ]
  d.oval(117, 94, 47, 22, '#392c42')
  d.path(
    '#382d43',
    path.flatMap(([x, y]) => [x - 6, y - 5]),
    12,
  )
  d.path(
    '#227a99',
    path.flatMap(([x, y]) => [x - 4, y - 3]),
    8,
  )
  d.path(
    SURF,
    path.flatMap(([x, y]) => [x - 2, y - 2]),
    4,
  )
  for (const [x, y] of [
    [11, 42],
    [63, 78],
    [113, 104],
    [199, 109],
  ])
    d.r(x, y, 7, 1, IVORY)
  frame(d, 88, 44, 0.79, f.party[2], t)
  const trace = step ? (still ? 1 : clamp(age / 129, 0, 1)) : 0
  const end = trace * (path.length - 1)
  let cx = 4,
    cy = 43
  for (let k = 1; k <= Math.ceil(end); k++) {
    const a = path[k - 1],
      b = path[k],
      u = Math.min(1, end - k + 1)
    cx = a[0] + u * (b[0] - a[0])
    cy = a[1] + u * (b[1] - a[1])
    d.line(a[0] - 1, a[1] - 1, cx - 1, cy - 1, MINT, 3)
  }
  d.halo(cx, cy, 21, MINT, 0.62)
  gleam(d, Math.min(223, cx), cy, 5, IVORY)
  label(d, 'Sink', 36, 16, MINT)
  label(d, 'Spring', 198, 78, MINT)
  label(d, 'Limestone', 100, 133, IVORY)
  d.path(IVORY, [43, 26, 50, 35, 55, 29])
  d.path(IVORY, [197, 88, 187, 99, 196, 99])
}

// A relief block always reverses left and right in this view. Turning
// the face before printing also reverses the direction of its rotation.
function woodcut(d: Ink, _f: Journey, { step, age, alternate, still }: Study) {
  d.gradient(0, 0, 231, 152, ['#291b35', '#733545', '#4b2639'], 3)
  for (let j = 0; j < 12; j++) {
    d.r(19 * j, 0, 1, 152, sepia)
    d.r(19 * j + 2, 0, 1, 152, '#854441')
  }
  const printed = step > 0
  for (let j = 0; j < 2; j++) {
    const x = j ? 173 : 57
    const active = !j || printed
    const color = j ? '#ffe09f' : '#be6c40'
    d.r(x - 43, 34, 86, 91, NIGHT)
    d.r(x - 41, 36, 82, 84, j ? '#ae664c' : walnut)
    d.r(x - 39, 37, 78, 79, color)
    if (j) {
      d.r(x - 37, 39, 74, 74, '#ffedbd')
      d.poly('#efab65', [x + 27, 115, x + 39, 103, x + 27, 103])
    } else
      for (let i = 0; i < 7; i++) {
        d.r(x + 11 * i - 33, 38, 2, 77, i % 2 ? '#a14839' : '#e99653')
        d.oval(x + 11 * i - 31, 45 + ((i * 13) % 65), 3, 6, edge)
      }
    label(d, j ? 'Paper' : 'Block', x, 16, j ? IVORY : GOLD)
    const ink = ['11111', '10000', '10000', '11110', '10000', '10000', '10000']
    if (active)
      for (let a = 0; a < ink.length; a++)
        for (let b = 0; b < ink[a].length; b++) {
          if (ink[a][b] === '0') continue
          const u = 2 - b,
            v = a - 3
          const X = x + 8 * (j ? -1 : 1) * (alternate ? -v : u) - 4
          const Y = 76 + 8 * (alternate ? u : v) - 4
          if (!j) d.r(X - 1, Y + 2, 10, 10, '#763b39')
          d.r(X, Y, 8, 8, NIGHT)
          if (!j) d.r(X, Y, 8, 2, '#546b8b')
        }
    if (j && active && !still && age < 27) {
      const y = 36 + age * 3
      d.r(x - 43, y, 87, 7, NIGHT)
      d.r(x - 42, y + 1, 85, 4, GOLD)
    }
  }
  label(d, '→', 115, 73, MINT)
  label(d, printed ? 'Mirror image' : 'Ready to print', 115, 133, IVORY)
}

function worn(d: Ink, f: Journey, { step, age, t, still }: Study) {
  d.gradient(0, 0, 231, 152, ['#4f8eb9', '#ffcf8c', '#29566d'], 3)
  d.oval(187, 24, 17, 17, '#ffebad')
  for (let j = 0; j < 18; j++) pine(d, j * 15, 69, ((j * 29) % 33) + 18, '#244e58', '#41816b')
  d.r(0, 64, 231, 13, '#48866a')
  d.r(0, 64, 231, 2, '#bdcf70')
  frame(d, 35, 64, 1, f.party[1], t, true)
  d.gradient(0, 68, 231, 84, ['#68dacd', '#317d9c', '#162c59'], 2)
  for (let j = 0; j < 90; j++) {
    const x = ((j * 39 + t * 0.5) % 244) - 12,
      y = 68 + ((j * 23) % 65)
    d.r(x, y, 3 + (j % 12), 1, j % 2 ? '#4696a9' : '#b4f5cf')
  }
  for (let j = 0; j < 28; j++) {
    const x = (j * 19) % 239,
      y = 135 + ((j * 13) % 22)
    d.oval(x, y, 11, 8, NIGHT)
    d.oval(x, y, 10, 7, j % 2 ? '#77759b' : '#41537c')
    d.r(x - 5, y - 5, 9, 1, '#abb4ba')
  }
  const n = step % 4
  const u = still || !n ? 1 : clamp(age / 38, 0, 1)
  const x = n === 0 ? 30 : 30 + 57 * (n - 1 + u)
  const a = (u - 1) * Math.PI * 2,
    shape = u < 0.83 ? (n + 3) % 4 : n
  const y = 110 + shape * 2 - Math.sin(Math.PI * u) * 28
  const corners = [0, 1, 3, 1, 0, 0.5, 2.5, 1, 0, 0.5, 1, 2, 0, -0.5, 0.5, 2]
  const pts: number[] = []
  for (let k = 0; k < 16; k++) {
    const angle = (k * Math.PI) / 8
    const radius = 18 - shape * 2 + (3 - shape) * corners[k]
    pts.push(x + Math.cos(a + angle) * radius, y + Math.sin(a + angle) * radius * 0.79)
  }
  d.poly('#e18749', pts)
  d.path(NIGHT, [...pts, pts[0], pts[1]], 2)
  d.oval(x - 3, y - 3, 8 - shape, 4, GOLD)
  d.line(x - 5, y + 5, x + 5, y + 5, '#b15b4a', 2)
  d.r(x - 5, y - 5, 5, 2, IVORY)
  if (n && u >= 0.83) {
    for (let j = 0; j < n + 2; j++) d.r(x - 19 - j * 5, y + 6 + ((j * 11) % 14), 3, 3, GOLD)
  }
  label(d, 'Downstream →', 116, 18, MINT)
  label(d, ['Sharp corners', 'A few chips', 'Worn edges', 'Round pebble'][shape], 114, 138, IVORY)
}

const pictures = [lake, basalt, calcite, sample, knocks, resonators, sinkhole, woodcut, worn]
export function sketch(d: Ink, f: Journey, state: Study, found: boolean) {
  d.save(63, 81)
  d.clip(0, 0, 231, 152)
  if (found) pictures[state.page](d, f, state)
  else {
    cave(d, state.t)
    d.r(0, 109, 231, 44, '#1d1938')
    lamp(d, 149, 85, true)
    frame(d, 98, 110, 1.25, f.party[state.page % 4], state.t)
    text(d, '?', 130, 30, GOLD, 3, 'center')
  }
  d.end()
}
