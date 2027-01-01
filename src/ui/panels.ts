import { Ink, NIGHT, IVORY, GOLD, MINT, PALE, emblem, gem, gleam, colors } from '../art/ink.ts'
import { fit, text, width, plate } from '../art/type.ts'
import { titleArt } from '../art/title.ts'
import { portraitScale, rock } from '../art/rock.ts'
import { seeded, wrap } from '../util.ts'
import type { App } from '../app.ts'
import { K, menuDirection, type Input } from '../input.ts'
import { cart } from '../art/river.ts'
import { cloud, pine, ridge, wheel } from '../art/scenery.ts'
export const onOff = (v: boolean) => (v ? 'On' : 'Off')
export function horizontal(f: Input) {
  const key = menuDirection(f)
  return key === K.left ? -1 : key === K.right ? 1 : 0
}
export function vertical(f: Input) {
  const key = menuDirection(f)
  return key === K.up ? -1 : key === K.down ? 1 : 0
}
// Single rows and lists also accept the other axis as a shortcut.
export const move = (f: Input) => horizontal(f) || vertical(f)
export function moveGrid(
  index: number,
  f: Input,
  columns: number,
  rows: number,
  order: 'rows' | 'columns' = 'rows',
) {
  const x = horizontal(f),
    y = vertical(f)
  return order === 'columns'
    ? wrap(Math.floor(index / rows) + x, columns) * rows + wrap((index % rows) + y, rows)
    : wrap(Math.floor(index / columns) + y, rows) * columns + wrap((index % columns) + x, columns)
}
export const goldInk = '#291c3a'
let valley: Ink | undefined
// Keep the stars that twinkle in the margins. Both the route map and
// Puzzle Club print their final row directly over the lower landscape.
const stars = [
  [12, 54],
  [18, 126],
  [9, 171],
  [628, 36],
  [621, 92],
  [633, 158],
]
function nightfall(d: Ink) {
  const r = seeded(122)
  d.gradient(0, 0, 640, 298, ['#0d1230', '#19224a', '#29244f', '#49294e'], 3)
  d.halo(99, 94, 172, '#383678', 0.38)
  d.halo(536, 126, 160, '#522f6c', 0.23)
  for (let i = 0; i < 244; i++) {
    const x = r(640),
      y = r(172)
    if (y < 47 && x > 132 && x < 509) continue
    d.dot(x, y, i % 2 ? '#414a80' : '#343b68')
  }
  for (let i = 0; i < 8; i++)
    cloud(d, r(720) - 80, 166 + r(65), 49 + r(85), 9 + r(18), '#402958', '#563664', i + 47)
  ridge(d, 640, 287, 123, 199, ['#26234b', '#372952', '#624067'], 215)
  ridge(d, 640, 309, 95, 157, ['#171938', '#242146'], 792, true)
  d.r(0, 307, 640, 53, '#121635')
  for (let i = 0; i < 143; i++) d.r(r(640), 307 + r(29), r(22), 1, i % 3 ? '#20214a' : '#302553')
  for (const edge of [0, 640]) {
    d.save(edge, 0, edge ? -1 : 1, 1)
    for (let i = 0; i < 10; i++) pine(d, i * 12, 312, 126 - i * 12 + r(37), '#10142e', '#25224a')
    d.oval(26, 315, 100, 7, '#0d1129')
    d.r(12, 270, 4, 45, NIGHT)
    d.r(13, 276, 1, 25, '#73435a')
    d.r(12, 265, 4, 3, '#77415a')
    d.r(10, 267, 8, 11, NIGHT)
    d.r(9, 268, 10, 1, '#d47755')
    d.r(12, 269, 4, 6, '#ffa961')
    d.r(13, 269, 1, 5, IVORY)
    d.r(10, 276, 8, 1, '#a34a47')
    d.halo(14, 272, 22, '#ef7447', 0.43)
    d.r(9, 323, 10, 1, '#763c56')
    d.r(12, 326, 6, 1, '#553050')
    d.end()
  }
}
export function backdrop(d: Ink, t: number, accent = MINT) {
  if (!valley) {
    valley = new Ink(640, 360)
    nightfall(valley)
  }
  d.blit(valley, 0, 0)
  for (const [x, y] of stars) gleam(d, x, y, Math.sin(t * 0.048 + y) * 2, accent)
}
export function heading(d: Ink, small: string, title: string, col = GOLD) {
  text(d, small.toUpperCase(), 320, 14, col, 1, 'center', NIGHT, 2)
  text(d, title.toUpperCase(), 320, 29, IVORY, 2, 'center', NIGHT)
  const w = width(title.toUpperCase(), 2) / 2 + 17
  for (const k of [-1, 1]) {
    d.r(320 + k * w + (k < 0 ? -42 : 0), 35, 42, 1, '#7d5562')
    emblem(d, 3, 320 + k * w, 35, 3, col)
  }
}
export function footer(d: Ink, line: string) {
  d.r(0, 328, 640, 32, '#0b0f26')
  d.r(0, 328, 640, 1, '#464672')
  fit(d, line, 320, 339, 606, IVORY, 1.5, 'center')
}
export function button(
  d: Ink,
  x: number,
  y: number,
  w: number,
  h: number,
  s: string,
  on: boolean,
  size = 1.5,
  disabled = false,
) {
  const fg = disabled ? '#9388a8' : on ? goldInk : IVORY
  plate(d, x, y, w, h, on ? GOLD : '#1c2243', on ? '#fff0a8' : disabled ? '#413758' : '#545782')
  if (on) {
    d.r(x + 3, y + h - 4, w - 6, 3, '#ee8d42')
    d.r(x + 5, y + 1, w - 10, 2, '#ffe199')
  }
  fit(d, s, x + w / 2, y + (h - 7 * size) / 2 - 1, w - 17, fg, size, 'center')
}
export function ticket(d: Ink, x: number, y: number, w: number, h: number, active = false, accent = GOLD) {
  plate(d, x, y, w, h, active ? '#3b2c4c' : '#161a36', active ? accent : '#575278')
  d.r(x + 5, y + 3, w - 10, 1, active ? '#9c6351' : '#282944')
  for (const i of [x + 4, x + w - 6])
    for (const j of [y + 5, y + h - 7]) d.r(i, j, 2, 2, active ? accent : '#676183')
}
export function joinPrompt(a: App) {
  const keys = a.crew.seats.flatMap((id, i) =>
    id === -1 && (a.connected[i] || i < 2) ? [a.key('{a}', i)] : [],
  )
  return keys.length ? [...new Set(keys)].join(' / ') + ' Join' : 'Join on a pad'
}
export function crewStrip(d: Ink, a: App, t: number, y: number, tag?: (id: number) => string) {
  const { party, crew } = a,
    join = joinPrompt(a)
  for (const [id, p] of party.entries()) {
    const x = 37 + id * 143,
      owner = crew.owner(id),
      on = owner >= 0,
      col = colors[id]
    ticket(d, x, y, 136, 55, on, col)
    d.oval(x + 29, y + 45, 18, 3, NIGHT)
    const scale = portraitScale(p.look, 43)
    rock(d, p.look, x + 29, y + 46, t + id * 31, on ? 'idle' : 'sleep', 1, scale)
    fit(d, p.name, x + 56, y + 12, 72, col, 1.5)
    fit(
      d,
      on ? 'P' + (owner + 1) + '  ' + (tag?.(id) ?? 'READY') : join,
      x + 56,
      y + 32,
      74,
      on ? MINT : PALE,
    )
  }
}
export const mainButtons = ['Campaign', 'Arcade', 'Wardrobe', 'Options']
const subtitles = [
  'Two story chapters   •   Six save files',
  'One More Round   •   Quick Mix & Party Night',
  'Dress the crew   •   Try the practice slope',
  'Sound, controllers & accessibility',
]
export function home(d: Ink, app: App) {
  const t = app.opt.reduceMotion ? 0 : app.title.frame
  titleArt(
    d,
    t,
    app.party.map((p) => p.look),
    !app.opt.reduceMotion,
    app.title,
    !app.opt.reduceFlashes,
  )
  if (app.mode === 'title') {
    const seat = app.connected.indexOf(true)
    const s =
      seat >= 0
        ? app.key(
            (app.connected.filter(Boolean).length > 1 ? 'P' + (seat + 1) + '   /   ' : '') +
              'PRESS  {a}  TO START',
            seat,
          )
        : 'PRESS  ENTER  TO START'
    const w = width(s, 1.5)
    plate(d, 320 - w / 2 - 27, 289, w + 54, 34, '#191934', GOLD)
    text(d, s, 320, 300, IVORY, 1.5, 'center', NIGHT)
    for (const k of [-1, 1])
      gleam(d, 320 + k * (w / 2 + 13), 305, app.opt.reduceFlashes ? 2 : 2 + Math.sin(t * 0.044), GOLD)
    text(d, '1 - 4 PLAYERS    /    COUCH CO-OP', 320, 338, PALE, 1, 'center')
    return
  }
  for (let i = 0; i < 4; i++) {
    const x = 53 + i * 135,
      y = 292,
      on = i === app.index,
      c = on ? goldInk : IVORY
    button(d, x, y, 128, 32, '', on)
    if (i === 0) {
      d.save(x + 21, y + 21, 0.46)
      cart(d, 0, 0, t)
      d.end()
    }
    if (i === 1) {
      gem(d, x + 19, y + 23, 6, 15, '#48d8c2', 2)
      gleam(d, x + 23, y + 10, 2, IVORY)
    }
    if (i === 2) {
      d.oval(x + 19, y + 14, 8, 6, '#e44c62')
      d.oval(x + 16, y + 11, 2, 2, IVORY)
      d.r(x + 11, y + 17, 16, 3, c)
      d.r(x + 17, y + 19, 4, 3, IVORY)
    }
    if (i === 3) wheel(d, x + 20, y + 15, 8, t * 0.07)
    text(d, mainButtons[i], x + 36, y + 10, c, 1.5)
  }
  text(d, subtitles[app.index], 320, 337, MINT, 1.5, 'center')
}
