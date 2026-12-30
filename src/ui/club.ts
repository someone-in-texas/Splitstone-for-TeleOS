import type { App } from '../app.ts'
import { accent, machine } from '../art/club.ts'
import { Ink, IVORY, GOLD, ROSE, PALE, MINT, NIGHT, colors, gleam, emblem, gem } from '../art/ink.ts'
import { text, block, plate, fit } from '../art/type.ts'
import { pip, portraitScale, rock } from '../art/rock.ts'
import { ABC, arrows } from '../club/machines.ts'
import { families, descriptions, sets, planId } from '../club/plans.ts'
import { playHistory } from '../club/album.ts'
import { describe } from '../club/table.ts'
import { heading, footer, backdrop, button, ticket } from './panels.ts'
import { pad } from '../util.ts'

function book(d: Ink, a: App, t: number) {
  const b = a.club,
    held = b.album.cards[b.stamp]
  const unfinished = !!(held && (held.history.length || held.redo.length || held.older))
  heading(d, 'The Fifth Note     /     After hours', "Pip's Puzzle Club")
  pip(d, 72, 47, t, 'wave', 1.24)
  text(d, b.done + ' / 48 solved', 580, 16, MINT, 1.5, 'right')
  text(d, '★  ' + b.stars + ' at par', 580, 34, GOLD, 1, 'right')
  for (const [i, title] of families.entries()) {
    const x = 20 + i * 100,
      on = i === b.family
    button(d, x, 58, 96, 26, title, on, 1)
    const count = sets[i].filter((p) => b.album.cards[planId(p)]?.best).length
    for (let j = 0; j < 8; j++) d.r(x + 9 + j * 10, 85, 7, 2, j < count ? accent[i] : '#4e4461')
  }
  for (const [i, p] of sets[b.family].entries()) {
    const c = b.album.cards[planId(p)],
      on = i === b.index,
      y = 98 + 28 * i
    const started = c && (c.history.length || c.redo.length || c.older)
    if (on) button(d, 25, y, 251, 24, '', true)
    else d.r(30, y + 23, 241, 1, '#514366')
    text(d, pad(i + 1), 36, y + 7, on ? NIGHT : PALE, 1.5)
    fit(d, p.name, 66, y + 6, 145, on ? NIGHT : IVORY, 1.5)
    const status = started ? '...' : c?.clean === p.par ? '★' : c?.best ? '✓' : ''
    text(d, status, 227, y + 5, on ? NIGHT : status === '★' ? GOLD : MINT, 1.5, 'center')
    text(d, String(p.par), 264, y + 7, on ? NIGHT : PALE, 1.5, 'right')
  }
  const c = accent[b.family],
    p = b.plan
  ticket(d, 295, 97, 323, 220, true, c)
  plate(d, 301, 103, 311, 101, '#17203b', '#645173')
  d.save(322, 106, 0.5)
  machine(d, a, held ? playHistory(p, held.history) : p.start)
  d.end()
  block(d, descriptions[b.family], 456, 212, 291, IVORY, 1.5, 'center', 10)
  d.r(310, 280, 293, 1, '#735775')
  const best = held?.best
  const info = unfinished
    ? 'In play    •    ' + (held.history.length + held.older) + ' moves'
    : best
      ? 'Best ' + best + '    •    ' + (held.clean ? 'No hints ' + held.clean : 'With Pip')
      : 'Par ' + p.par + '    •    ★  Match par without hints'
  fit(d, info, 456, 292, 291, held?.clean === p.par ? GOLD : c, 1.5, 'center')
  footer(
    d,
    a.key(
      '← → Bench   ↑ ↓ Plan   {a} ' + (unfinished ? 'Continue' : 'Play') + '   {menu} Players   {b} Camp',
    ),
  )
}

const goals = [
  'Match the three water marks.',
  'Make the sketch. Small on large.',
  'Slide both stamps onto stars.',
  'Match the pattern. Edges wrap.',
  'Light every rail. End at the star.',
  'Slide case A to the exit.',
]
const controls = [
  '← → Tank    ↑ ↓ Valve    {a} Fill, pour or empty',
  '← → Post    {a} Lift or place the top slab',
  'Choose a direction    {a} Slide until stopped',
  '← → Column    ↑ ↓ Row    {a} Shift one space',
  '← → Choose the next stop    {a} Ride',
  '← → Case    {a} Grab    Arrows slide    {a} Drop',
]
function command(a: App, seat: number) {
  const b = a.club,
    p = b.plan,
    u = b.cursor[seat],
    grab = b.hold[seat]
  switch (p.kind) {
    case 'organ':
      return grab < 0 ? 'Post ' + ABC[u] : 'Lift ' + ABC[grab] + ' → ' + ABC[u]
    case 'copies':
      return 'Aim   ' + arrows[u]
    case 'cases':
      return (grab >= 0 ? 'Hold ' : 'Case ') + ABC[u]
    default:
      return describe(p, b.s, u)
  }
}
function desk(d: Ink, a: App, t: number) {
  const b = a.club,
    p = b.plan,
    c = accent[b.family],
    won = b.mode === 'won'
  text(d, families[b.family].toUpperCase() + '    /    ' + pad(b.index + 1), 35, 10, c, 1, 'left', NIGHT, 2)
  fit(d, p.name, 35, 24, 192, IVORY, 2)
  fit(d, goals[b.family], 359, 20, 247, GOLD, 1.5, 'center')
  const n = won ? b.result!.moves : b.n
  text(d, 'MOVES', 534, 11, PALE, 1, 'center')
  fit(d, String(n), 534, 24, 58, IVORY, 2, 'center')
  text(d, 'PAR', 593, 11, PALE, 1, 'center')
  text(d, String(p.par), 593, 24, GOLD, 2, 'center')
  plate(d, 29, 47, 582, 200, '#5c3349', '#bd7755', 7)
  plate(d, 36, 52, 568, 189, '#1b1d3a', '#d6925c', 5)
  for (const X of [33, 606]) for (const Y of [71, 222]) emblem(d, 3, X, Y, 3, GOLD)
  d.save(50, 54)
  machine(d, a)
  d.end()
  const seat = a.crew.seats[b.captain] === -1 ? a.crew.first : b.captain
  const held = b.hold[seat] >= 0
  const note = b.message || a.key(controls[b.family], seat)
  fit(
    d,
    note,
    320,
    255,
    591,
    b.message ? (b.hint >= 0 ? MINT : ROSE) : IVORY,
    a.opt.large ? 2 : 1.5,
    'center',
  )
  for (let i = 0; i < 4; i++) {
    const id = a.crew.seats[i],
      X = 28 + i * 147
    if (id < 0) {
      d.r(X + 16, 304, 107, 1, '#594b75')
      text(d, a.key('{a} Join', i), X + 70, 289, PALE, 1, 'center')
      continue
    }
    const here = i === seat,
      body = a.party[id]
    ticket(d, X, 276, 141, 44, here, colors[id])
    rock(
      d,
      body.look,
      X + 24,
      313,
      t + i * 17,
      won ? 'cheer' : b.hold[i] >= 0 ? 'brace' : 'idle',
      1,
      portraitScale(body.look, 33, 0.83),
      a.opt.outlines,
    )
    fit(d, 'P' + (i + 1) + '  ' + body.name, X + 46, 284, 89, colors[id], 1)
    fit(d, command(a, i), X + 46, 299, 89, here ? IVORY : PALE, 1.5)
  }
  footer(
    d,
    a.key(
      '{hit} Undo    {roll} Redo    ' +
        (a.opt.hints ? '{ping} Hint    ' : '') +
        '{menu} Pause    {b} ' +
        (held ? 'Let go' : 'Book'),
      seat,
    ),
  )
}
function overlay(d: Ink, a: App, t: number) {
  const b = a.club
  d.r(0, 0, 640, 360, '#0c0b23ca')
  if (b.mode === 'pause') {
    const list = b.choices(a)
    ticket(d, 151, 31, 338, 299, true)
    text(d, 'CLUB BREAK', 320, 49, GOLD, 2, 'center')
    list.forEach((s, i) => button(d, 178, 79 + i * 30, 284, 26, s, i === Math.min(list.length - 1, b.row)))
    text(d, a.key('{a} Choose    {b} Resume'), 320, 304, PALE, 1.5, 'center')
  } else if (b.mode === 'restart') {
    ticket(d, 143, 82, 354, 198, true)
    text(d, 'Restart this plan?', 320, 108, GOLD, 2, 'center')
    text(d, 'The best score stays in the book.', 320, 139, IVORY, 1.5, 'center')
    button(d, 191, 177, 258, 29, 'Keep working', !b.row)
    button(d, 191, 214, 258, 29, 'Start over', !!b.row)
  } else {
    const result = b.result!,
      mastered = result.clean && result.moves === b.plan.par
    ticket(d, 109, 57, 422, 248, true, mastered ? GOLD : MINT)
    const finish = b.done === 48 && result.first
    const headline = finish
      ? 'ALL 48 SOLVED!'
      : mastered
        ? 'RIGHT ON PAR!'
        : result.improved && !result.first
          ? 'NEW BEST!'
          : 'PLAN SOLVED!'
    text(d, headline, 320, 82, GOLD, 2.5, 'center')
    fit(
      d,
      b.plan.name +
        '    •    ' +
        result.moves +
        (result.moves === 1 ? ' move' : ' moves') +
        '    /    Par ' +
        b.plan.par,
      320,
      116,
      389,
      IVORY,
      1.5,
      'center',
    )
    const status = !result.clean
      ? 'With a hint from Pip'
      : mastered
        ? '★   Perfect stamp   ★'
        : 'Match par for a gold star'
    text(d, status, 320, 140, MINT, 1.5, 'center')
    for (let i = 0; i < 5; i++) {
      const x = 186 + i * 67
      d.oval(x, 219, 20, 4, NIGHT)
      if (i === 2) pip(d, x, 219, t, 'cheer', 1.4)
      else {
        const look = a.party[i > 2 ? i - 1 : i].look
        rock(d, look, x, 219, t + i * 15, 'cheer', i > 2 ? -1 : 1, portraitScale(look, 62, 1.35))
      }
    }
    for (const x of [151, 489]) {
      gem(d, x, 204, 7, 23, accent[b.family])
      gleam(d, x + 6, 180, 3 + Math.sin(t * 0.08), GOLD)
    }
    text(d, b.done + ' / 48    •    ' + b.stars + ' stars', 320, 237, GOLD, 1.5, 'center')
    fit(d, a.key('{a} Next plan    {hit} Again    {b} Plan book'), 320, 274, 388, IVORY, 1.5, 'center')
  }
}
export function drawClub(d: Ink, a: App) {
  const t = a.opt.reduceMotion ? 0 : a.frames
  backdrop(d, t, accent[a.club.family])
  if (a.club.mode === 'book') {
    book(d, a, t)
    return
  }
  desk(d, a, t)
  if (a.club.mode !== 'play') overlay(d, a, t)
}
