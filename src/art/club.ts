import { Ink, NIGHT, MINT, IVORY, GOLD, PALE, ROSE, colors, emblem, gem, gleam, mix, SURF } from './ink.ts'
import { label, plate, text } from './type.ts'
import { lamp, wheel } from './scenery.ts'
import { ABC, arrows, move, reflected, type Plan, type State } from '../club/machines.ts'
import { clamp, lerp } from '../util.ts'
import type { App } from '../app.ts'

const brass = '#d79054',
  plum = '#483653',
  indigo = '#212644'
export const accent = [SURF, '#c19cff', '#ff8d9f', MINT, '#ffa669', '#ffd774']

function rivet(d: Ink, x: number, y: number) {
  d.oval(x, y + 1, 3, 3, NIGHT)
  d.oval(x, y, 2, 2, brass)
  d.r(x - 1, y - 1, 2, 1, IVORY)
}
function star(d: Ink, x: number, y: number, r: number, col = GOLD) {
  const points: number[] = []
  for (let i = 0; i < 10; i++) {
    const theta = (i * Math.PI) / 5,
      l = r * (i % 2 ? 0.49 : 1)
    points.push(x + l * Math.sin(theta), y - l * Math.cos(theta))
  }
  d.poly(col, points)
  d.r(x - 1, y - 3, 2, 2, IVORY)
}

// Local coordinates cover a 540 × 184 inset. The book shows the actual
// unfinished state with the same drawing code, minus the player markers.
class Bench {
  d: Ink
  a: App
  s: State
  old: State
  k = 1
  t: number
  live: boolean
  seats: number[]
  captain: number
  focus: number
  constructor(d: Ink, a: App, preview?: State) {
    this.d = d
    this.a = a
    const b = a.club
    this.live = !preview
    this.s = preview || b.s
    this.seats = preview ? [] : a.crew.people
    this.captain = a.crew.seats[b.captain] >= 0 ? b.captain : a.crew.first
    this.focus = preview ? -1 : b.cursor[this.captain]
    this.t = a.opt.reduceMotion ? 0 : a.frames
    if (!preview && b.before && !a.opt.reduceMotion)
      this.k = 1 - (1 - clamp((a.frames - b.before.start) / 12, 0, 1)) ** 3
    this.old = this.k === 1 ? this.s : b.before!.before
  }
  point(id: number, x: number, y: number) {
    const { a, d } = this
    const at = this.seats.filter((i) => a.club.cursor[i] === id)
    for (const [i, seat] of at.entries()) {
      const X = x + (i - (at.length - 1) * 0.5) * 13,
        c = colors[a.crew.seats[seat]]
      plate(d, X - 6, y - 6, 12, 12, c, NIGHT, 2)
      text(d, String(seat + 1), X, y - 4, NIGHT, 1, 'center')
      d.poly(NIGHT, [X - 4, y + 5, X + 5, y + 5, X, y + 10])
      d.poly(c, [X - 3, y + 4, X + 4, y + 4, X, y + 8])
    }
  }
  locks(p: Extract<Plan, { kind: 'locks' }>) {
    const { d, s, old, k, t, focus } = this
    const Y = 137
    for (let i = 0; i < 3; i++) {
      const x = 102 + 168 * i,
        n = p.volume[i],
        h = 105 / n,
        target = p.goal[i]
      const actual = lerp(old[i], s[i], k) * h
      const done = s[i] === target
      d.halo(x - 27, 72, 76, SURF, 0.18)
      d.r(x + 13, 11, 47, 7, '#87534c')
      d.r(x + 13, 12, 47, 2, brass)
      wheel(d, x + 46, 14, 10, t * 0.009 + i)
      plate(d, x - 68, 23, 91, 120, '#4c556f', brass)
      d.r(x - 64, 27, 82, 112, '#0c1e38')
      if (actual > 0) {
        d.gradient(x - 63, Y - actual, 80, actual, ['#59e4e8', '#2674bb', '#1d438d'], 3)
        d.r(x - 63, Y - actual, 80, 2, '#afffff')
        for (let j = 1; j < 7; j++)
          if (actual > 8) {
            const v = (j * 7 + t * 0.24) % Math.max(actual - 5, 1)
            d.r(x - 55 + ((j * 17) % 59), Y - v - 1, 2, 2, '#9bfffc92')
          }
      }
      d.r(x - 57, 32, 4, 100, '#bdedff42')
      d.r(x - 50, 32, 2, 14, '#bdedff4a')
      for (let j = 0; j <= n; j++) d.r(x + 7 + (j % 2) * 5, Y - h * j, j % 2 ? 5 : 10, 1, PALE)
      d.r(x - 66, Y - target * h - 1, 85, 2, done ? MINT : GOLD)
      d.poly(done ? MINT : GOLD, [
        x + 12,
        Y - target * h,
        x + 22,
        Y - target * h - 5,
        x + 22,
        Y - target * h + 6,
      ])
      for (const u of [x - 69, x + 19]) for (const y of [26, 139]) rivet(d, u, y)
      label(d, ABC[i], x - 22, 13, GOLD)
      label(d, s[i] + ' / ' + n, x - 22, 78, IVORY, '#15253f')
      text(d, 'GOAL   ' + target + (done ? ' ✓' : ''), x - 22, 156, done ? MINT : GOLD, 1.5, 'center')
      const verbs = ['Fill', '→ ' + ABC[(i + 1) % 3], 'Empty']
      for (let j = 0; j < 3; j++) {
        const a = i + j * 3,
          on = focus === a,
          X = x + 60,
          y = 40 + j * 48
        plate(d, X - 27, y, 54, 30, on ? GOLD : indigo, on ? IVORY : '#7a657b')
        text(d, verbs[j], X, y + 9, on ? NIGHT : IVORY, 1.5, 'center')
        if (this.live) this.point(a, X, y - 9)
      }
    }
  }
  organ(p: Extract<Plan, { kind: 'organ' }>) {
    const { d, s, k, old, t, focus, a } = this
    const stack = ['#efbc5a', '#f18e82', '#ea74b6', '#bd8dec', '#7aa1f3', '#49cee1', '#59ecab']
    const post = (i: number) => 46 + 82 * i
    const height = (state: State, index: number) =>
      state.slice(index + 1).filter((v) => v === state[index]).length
    d.r(5, 152, 329, 12, '#6c3f48')
    d.r(5, 152, 329, 3, brass)
    d.r(5, 155, 329, 2, '#f6bd77')
    for (let i = 0; i < p.pegs; i++) {
      const x = post(i)
      const grabbed = this.seats.some((seat) => a.club.hold[seat] === i)
      if (i === focus || grabbed) {
        d.halo(x, 92, 68, grabbed ? GOLD : MINT, 0.26)
        d.r(x - 36, 151, 73, 3, grabbed ? GOLD : MINT)
      }
      d.r(x - 6, 40, 12, 112, NIGHT)
      d.r(x - 5, 39, 10, 113, '#754a4f')
      d.r(x - 4, 39, 4, 113, '#c77852')
      d.r(x - 3, 39, 1, 113, '#ffd685')
      gem(d, x, 48, 7, 16, grabbed ? GOLD : focus === i ? MINT : '#836da1')
      if (grabbed) gleam(d, x + 5, 32, 3 + Math.sin(t * 0.08), IVORY)
      text(d, ABC[i], x, 167, i === focus ? MINT : IVORY, 1.5, 'center')
      this.point(i, x, 21)
    }
    for (let i = s.length - 1; i >= 0; i--) {
      const lifted = this.seats.some((j) => a.club.hold[j] === s[i]) && i === s.indexOf(s[i])
      const x = lerp(post(old[i]), post(s[i]), k)
      const rise = old[i] === s[i] ? 0 : Math.sin(Math.PI * k) * 42
      const y = Math.max(21, 135 - 17 * lerp(height(old, i), height(s, i), k) - rise - (lifted ? 10 : 0))
      const w = 13 + i * 4,
        c = stack[i]
      plate(d, x - w, y, 2 * w, 16, mix(c, NIGHT, 0.38), lifted ? IVORY : NIGHT)
      d.r(x - w + 2, y + 2, w * 2 - 4, 10, c)
      d.r(x - w + 4, y + 1, w * 2 - 8, 2, mix(c, IVORY, 0.63))
      d.r(x - w + 4, y + 5, 2, 5, mix(c, IVORY, 0.7))
      text(d, String(i + 1), x, y + 4, NIGHT, 1, 'center')
    }
    plate(d, 350, 16, 183, 155, '#efcf96', '#ffc468')
    for (let i = 0; i < 9; i++) d.r(356, 33 + 15 * i, 171, 1, '#dbb986')
    for (const x of [359, 523]) rivet(d, x, 24)
    text(d, 'THE SKETCH', 442, 28, plum, 1.5, 'center')
    d.r(361, 139, 161, 3, '#67454c')
    for (let i = 0; i < 4; i++) {
      const x = 381 + 40 * i
      d.r(x - 1, 54, 3, 86, '#825551')
      text(d, ABC[i], x, 147, plum, 1.5, 'center')
    }
    p.goal.forEach((v, i) => {
      const x = 381 + 40 * v,
        y = 127 - 12 * height(p.goal, i),
        w = 6 + 2 * i
      d.r(x - w, y, 2 * w, 12, plum)
      d.r(x - w + 1, y + 1, 2 * w - 2, 10, stack[i])
      text(d, String(i + 1), x, y + 2, NIGHT, 1, 'center')
    })
  }
  copies(p: Extract<Plan, { kind: 'copies' }>) {
    const { d, focus, s, old, t, k } = this
    const next = focus >= 0 ? move(p, s, focus) : undefined
    for (let i = 0; i < 2; i++) {
      const left = 14 + 326 * i,
        c = i ? '#f36b78' : '#3ec4bc'
      const X = (n: number) => left + 13 + (n % 7) * 26,
        Y = (n: number) => 53 + Math.floor(n / 7) * 26
      plate(d, left - 6, 34, 194, 142, '#cca079', IVORY)
      text(d, i ? 'LYCEUM COPY' : 'OFFICE COPY', left + 90, 12, c, 1.5, 'center')
      for (let cell = 0; cell < 35; cell++) {
        const x = X(cell),
          y = Y(cell),
          block = p.floors[i][Math.floor(cell / 7)][cell % 7] === '#'
        d.r(x - 12, y - 12, 25, 25, block ? '#54324c' : cell % 2 ? '#f3d7aa' : '#ffe4b0')
        if (block) {
          d.r(x - 11, y - 11, 22, 19, '#97545d')
          d.r(x - 10, y - 10, 20, 2, '#c97c69')
          for (let j = -1; j <= 1; j++) d.line(x - 6 + j * 3, y + 4, x + 2 + j * 3, y - 4, '#583c54', 2)
        }
        if (cell === p.goal[i]) {
          star(d, x, y, 13, NIGHT)
          star(d, x, y, 10, GOLD)
        }
      }
      if (next && next[i] !== s[i]) {
        const delta = Math.sign(next[i] - s[i]) * (X(s[i]) === X(next[i]) ? 7 : 1)
        for (let u = s[i] + delta; u !== next[i]; u += delta) d.oval(X(u), Y(u), 2, 2, plum)
        d.ring(X(next[i]), Y(next[i]), 11, 11, '#5e4c5c')
      }
      const x = lerp(X(old[i]), X(s[i]), k),
        y = lerp(Y(old[i]), Y(s[i]), k)
      d.oval(x, y + 8, 11, 3, '#885858')
      plate(d, x - 11, y + 1, 22, 8, c, NIGHT)
      d.r(x - 5, y - 6, 10, 7, NIGHT)
      d.oval(x, y - 6, 8, 6, NIGHT)
      d.oval(x, y - 7, 7, 5, c)
      d.r(x - 4, y - 10, 4, 2, IVORY)
      if (s[i] === p.goal[i]) {
        gleam(d, x + 9, y - 9, 3 + Math.sin(t * 0.11), MINT)
        text(d, '✓', x, y + 1, MINT, 1, 'center', NIGHT)
      }
    }
    text(d, 'DIRECTION', 270, 9, PALE, 1, 'center')
    for (let i = 0; i < 4; i++) {
      const y = 39 + 36 * i,
        on = i === focus
      plate(d, 223, y - 10, 94, 26, on ? GOLD : indigo, on ? IVORY : '#72647f')
      text(d, arrows[i], 249, y - 4, on ? NIGHT : MINT, 2, 'center')
      d.r(269, y - 6, 1, 17, on ? brass : '#585073')
      text(d, arrows[reflected(p, i)], 290, y - 4, on ? NIGHT : ROSE, 2, 'center')
      this.point(i, 270, y - 12)
    }
  }

  loom(p: Extract<Plan, { kind: 'loom' }>) {
    const { d, old, s, t, focus, k } = this,
      w = p.wide,
      dx = 43
    const X = (i: number) => 194 + (i - (w - 1) * 0.5) * dx,
      Y = (j: number) => 68 + j * dx
    for (let j = 0; j < 2; j++) {
      const x = j ? X(w - 1) + 30 : X(0) - 41
      d.r(x, 43, 12, 138, '#8b4c4a')
      d.r(x + 3, 44, 3, 137, brass)
      gem(d, x + 6, 61, 9, 29, j ? ROSE : SURF)
      rivet(d, x + 5, 171)
    }
    for (let i = 0; i < w; i++) {
      const x = X(i)
      for (let j = -2; j <= 2; j++) d.r(x + j * 7, 42, 2, 135, '#b77676')
      plate(d, x - 15, 19, 30, 22, focus === i ? GOLD : indigo, focus === i ? IVORY : '#705374')
      text(d, ABC[i] + '↓', x, 24, focus === i ? NIGHT : IVORY, 1.5, 'center')
      this.point(i, x, 13)
    }
    for (let j = 0; j < 3; j++) {
      const y = Y(j)
      plate(d, 18, y - 11, 50, 24, focus === w + j ? GOLD : indigo, focus === w + j ? IVORY : '#705374')
      text(d, String(j + 1) + ' →', 43, y - 4, focus === w + j ? NIGHT : IVORY, 1.5, 'center')
      this.point(w + j, 43, y - 15)
    }
    function tile(x: number, y: number, r: number, v: number, lit: boolean) {
      const c = [SURF, ROSE, '#cf9fff'][v]
      const l = lit ? GOLD : mix(c, NIGHT, 0.56)
      d.poly(l, [
        x - r,
        y - r + 5,
        x - r + 5,
        y - r,
        x + r - 4,
        y - r,
        x + r + 1,
        y - r + 5,
        x + r + 1,
        y + r - 4,
        x + r - 4,
        y + r + 1,
        x - r + 5,
        y + r + 1,
        x - r,
        y + r - 4,
      ])
      d.r(x - r + 3, y - r + 3, 2 * r - 5, 2 * r - 5, mix(c, NIGHT, 0.42))
      d.r(x - r + 3, y - r + 3, 2 * r - 5, r - 2, c)
      d.r(x - r + 5, y - r + 3, 2 * r - 9, 2, IVORY)
      d.r(x - r + 3, y + 1, 2 * r - 5, r - 6, mix(c, NIGHT, 0.21))
      emblem(d, v, x, y, r * 0.5, NIGHT)
      emblem(d, v, x, y, r * 0.5 - 3, mix(c, IVORY, 0.53))
      if (lit) gleam(d, x + r - 4, y - r + 4, 2 + Math.sin(t * 0.1), IVORY)
    }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < w; i++) {
        const id = j * w + i,
          turn = old[id] !== s[id] ? (1 - k) * 0.92 : 0
        tile(
          X(i),
          Y(j),
          Math.round(20 - 10 * Math.sin(Math.PI * turn)),
          turn > 0.5 ? old[id] : s[id],
          i === focus || w + j === focus,
        )
      }
    plate(d, 342, 24, 186, 143, '#2a2647', '#966792')
    for (const y of [31, 158]) for (const x of [350, 519]) rivet(d, x, y)
    text(d, 'THE PATTERN', 435, 37, IVORY, 1.5, 'center')
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < w; i++)
        tile(435 + (i - 0.5 * (w - 1)) * 33, 72 + j * 33, 15, p.goal[j * w + i], false)
  }
  train(p: Extract<Plan, { kind: 'train' }>) {
    const { d, s, old, focus, t, k } = this
    const wide = Math.max(...p.stops.map((it) => it[0]))
    const X = (i: number) => 270 + (p.stops[i][0] - wide * 0.5) * (wide > 3 ? 99 : 123)
    const Y = (i: number) => 34 + p.stops[i][1] * 63
    for (let j = 0; j < 24; j++) {
      const x = 13 + j * 22,
        y = 35 + ((79 * j + 36) % 128)
      if (j % 4 === 0) gleam(d, x, y, 2, '#704872')
      else {
        d.poly('#342e56', [x - 6, y + 4, x, y - 10, x + 6, y + 4])
        d.r(x - 1, y + 4, 2, 4, '#493d64')
      }
    }
    let n = 0
    for (const [i, [u, v]] of p.track.entries()) {
      const x = X(u),
        y = Y(u),
        dx = X(v) - x,
        dy = Y(v) - y,
        L = Math.hypot(dx, dy)
      const active = (u === s[0] && v === focus) || (u === focus && v === s[0]),
        lit = !!(s[1] & (1 << i))
      if (lit) n++
      const hue = lit ? MINT : '#a097bc'
      function bar(a: number, b: number, w: number, color: string) {
        d.line(x + dx * a - dy * w, y + dy * a + dx * w, x + dx * b + dy * w, y + dy * b - dx * w, color, 2)
      }
      for (let j = 0; j < L; j += 9) bar(j / L, j / L, 6 / L, lit ? '#458b89' : '#605376')
      for (const h of [-3, 3]) {
        const nx = (h * dy) / L,
          ny = (-h * dx) / L
        d.line(x + nx, y + ny, x + dx + nx, y + dy + ny, hue, 2)
      }
      if (active) {
        for (let j = 0; j < 5; j++) {
          const pos = ((t % 72) / 72 + j) * 0.2
          const h = u === s[0] ? pos : 1 - pos
          d.oval(x + dx * h, y + dy * h, 2, 2, GOLD)
        }
      }
    }
    for (let i = 0; i < p.stops.length; i++) {
      const x = X(i),
        y = Y(i),
        lit = i === focus,
        end = i === p.goal[0]
      d.oval(x, y + 2, 16, 16, NIGHT)
      d.oval(x, y, 15, 15, lit ? GOLD : IVORY)
      d.oval(x, y, 12, 12, lit ? '#874358' : indigo)
      if (end) {
        d.halo(x + 17, y, 29, GOLD, 0.36)
        star(d, x + 18, y, 10, NIGHT)
        star(d, x + 18, y, 8)
      }
      text(d, ABC[i], x, y - 6, lit ? GOLD : IVORY, 2, 'center')
      this.point(i, x, y - 21)
    }
    const x = lerp(X(old[0]), X(s[0]), k),
      y = lerp(Y(old[0]), Y(s[0]), k) - 22
    plate(d, x - 13, y - 7, 26, 11, '#cc5247', GOLD, 1)
    d.r(x - 11, y - 10, 8, 5, brass)
    d.r(x - 12, y - 12, 10, 3, GOLD)
    d.r(x + 3, y - 14, 9, 12, '#b34e48')
    d.r(x + 5, y - 12, 6, 6, MINT)
    d.r(x + 1, y - 15, 13, 2, GOLD)
    for (const i of [-8, 6]) wheel(d, x + i, y + 5, 4, t * 0.06)
    const side = wide > 3 ? 18 : 23
    text(d, String(n), side, 15, MINT, 1.5, 'center')
    d.r(side - 10, 30, 20, 1, '#a4808b')
    text(d, String(p.track.length), side, 37, IVORY, 1.5, 'center')
  }
  cases(p: Extract<Plan, { kind: 'cases' }>) {
    const { d, s, old, k, focus, t, a } = this
    const x0 = 196,
      y0 = 8,
      unit = 28
    plate(d, x0 - 4, y0 - 4, 176, 176, '#a36a51', GOLD)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        const x = x0 + i * unit,
          y = y0 + j * unit
        d.r(x, y, unit, unit, j === 2 ? '#4c3650' : '#23233d')
        d.r(x, y, unit - 1, unit - 1, j === 2 ? '#613f4b' : (i + j) % 2 ? '#2e3150' : '#343454')
        d.r(x + 11, y + 12, 3, 2, '#7b5868')
      }
    const exit = y0 + unit * 2
    d.r(364, exit, 68, unit, '#593c44')
    d.r(364, exit + 1, 68, 2, brass)
    d.r(364, exit + unit - 3, 68, 2, brass)
    for (let i = 0; i < 3; i++) text(d, '→', 376 + 19 * i, exit + 5, GOLD, 2, 'center')
    lamp(d, 439, exit - 6, true)
    text(d, 'EXIT', 394, exit - 19, GOLD, 1.5, 'center')
    const left = 81
    for (const [i, [v, f, len]] of p.blocks.entries()) {
      const pos = lerp(old[i], s[i], k),
        x = x0 + (v ? f : pos) * unit,
        y = y0 + (v ? pos : f) * unit
      const w = (v ? 1 : len) * unit,
        h = (v ? len : 1) * unit
      const c = i === 0 ? GOLD : v ? '#76bde0' : '#e68486'
      const grabbed = this.seats.some((j) => a.club.hold[j] === i),
        on = focus === i
      const shelf = 24 + (i % 5) * 35,
        X = left + (i < 5 ? -36 : 36)
      plate(d, X - 27, shelf - 10, 54, 22, on ? GOLD : indigo, on ? IVORY : '#6e5473')
      text(d, ABC[i] + ' ' + (v ? '↑↓' : '←→'), X, shelf - 4, on ? NIGHT : c, 1.5, 'center')
      this.point(i, X, shelf - 15)
      plate(d, x + 1, y + 1, w - 2, h - 2, mix(c, NIGHT, 0.24), on || grabbed ? IVORY : NIGHT, 3)
      d.r(x + 4, y + 4, w - 8, h - 10, c)
      d.r(x + 4, y + 3, w - 8, 2, mix(c, IVORY, 0.63))
      for (const k of [9, (v ? h : w) - 11]) {
        if (v) d.r(x + 3, y + k, w - 6, 3, '#52426d')
        else d.r(x + k, y + 3, 3, h - 6, '#52426d')
      }
      if (on || grabbed) {
        const col = grabbed ? MINT : IVORY
        d.r(x + 1, y + 2, 2, h - 4, col)
        d.r(x + w - 3, y + 2, 2, h - 4, col)
        d.r(x + 2, y + 1, w - 4, 2, col)
        d.r(x + 2, y + h - 3, w - 4, 2, col)
        if (grabbed) gleam(d, x + w - 3, y + 3, 3 + Math.sin(t * 0.12), MINT)
      }
      text(d, ABC[i], x + w * 0.5, y + h * 0.5 - 6, plum, 1.5, 'center')
    }
    if (focus >= 0) {
      text(d, 'CASE ' + ABC[focus], 450, 116, PALE, 1.5, 'center')
      const vert = p.blocks[focus][0]
      for (const i of [0, 1])
        text(
          d,
          arrows[vert ? i * 2 : i ? 1 : 3],
          433 + i * 34,
          137,
          move(p, s, focus * 2 + i) ? MINT : '#635573',
          2.5,
          'center',
        )
    }
  }
}
export function machine(d: Ink, a: App, preview?: State) {
  const b = new Bench(d, a, preview),
    p = a.club.plan
  switch (p.kind) {
    case 'locks':
      b.locks(p)
      break
    case 'organ':
      b.organ(p)
      break
    case 'copies':
      b.copies(p)
      break
    case 'loom':
      b.loom(p)
      break
    case 'train':
      b.train(p)
      break
    case 'cases':
      b.cases(p)
      break
  }
}
