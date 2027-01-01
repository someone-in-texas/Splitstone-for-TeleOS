import { Ink, IVORY, GOLD, MINT, ROSE, PALE, NIGHT, colors, emblem, gleam, mix, round } from './ink.ts'
import { text, fit, plate, label, width } from './type.ts'
import { headroom } from './rock.ts'
import { cart, rail } from './river.ts'
import { lamp } from './scenery.ts'
import { carts, routes, belt, held, needsChute } from '../arcade/delivery.ts'
import { quantity, Rule, marquee, nextMedal } from '../arcade/rules.ts'
import { wrap, clamp, duration } from '../util.ts'
import type { Run } from '../play/run.ts'
import type { Body } from '../play/world.ts'

// Follow the live hand, including the exact frame of a catch. Use the
// other hand near a wall or a teammate. Leave both faces clear if boxed in.
export function carrySpot(g: Run, r: Body, nests: number[] = []) {
  const y = r.y - 14
  const clear = (x: number) =>
    x >= 13 &&
    x <= g.def.length - 13 &&
    !g.w.rocks.some((other) => {
      if (other === r || other.lane !== r.lane || Math.abs(other.y - r.y) > 33) return false
      const gap = g.arc && held(g, other) ? 49 : 31
      return Math.abs(other.x - x) < gap
    })
  const hands = [r.x + 28 * r.face, r.x - 28 * r.face].filter(clear)
  const x = hands.find((x) => !nests.some((n) => Math.abs(n - x) < 34)) ?? hands[0]
  if (x !== undefined) return { x, y }
  return { x: r.x, y: r.y - Math.max(50, headroom(g.party[r.id].look) + 16) }
}

export function geode(d: Ink, x: number, y: number, c: number, t: number, light = true) {
  d.save(x, y)
  const col = colors[c]
  if (light) d.halo(0, 0, 25, col, 0.48)
  emblem(d, c, 0, 0, 10, NIGHT)
  emblem(d, c, 0, 0, 8, col)
  emblem(d, c, 0, 1, 5, mix(col, NIGHT, 0.4))
  emblem(d, c, -1, -1, 3, IVORY)
  emblem(d, c, -1, -1, 1, col)
  gleam(d, 3, -6, Math.sin(t * 0.09) * 2)
  d.end()
}
export function deliveryScene(d: Ink, g: Run, lane: number, t: number) {
  const { w } = g,
    a = g.arc!
  d.r(-160, 6, 700, 131, '#1c154785')
  for (const q of routes(a, lane)) {
    const color = colors[q.to],
      x = q.x
    d.r(x - 18, -60, 37, 103, NIGHT)
    d.r(x - 15, -60, 31, 104, '#373653')
    for (let j = 0; j < 5; j++) d.r(x - 14, j * 11 - 18, 29, 2, '#5f5f86')
    d.r(x - 19, 36, 39, 11, NIGHT)
    d.r(x - 17, 38, 35, 4, color)
    d.oval(x, 46, 18, 5, NIGHT)
    d.oval(x, 46, 12, 3, '#452848')
    d.r(x - 20, 108, 41, 28, NIGHT)
    d.r(x - 17, 110, 35, 26, '#332d57')
    for (let j = 0; j < 3; j++) {
      const Y = 111 + wrap(j * 8 + Math.floor(t / 4), 20)
      d.path(color, [x - 9, Y, x, Y + 4, x + 9, Y])
    }
    label(d, '→ ' + 'ABCD'[q.to], x, 63, color)
  }
  for (const c of carts(a, lane)) {
    const color = colors[c.color],
      X = c.x
    rail(d, X - 29, 131, 58)
    cart(d, X, 131, t, mix(color, NIGHT, 0.22), 44)
    d.r(X - 1, 57, 3, 51, NIGHT)
    d.r(X, 60, 1, 45, color)
    d.oval(X, 55, 16, 16, NIGHT)
    d.oval(X, 55, 14, 14, mix(color, NIGHT, 0.73))
    geode(d, X, 55, c.color, t)
  }
  if (a.index === 1) {
    const dir = belt(a, lane, w.t)
    for (let j = 0; j < 21; j++) {
      const X = wrap(j * 18 + Math.floor(t * 0.61) * dir, 352)
      d.path(GOLD, [X, 126, X + 5 * dir, 130, X, 134], 2)
    }
  }
}
export function deliveryFront(d: Ink, g: Run, lane: number, t: number) {
  const a = g.arc!
  for (const p of a.loads) {
    if (p.lane !== lane) continue
    let { x, y } = p.held >= 0 ? carrySpot(g, g.w.rocks[p.held]) : p
    if (p.pipe > 0) y = p.pipe > 22 ? 116 + (44 - p.pipe) : 49 + (22 - p.pipe) * 1.5
    geode(d, x, y, p.color, t + p.id * 19)
    if (p.bonus) gleam(d, x - 10, y - 9, 3, GOLD)
    if (needsChute(a, p)) {
      const leftHand = p.held >= 0 && x < g.w.rocks[p.held].x
      const arrow = x > g.def.length - 19 || (leftHand && x >= 19) ? x - 11 : x + 11
      d.oval(arrow, y - 8, 6, 6, NIGHT)
      text(d, '↓', arrow, y - 12, GOLD, 1, 'center')
    }
    if (p.parked) label(d, 'Hold', x, y - 20, MINT)
  }
}
export function arcadeBar(d: Ink, g: Run, single: boolean, right: number, notice = false) {
  const a = g.arc!,
    c = a.practice ? MINT : a.remaining < 600 ? ROSE : GOLD
  const time = a.practice ? 'Practice' : duration(Math.ceil(a.remaining / 60)),
    next = nextMedal(a)
  const bonus = (a.twist === Rule.lights && marquee(g)) || (a.twist === Rule.gold && a.progress % 4 === 3)
  if (bonus) {
    const y = single ? 1 : 163
    const dot = g.opt.reduceMotion ? 0 : Math.floor(g.w.t / 8) % 4
    d.r(0, y, right, 4, NIGHT)
    for (let j = 0; j < right / 14; j++) {
      d.r(3 + j * 14, y + 1, 7, 2, (j - dot) % 4 ? GOLD : IVORY)
    }
  }
  const goal =
    next && a.progress < next.goal
      ? a.progress + '/' + quantity(a.family, next.goal)
      : quantity(a.family, a.progress)
  const chain = a.streak + (next && a.longest < next.chain ? '/' + next.chain : '') + 'x'
  const target = next ? '→ ' + next.medal : a.practice ? 'Bronze ✓' : 'Gold ✓'
  const s = [time, a.score + ' pts', goal, chain, target].join('   ') + (bonus ? '   ★ 2x' : '')
  // Leave space on the right for a points popup and the two spare portraits.
  const compact = notice || (g.crew.count === 2 && !g.crew.overview)
  const w = clamp(width(s) + 20, 209, single || compact ? 278 : 420)
  const x = single ? 9 : compact ? 153 - w / 2 : 320 - w / 2,
    y = single ? 9 : 169
  plate(d, x, y, w, 22, '#13162e', c)
  fit(d, s, x + w / 2, y + 6, w - 20, IVORY, 1, 'center')
  const progress = a.practice ? (next ? a.progress / next.goal : 1) : a.remaining / a.total
  d.r(x + 6, y + 17, (w - 12) * progress, 2, c)
  if (a.flash && a.lastBy >= 0) {
    const n = a.lastPoints
    label(
      d,
      '+' + n + (a.extra >= 60 ? ' +' + Math.floor(a.extra / 60) + 's' : ''),
      Math.min(right - 46, x + w + (a.extra ? 37 : 24)),
      y + 7,
      colors[a.lastBy],
    )
  }
}

import { ledge, ready } from '../arcade/climb.ts'

export function pillar(d: Ink, X: number, y: number, h: number, col: string, t: number) {
  d.poly(NIGHT, [
    X - h - 1,
    y,
    X - h + 6,
    y - 5,
    X + h - 6,
    y - 5,
    X + h + 1,
    y,
    X + h + 1,
    y + 138,
    X - h - 1,
    y + 138,
  ])
  d.r(X - h, y, h * 2, 132, '#393456')
  d.r(X - h + 1, y, 11, 132, '#5a5278')
  d.r(X + h - 12, y, 12, 132, '#211e42')
  d.r(X - 2, y, 2, 132, '#695775')
  for (let j = 0; j < 5; j++) {
    d.r(X - h + 3, y + j * 23 + 4, h * 2 - 6, 2, NIGHT)
    d.r(X - h + 5, y + j * 23 + 6, 14, 1, '#68537d')
  }
  d.poly(col, [X - h, y, X - h + 7, y - 5, X + h - 7, y - 5, X + h, y, X + h - 6, y + 4, X - h + 6, y + 4])
  if (col === GOLD) {
    d.halo(X, y, 36, GOLD, 0.47)
    d.r(X - h, y, h * 2, 2, IVORY)
    for (let j = -1; j <= 1; j++)
      d.path(IVORY, [X + j * 12 - 4, y - 10, X + j * 12, y - 6, X + j * 12 + 4, y - 10], 2)
    gleam(d, X, y - 22 + Math.sin(t * 0.14) * 2, 3, GOLD)
  }
}
export function basaltScene(d: Ink, g: Run, lane: number, t: number) {
  const a = g.arc!,
    n = a.steps[lane],
    live = ready(a, lane)
  // The foam and sparks can rest. Moving ledges must still match collisions.
  const p = ledge(a, lane, n, g.w.t),
    target = ledge(a, lane, n + 1, g.w.t),
    col = live ? GOLD : PALE
  for (let i = 0; i <= 1; i++) {
    const pt = i ? target : p,
      X = pt.x,
      h = pt.half
    const y = pt.y + (!live && i ? 78 : 0)
    pillar(d, X, y, h, i ? col : MINT, t)
  }
  const y = a.foam[lane]
  d.r(-200, y, 790, 89, '#a3375b')
  d.r(-200, y + 8, 790, 4, '#ff694e')
  for (let i = 0; i < 95; i++) {
    const X = i * 9 - 200,
      h = round(3 * Math.sin(t * 0.07 + i * 0.45))
    d.oval(X, y + h + 2, 7, 4, '#f68156')
    d.oval(X, y + h, 6, 2, '#ffc668')
    d.r(X - 1, y + h - 2, 4, 1, IVORY)
  }
  for (let j = 0; j < 32; j++) {
    const X = wrap(j * 181, 365) - 20,
      T = wrap(t * 0.32 + 17 * j, 29)
    if (T < 20) d.r(X, y - T, 2, 2, GOLD)
  }
}
export function bubble(d: Ink, r: Body) {
  d.halo(r.x, r.y - 14, 32, MINT, 0.3)
  d.ring(r.x, r.y - 14, 21, 23, '#7bddec')
  d.line(r.x - 14, r.y - 29, r.x - 9, r.y - 33, IVORY, 2)
  d.r(r.x + 13, r.y - 4, 3, 3, IVORY)
}

import { trace, reach, liveLanes, fault } from '../arcade/radio.ts'
import { station } from '../play/world.ts'
import { gem } from './ink.ts'
export function mirror(d: Ink, x: number, y: number, k: number, focus: boolean) {
  d.oval(x, y, 11, 11, NIGHT)
  d.oval(x, y, 9, 9, '#384774')
  d.ring(x, y, 10, 10, focus ? GOLD : PALE, focus ? 2 : 1)
  d.line(x - 5, y - 5 * k, x + 5, y + 5 * k, '#549cde', 3)
  d.line(x - 5, y - 5 * k, x + 5, y + 5 * k, IVORY, 2)
  if (focus) d.path(GOLD, [x - 3, y - 15, x, y - 12, x + 3, y - 15])
}
export function radioScene(d: Ink, g: Run, lane: number, mini = false) {
  const a = g.arc!,
    q = a.relays[lane],
    on = !!station(g.w, lane),
    live = liveLanes(a).includes(lane) && on
  const col = colors[lane],
    lit = q.powered || live ? MINT : on ? col : PALE
  plate(d, 62, 22, 249, 112, '#101732', '#755889')
  d.r(67, 27, 239, 101, '#172045')
  for (let i = 0; i < 8; i++) d.r(73 + i * 32, 27, 1, 101, '#272f5b')
  for (let i = 0; i < 4; i++) d.r(67, 29 + i * 31, 239, 1, '#272f5b')
  d.r(36, 52, 8, 80, NIGHT)
  d.r(38, 52, 2, 80, col)
  lamp(d, 40, 55, on)
  for (const [j, path] of [q.points, q.fork].entries()) {
    if (!path.length) continue
    const [x, y] = path[0],
      [u, v] = path.at(-1)!
    const points = trace(q, path)
    const truePath = points.at(-1) === path.at(-1)
    const target = live || q.powered ? MINT : on ? col : '#9186b8'
    d.path(NIGHT, points.flat(), 5)
    d.path(on ? mix(target, NIGHT, 0.5) : '#444370', points.flat(), 3)
    d.path(truePath ? target : ROSE, points.flat(), 1)
    if (!j) {
      d.path(target, [x - 3, y - 4, x + 1, y, x - 3, y + 4], 2)
    } else {
      d.oval(x, y, 7, 7, NIGHT)
      emblem(d, 3, x, y, 5, MINT)
    }
    d.oval(u, v, 10, 10, NIGHT)
    d.ring(u, v, 8, 8, target, 1)
    gem(d, u, v + 6, 4, 12, truePath ? MINT : GOLD, 0)
    if (!truePath) {
      const [X, Y] = points.at(-1)!
      d.line(X - 3, Y - 3, X + 3, Y + 3, ROSE, 2)
      d.line(X + 3, Y - 3, X - 3, Y + 3, ROSE, 2)
    }
    if (live && !q.cooldown) {
      let frac = clamp((a.beam[lane] / reach(a)) * (a.index === 2 ? 2 : 1), 0, a.index === 2 ? 2 : 1)
      if (frac > 1) frac = 2 - frac
      const z = frac * (points.length - 1),
        i = Math.min(Math.floor(z), points.length - 2)
      const [X, Y] = points[i],
        [U, V] = points[i + 1]
      const px = X + (z - i) * (U - X),
        py = Y + (z - i) * (V - Y)
      d.halo(px, py, 20, lit, 0.66)
      gleam(d, px, py, 3)
    }
  }
  for (const [i, [x, y]] of q.mirrors.entries()) {
    const focus = on && q.cursor === i && !q.powered,
      k = q.angles[i] ? 1 : -1
    mirror(d, x, y, k, focus)
    if (a.twist === Rule.chain && on && q.cursor + 1 === i && !q.powered) d.ring(x, y, 11, 11, ROSE)
  }
  // Keep the transmission order and each station's progress in every
  // operator's pane. A shape carries the status even with identical outfits.
  if (!mini && g.w.rocks[lane].x < 95) {
    const duo = a.twist === Rule.duo
    const order = duo ? [0, 1, 3, 2] : a.route
    const active = liveLanes(a)
    for (const [i, id] of order.entries()) {
      const other = a.relays[id]
      const mark = other.powered ? '♪' : !station(g.w, id) ? '-' : fault(other) >= 0 ? '×' : '✓'
      const color = active.includes(id) ? GOLD : mark === '-' ? PALE : mark === '×' ? ROSE : MINT
      const x = 173 + 40 * i
      label(d, 'ABCD'[id] + ' ' + mark, x, 149, color)
      if (id === lane) d.r(x - 10, 161, 20, 2, colors[id])
      if (i < 3) text(d, duo && i === 1 ? '•' : '→', x + 20, 149, IVORY, 1, 'center')
    }
  }
  if (q.powered) d.halo(40, 48, 50, MINT, 0.5)
}
