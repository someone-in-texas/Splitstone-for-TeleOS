import type { App } from '../app.ts'
import { Ink, IVORY, ROSE, GOLD, MINT, NIGHT, PALE, colors, emblem } from '../art/ink.ts'
import { text, fit, plate, block } from '../art/type.ts'
import { rock } from '../art/rock.ts'
import { runRoof, cues, dashCard } from '../art/dash.ts'
import {
  lines,
  routes,
  counts,
  goals,
  arrival,
  early,
  instructions,
  prompts,
  roundTicks,
  moveNames,
  type Roof,
} from '../arcade/dash.ts'
import { heading, button, ticket, footer, backdrop } from './panels.ts'
import { duration, clamp } from '../util.ts'

const tiers = ['Bronze', 'Silver', 'Gold'],
  tones = ['#ef9b67', '#c4d6ea', GOLD]
export function signs(a: App, id: number) {
  return routes[id].map((i) => a.key(prompts[i]) + '  ' + moveNames[i]).join('        ')
}
function choose(d: Ink, a: App, t: number) {
  const h = a.dash,
    id = h.index,
    practice = a.hub.practice
  const groups = ['standard', 'assist', 'practice']
  const group = groups[((practice ? 2 : a.opt.assist ? 1 : 0) + h.page) % 3]
  backdrop(d, t, GOLD)
  heading(d, 'Arcade   /   Train roof   /   ' + (practice ? 'Practice' : '80 seconds'), 'Trestle Dash')
  for (const [i, name] of lines.entries()) button(d, 31, 55 + i * 28, 179, 25, name, i === id)
  plate(d, 223, 55, 387, 146, NIGHT, '#86607a')
  dashCard(d, a, id, 226, 58, 381, 140, t)
  block(d, instructions[id], 417, 211, 368, IVORY, 1.5, 'center')
  const required = goals(counts[id])
  fit(
    d,
    practice ? 'Practice waits for every move' : required.map((n, i) => tiers[i] + ' ' + n).join('  '),
    120,
    232,
    181,
    GOLD,
    1,
    'center',
  )
  text(d, 'Lanterns   /   ' + counts[id] + ' signals', 120, 217, PALE, 1, 'center')
  fit(d, signs(a, id) + '     •     Tap as the sign reaches your rock', 320, 254, 589, MINT, 1.5, 'center')
  d.r(33, 273, 574, 1, '#655072')
  text(d, '←  ' + group.toUpperCase() + '  →', 40, 285, GOLD)
  text(d, 'Local bests', 40, 301, PALE)
  for (const [i, key] of ['1p', '2p', '3p', '4p', 'mixed'].entries()) {
    const q = a.hub.book.dash[[id, group, key].join('/')],
      x = 191 + i * 90
    text(d, key.toUpperCase(), x, 283, i + 1 === a.crew.count ? GOLD : PALE, 1, 'center')
    text(d, q ? String(q.points) : '-', x, 299, q?.medal ? tones[q.medal - 1] : IVORY, 1.5, 'center')
  }
  footer(
    d,
    a.key(
      '↑ ↓ Route   {a} Play / join    {hit} ' +
        (practice ? 'Timed' : 'Practice') +
        '    {menu} Players    {b} Back',
    ),
  )
}
function hud(d: Ink, a: App, m: Roof) {
  const ticks = roundTicks - m.ticks,
    targets = goals(m.total)
  d.r(0, 0, 640, 40, '#11112df8')
  d.r(0, 39, 640, 3, '#744566')
  d.r(0, 39, (640 * m.ticks) / roundTicks, 3, GOLD)
  const stat = (x: number, title: string, value: string, c = IVORY) => {
    text(d, title, x, 5, PALE, 1, 'center')
    fit(d, value, x, 18, 107, c, 2, 'center')
  }
  stat(62, 'Team', String(m.score), GOLD)
  stat(
    184,
    m.practice ? 'Lanterns' : m.medal === 3 ? 'Gold ✓' : 'To ' + tiers[m.medal],
    m.practice ? String(m.lit) : m.lit + ' / ' + (targets.find((n) => n > m.lit) ?? m.total),
    MINT,
  )
  stat(288, 'All clear', m.chain + 'x')
  stat(
    521,
    m.practice ? 'Practice' : 'Time',
    m.practice ? 'Free' : duration(Math.ceil(ticks / 60)),
    ticks < 610 && !m.practice ? ROSE : IVORY,
  )
  text(d, m.direction === 1 ? '←' : '→', 601, 12, GOLD, 2, 'center')
  text(d, 'Next', 397, 5, PALE, 1, 'center')
  for (const [j, s] of m.preview().entries()) {
    const X = 375 + j * 22
    d.oval(X, 27, 9, 9, cues[s.kind])
    text(d, ['↑', '↓', '♪'][s.kind], X, 21, NIGHT, 1.5, 'center')
  }
  d.r(0, 271, 640, 60, '#14132f')
  for (let i = 0; i < 4; i++) {
    const x = 10 + 157 * (3 - i),
      seat = a.crew.owner(i),
      c = colors[i]
    if (seat < 0) {
      ticket(d, x, 276, 150, 45)
      text(d, 'Join any time', x + 75, 285, PALE, 1.5, 'center')
      text(d, 'Use a free pad', x + 75, 303, PALE, 1, 'center')
      continue
    }
    const next = m.upcoming(i)
    const left = next ? arrival(next, i) - m.ticks : 1000
    const now = next && left <= early(a.opt.assist)
    const queued = next?.queued[i]
    ticket(d, x, 276, 150, 45, !!now, c)
    emblem(d, i, x + 13, 287, 4, c)
    fit(d, 'P' + (seat + 1) + ' ' + a.party[i].name, x + 22, 284, 89, c, 1)
    if (m.held === i) text(d, 'Go!', x + 140, 284, GOLD, 1, 'right')
    else if (queued) text(d, '✓', x + 140, 284, MINT, 1, 'right')
    const value =
      next && left <= 81
        ? a.key(prompts[next.kind], seat) + '  ' + moveNames[next.kind]
        : m.ticks > roundTicks - 128
          ? 'Last stop!'
          : 'Ready'
    fit(d, value, x + 75, 298, 135, now ? GOLD : IVORY, 1.5, 'center')
    if (next) {
      d.r(x + 9, 314, 132, 2, '#494460')
      d.r(x + 9, 314, 132 * clamp(1 - left / 80, 0, 1), 2, queued ? MINT : c)
    }
  }
  const hint =
    m.held !== -1
      ? 'Waiting for P' + (a.crew.owner(m.held) + 1) + '    •    Tap the move on the lit card'
      : m.ticks < 354
        ? 'Tap once when your button lights up'
        : signs(a, m.id)
  footer(d, hint + a.key('      {menu} Pause'))
}
function results(d: Ink, a: App, t: number, m: Roof) {
  backdrop(d, t, GOLD)
  heading(
    d,
    'Trestle Dash   /   ' + lines[m.id] + '   /   ' + m.key.split('/').slice(1).join('   •   '),
    m.record ? 'New best!' : 'Last stop',
  )
  for (let i = 0; i < 4; i++) {
    const x = 140 + i * 120
    d.oval(x, 126, 29, 5, NIGHT)
    rock(d, a.party[i].look, x, 126, t + i * 19, 'cheer', i < 2 ? 1 : -1, 1.36, true)
    const n = m.riders[i].hits
    text(d, n ? (n === 1 ? 'One clear' : n + ' clears') : a.party[i].name, x, 139, colors[i], 1, 'center')
  }
  text(d, m.score + ' points', 320, 163, GOLD, 2.5, 'center')
  fit(
    d,
    m.lit + ' lanterns   /   ' + m.perfect + ' perfect moves   /   ' + m.longest + 'x chain',
    320,
    192,
    585,
    MINT,
    1.5,
    'center',
  )
  const line = !m.clean
    ? 'Try Practice. The train will wait for your move.'
    : (m.players > 1 || m.changed ? 'Together!   ' : '') +
      m.clean +
      (m.clean === 1 ? ' signal clear' : ' signals clear')
  fit(d, line, 320, 215, 560, IVORY, 1.5, 'center')
  for (const [i, n] of goals(m.total).entries()) {
    const x = 132 + i * 188
    ticket(d, x - 84, 243, 168, 32, i < m.medal, tones[i])
    fit(
      d,
      tiers[i] + (m.practice && i ? '   Timed only' : '   ' + n + ' lights' + (i < m.medal ? ' ✓' : '')),
      x,
      253,
      155,
      i < m.medal ? tones[i] : PALE,
      1.5,
      'center',
    )
  }
  const best = a.hub.book.dash[m.key]
  fit(
    d,
    'Best   ' + best.points + ' pts    /    ' + best.lit + ' lights    /    ' + best.chain + 'x chain',
    320,
    295,
    545,
    PALE,
    1.5,
    'center',
  )
  footer(d, a.key('{a} Same train    {hit} Next route    {b} Choose route'))
}
export function drawDash(d: Ink, a: App) {
  const h = a.dash,
    m = h.court,
    t = a.opt.reduceMotion ? 0 : a.frames
  if (!m || h.mode === 'choose') {
    choose(d, a, t)
    return
  }
  if (h.mode === 'results') {
    results(d, a, t, m)
    return
  }
  runRoof(d, a, m)
  hud(d, a, m)
  if (h.mode === 'rally' && h.countdown) {
    plate(d, 245, 49, 150, 26, NIGHT, GOLD)
    text(d, 'Ready    ' + Math.ceil(h.countdown / 24), 320, 56, GOLD, 1.5, 'center')
  }
  if (h.mode === 'pause') {
    d.r(0, 0, 640, 360, '#080c22cb')
    ticket(d, 145, 23, 350, 314, true, GOLD)
    text(d, 'TRESTLE DASH PAUSED', 320, 49, GOLD, 2, 'center')
    h.choices.forEach((s, i) => button(d, 182, 79 + i * 31, 276, 26, s, i === h.row))
    fit(d, a.key('{a} Confirm    {hit} Guide    {b} Resume'), 320, 307, 324, PALE, 1.5, 'center')
  }
}
