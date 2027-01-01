import { Ink, NIGHT, PALE, IVORY, MINT, SURF, ROSE, GOLD, colors } from '../art/ink.ts'
import { fit, text, plate, block, label } from '../art/type.ts'
import { chime, lake, ball, rally } from '../art/lake.ts'
import { pip, rock } from '../art/rock.ts'
import { courts, directions, keyFor, grade, medals, wind, type Court } from '../arcade/moon.ts'
import { contribution, medals as tiers } from '../arcade/rules.ts'
import { heading, button, ticket, footer, backdrop } from './panels.ts'
import type { App } from '../app.ts'

const tones = [PALE, '#f59c72', '#c9eefc', GOLD]
const groups = ['standard', 'assist', 'practice']

export function moonCard(d: Ink, a: App, id: number, X: number, Y: number, w: number, h: number, t: number) {
  d.save(X, Y)
  d.clip(0, 0, w, h)
  d.c.scale(w / 640, h / 252)
  d.c.translate(0, -50)
  const rule = id === 5 ? Math.floor(t / 195) % 5 : id
  lake(d, rule, t)
  for (let i = 0; i < 5; i++) {
    const high = rule === 2 && i % 2 === 0
    const x = 88 + i * 116 + (rule === 1 ? 23 * Math.sin(i + t * 0.035) : 0)
    chime(d, { idx: i, x, y: high ? 94 : i % 2 ? 139 : 116, lit: i < 2, flash: 0, high }, t)
  }
  const k = (t % 144) / 144,
    b = Math.sin(k * Math.PI)
  const S = 137 * (1 - Math.cos(k * 2 * Math.PI)),
    x = 160 + S
  for (const i of [0, 1]) {
    const X = i ? 443 : 151
    d.oval(X, 277, 22, 4, NIGHT)
    rock(
      d,
      a.party[i].look,
      X,
      277,
      t + i * 20,
      Math.abs(x - X) < 40 ? 'cheer' : 'idle',
      i ? -1 : 1,
      1.64,
      true,
    )
  }
  ball(d, x, 220 - 111 * Math.abs(Math.sin(k * 2 * Math.PI)), 0, t * 0.17)
  if (rule === 4) ball(d, 550 - 223 * b, 214 - 88 * Math.abs(Math.sin(k * 2 * Math.PI + 0.9)), 1, t * 0.16)
  d.end()
}

function choose(d: Ink, a: App, t: number) {
  const h = a.lake,
    id = h.index
  const timed = !a.hub.practice
  const group = groups[((timed ? (a.opt.assist ? 1 : 0) : 2) + h.page) % 3]
  backdrop(d, t, SURF)
  heading(d, 'Arcade    /    Shared court    /    ' + (timed ? '75 seconds' : 'Practice'), 'Moonball', SURF)
  for (let i = 0; i < courts.length; i++) {
    button(d, 36, 55 + i * 28, 183, 25, courts[i], id === i)
  }
  fit(
    d,
    timed ? medals.map((n, i) => tiers[i + 1] + ' ' + n).join('   ') : 'Bronze at ' + medals[0] + ' bells',
    128,
    228,
    192,
    GOLD,
    1,
    'center',
  )
  plate(d, 237, 56, 371, 145, NIGHT, '#a076a0')
  moonCard(d, a, id, 240, 59, 365, 139, t)
  block(d, directions[id], 423, 211, 357, IVORY, 1.5, 'center', 10)
  text(d, a.key('Move under the seedpod.   {a} High catch   {roll} Dash'), 320, 254, MINT, 1.5, 'center')
  const book = a.hub.book.moon
  const row = [1, 2, 3, 4, 'mixed'].map((n) => book[keyFor(id, group, n)])
  d.r(36, 273, 568, 1, '#655072')
  text(d, '←  ' + group.toUpperCase() + '  →', 42, 285, GOLD, 1)
  text(d, 'Local bests', 42, 301, PALE, 1)
  for (const [i, q] of row.entries()) {
    const x = 192 + i * 90
    text(d, i < 4 ? i + 1 + 'P' : 'Mixed', x, 283, i + 1 === a.crew.count ? GOLD : PALE, 1, 'center')
    text(
      d,
      q ? String(q.points) : '-',
      x,
      299,
      q ? tones[grade(q.rings, group === 'practice')] : PALE,
      1.5,
      'center',
    )
  }
  footer(
    d,
    a.key(
      '↑ ↓ Court   {a} Play / join   {hit} ' +
        (timed ? 'Practice' : 'Timed') +
        '   {menu} Players   {b} Back',
    ),
  )
}

function hud(d: Ink, a: App, m: Court) {
  const left = Math.ceil(m.remaining / 60)
  d.r(0, 0, 640, 40, '#10142cf4')
  d.r(0, 39, 640, 2, '#573e61')
  const score = (name: string, x: number, n: string | number, c = IVORY) => {
    text(d, name, x, 5, PALE, 1, 'center')
    fit(d, String(n), x, 18, 94, c, 2, 'center')
  }
  const medal = m.medal
  const next = m.practice && medal ? undefined : medals[medal]
  score(
    next ? 'BELLS / ' + tiers[medal + 1].toUpperCase() : 'BELLS',
    48,
    next ? m.rings + '/' + next : m.rings,
    GOLD,
  )
  score('RALLY', 132, m.streak, MINT)
  score('SCORE', 500, m.score)
  score(
    m.practice ? 'PRACTICE' : 'TIME',
    594,
    m.practice ? '--' : left + 's',
    !m.practice && left < 11 ? ROSE : IVORY,
  )
  plate(d, 188, 4, 232, 31, '#252449', '#644b7c')
  const name = m.party
    ? '♪   Full tune!   +350'
    : m.id === 5
      ? courts[m.rule] + '    •    ' + Math.ceil((900 - (m.frames % 900)) / 60) + 's'
      : courts[m.id]
  fit(d, name, 304, 10, 204, m.party ? GOLD : IVORY, 1.5, 'center')
  for (let i = 0; i < 5; i++) d.r(242 + i * 26, 26, 20, 4, m.bells[i].lit ? MINT : '#78678a')
  const s = m.rule === 3 ? (wind(m.rule, m.frames) < 0 ? '← Wind' : 'Wind →') : ''
  if (s) label(d, s, 321, 55, SURF)
  let note = 'Stand on the mark.  Let go to aim for a bell.'
  if (m.reshuffle) note = directions[m.rule]
  else if (m.rule === 2 && (m.frames < 465 || !m.bells.some((v) => !v.lit && !v.high)))
    note = 'Tap {a} just before a catch for high bells.'
  else if (m.frames > 290)
    note =
      m.rule === 4
        ? 'Split the shore.  Watch both landing marks!'
        : m.streak > 4 && m.frames % 600 < 209
          ? 'Keep it up!  Each catch adds to your bonus.'
          : m.frames % 780 < 390
            ? a.crew.count > 1
              ? 'Lean to aim.  Pass for a team bonus.'
              : 'Lean to aim.   Use {roll} to cover more ground.'
            : 'Ring all five bells for a 350 point bonus!'
  if (m.practice && m.frames % 460 > 350) note = 'Use {menu} to finish your practice round.'
  d.r(0, 301, 640, 27, '#0d1233de')
  // Reserve a place on each shore, even when both pods return together.
  const sides = [false, false]
  for (const e of m.events) {
    if (e.kind !== 'catch' || !e.value) continue
    const seat = a.crew.owner(e.hue)
    if (seat < 0) continue
    let side = Number(e.x >= 320)
    if (sides[side]) side = 1 - side
    sides[side] = true
    const x = side ? 579 : 61
    plate(d, x - 51, 304, 102, 20, NIGHT, colors[e.hue])
    fit(d, 'P' + (seat + 1) + '  ' + e.value, x, 308, 92, colors[e.hue], 1.5, 'center')
  }
  fit(
    d,
    a.key(note),
    320,
    308,
    m.reshuffle && !sides.some(Boolean) ? 590 : 396,
    a.opt.large ? IVORY : MINT,
    1.5,
    'center',
  )
  const join = a.crew.count < 4 ? ' / join' : ''
  footer(d, a.key('← → Move / aim    {a} High catch' + join + '    {roll} Dash    {menu} Pause'))
}
function results(d: Ink, a: App, t: number, m: Court) {
  const q = m.medal,
    record = a.hub.book.moon[m.key]
  backdrop(d, t, SURF)
  heading(
    d,
    'Moonball   /   ' + courts[m.id] + '   /   ' + m.key.split('/').slice(1).join('   •   '),
    m.record ? 'New best!' : 'Back to shore',
  )
  for (let i = 0; i < 4; i++) {
    const x = [143, 225, 415, 497][i]
    d.oval(x, 135, 22, 4, NIGHT)
    rock(d, a.party[i].look, x, 134, t + 26 * i, 'cheer', i < 2 ? 1 : -1, 1.55, true)
    fit(
      d,
      contribution(m.returns[i], 'catch', 'catches') || a.party[i].name,
      x,
      142,
      77,
      colors[i],
      1,
      'center',
    )
  }
  pip(d, 320, 135, t, 'cheer', 1.74)
  text(d, m.score + ' points', 320, 155, GOLD, 3, 'center')
  fit(
    d,
    m.rings +
      (m.rings === 1 ? ' bell' : ' bells') +
      '    /    ' +
      m.songs +
      (m.songs === 1 ? ' tune' : ' tunes') +
      '    /    Best rally  ' +
      m.longest,
    320,
    189,
    540,
    IVORY,
    1.5,
    'center',
  )
  const detail = m.team ? 'Teammate returns   ' + m.team : 'High returns   ' + m.high
  text(d, detail + '    •    Catch count   ' + m.catches, 320, 213, MINT, 1.5, 'center')
  for (const [i, n] of medals.entries()) {
    const x = 132 + i * 188
    ticket(d, x - 84, 243, 168, 32, i < q, tones[i + 1])
    fit(
      d,
      tiers[i + 1] + (m.practice && i ? '   Timed only' : '   ' + n + ' bells' + (i < q ? ' ✓' : '')),
      x,
      253,
      155,
      i < q ? tones[i + 1] : PALE,
      1.5,
      'center',
    )
  }
  fit(
    d,
    'Best   ' +
      (record?.points || 0) +
      ' points     •     ' +
      (record?.rings || 0) +
      ' bells     •     ' +
      (record?.best || 0) +
      ' catches in a row',
    320,
    295,
    529,
    PALE,
    1.5,
    'center',
  )
  footer(d, a.key('{a} Rematch    {hit} Next court    {b} Choose court'))
}
export function drawLake(d: Ink, a: App) {
  const h = a.lake,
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
  rally(d, a, m)
  hud(d, a, m)
  if (h.mode === 'pause') {
    d.r(0, 0, 640, 360, '#080c22cb')
    ticket(d, 145, 23, 350, 314, true, SURF)
    text(d, 'MOONBALL PAUSED', 320, 49, SURF, 2, 'center')
    h.choices.forEach((s, i) => button(d, 182, 79 + i * 31, 276, 26, s, i === h.row))
    fit(d, a.key('{a} Confirm    {hit} Guide    {b} Resume'), 320, 307, 324, PALE, 1.5, 'center')
  }
}
