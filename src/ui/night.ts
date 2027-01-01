import type { App } from '../app.ts'
import { Ink, IVORY, GOLD, MINT, NIGHT, PALE, colors, emblem, gleam, mix } from '../art/ink.ts'
import { fit, text, block, plate } from '../art/type.ts'
import { portraitScale, rock } from '../art/rock.ts'
import { dashCard } from '../art/dash.ts'
import { moonCard } from './lake.ts'
import { signs } from './dash.ts'
import { heading, ticket, footer } from './panels.ts'
import { guestName, guestTitle } from '../arcade/night.ts'
import { boardNames, twists, medals } from '../arcade/rules.ts'
import { counts, goals, instructions } from '../arcade/dash.ts'
import { directions, medals as moonGoals } from '../arcade/moon.ts'
import { pad } from '../util.ts'

export const medalColors = [PALE, '#e69464', '#b2deef', GOLD]
export function recap(d: Ink, a: App) {
  const h = a.hub,
    night = h.night
  heading(d, 'Party Night    /    ' + night.history.length + ' rounds', 'The set list')
  const best = night.history.reduce((n, r) => n + Number(r.best), 0)
  const cards = night.history.filter((r) => r.medal > 0)
  const kinds = new Set(night.history.map((r) => r.title + ' / ' + r.rule))
  const labels = ['Team points', 'Medals', 'Different games', 'New bests']
  const values = [night.total, cards.length, kinds.size, best]
  for (let i = 0; i < 4; i++) {
    const x = 38 + i * 142
    ticket(d, x, 58, 134, 47)
    text(d, labels[i], x + 67, 67, PALE, 1, 'center')
    fit(d, String(values[i]), x + 67, 81, 117, colors[i], 2, 'center')
  }
  const start = night.page * 6
  night.history.slice(start, start + 6).forEach((r, i) => {
    const y = 115 + i * 28,
      c = medalColors[r.medal]
    plate(d, 38, y, 560, 25, i % 2 ? '#181832' : '#222245', i % 2 ? '#363355' : '#453958')
    fit(d, pad(start + i + 1), 57, y + 9, 30, PALE, 1, 'center')
    fit(d, r.title, 79, y + 7, 145, IVORY, 1.5)
    fit(d, r.rule, 237, y + 9, 112, MINT, 1)
    text(d, r.players, 361, y + 9, PALE)
    fit(d, r.medal ? medals[r.medal] : '•', 411, y + 9, 60, c)
    fit(d, r.score + ' pts', 579, y + 7, 109, r.best ? GOLD : IVORY, 1.5, 'right')
  })
  const pages = night.pages > 1 ? '←  ' + (night.page + 1) + ' / ' + night.pages + '  →     •     ' : ''
  fit(
    d,
    pages + 'This recap lasts until you leave. Local bests stay on the console.',
    320,
    301,
    576,
    MINT,
    1,
    'center',
  )
  footer(d, a.key((night.pages > 1 ? '← → Browse    ' : '') + '{a} Back to vote     {b} End party'))
}
export function ballot(d: Ink, a: App) {
  const h = a.hub,
    offer = h.night.offer,
    { count, tied, winner } = h.ballot(a)
  const status = !count
    ? 'Vote or play the gold card'
    : count + ' / ' + a.crew.count + ' voted' + (tied ? '  •  Gold breaks the tie' : '')
  const top = 'Round ' + h.turn + '   •   Team ' + h.total + '   •   ' + status
  fit(d, top, 320, 233, 572, GOLD, 1.5, 'center')
  const regular = h.offers.map((o, i) => ({
    heading: boardNames[o.board],
    sub: twists[o.twist],
    arrow: i ? '→' : '←',
    id: i,
  }))
  const guest = {
    heading: guestTitle(offer),
    sub: guestName(offer),
    arrow: regular.length === 1 ? '↑ →' : '↑',
    id: 2,
  }
  const options = regular.length === 1 ? [regular[0], guest] : [regular[0], guest, regular[1]]
  const step = 592 / options.length
  for (const [i, o] of options.entries()) {
    const x = 24 + step * i,
      on = o.id === winner,
      w = step - 6
    ticket(d, x + 3, 250, w, 66, on)
    const mid = x + step / 2
    fit(d, o.arrow + '  ' + o.heading, mid, 259, w - 11, on ? GOLD : IVORY, 1.5, 'center')
    fit(d, o.sub, mid, 278, w - 12, o.id === 2 ? MINT : PALE, 1, 'center')
    const voters = a.crew.people.filter((j) => h.votes[j] === o.id)
    for (const [k, seat] of voters.entries()) {
      const id = a.crew.seats[seat]
      const X = mid + (k - (voters.length - 1) / 2) * 42
      plate(d, X - 18, 291, 36, 18, colors[id], colors[id], 3)
      emblem(d, id, X - 10, 300, 4, NIGHT)
      text(d, 'P' + (seat + 1), X - 3, 294, NIGHT, 1.5)
    }
  }
  const lead = a.crew.count > 1 ? 'P' + (a.crew.first + 1) + ' ' : ''
  const end = h.turn > 1 ? '{view} / {b} Recap' : '{view} Recap   {b} End'
  footer(d, a.key('← ↑ → Vote   ↓ Clear   ' + lead + '{a} Start   {hit} Rematch   ' + end))
}
export function guestDemo(d: Ink, a: App, t: number) {
  const h = a.hub,
    guest = h.night.guest!,
    id = guest.index,
    dash = guest.game === 'dash'
  const label = h.practice ? 'Practice' : (dash ? 80 : 75) + ' seconds'
  heading(d, 'Party Night  /  ' + guestTitle(guest) + '  /  ' + label, guestName(guest))
  plate(d, 124, 55, 392, 143, NIGHT, '#785977')
  if (dash) dashCard(d, a, id, 127, 58, 386, 137, t)
  else moonCard(d, a, id, 127, 58, 386, 137, t)
  block(d, dash ? instructions[id] : directions[id], 320, 208, 532, IVORY, 1.5, 'center')
  const line = dash ? signs(a, id) : a.key('← → Aim    {a} High catch    {roll} Dash')
  fit(d, line, 320, 252, 560, MINT, 1.5, 'center')
  const targets = dash ? goals(counts[id]) : moonGoals
  for (let i = 0; i < 3; i++) {
    const x = 125 + 195 * i
    fit(
      d,
      h.practice && i > 0
        ? i === 1
          ? 'Untimed'
          : a.key('{menu} to finish')
        : medals[i + 1] + '   ' + targets[i] + (dash ? ' lights' : ' bells'),
      x,
      289,
      173,
      h.practice && i > 0 ? PALE : medalColors[i + 1],
      1.5,
      'center',
    )
  }
  d.r(0, 323, 640 * (1 - h.clock / 300), 3, MINT)
  footer(
    d,
    a.key(
      '{a} Play now    {hit} Guide    •    Begins in ' +
        Math.max(1, Math.ceil((300 - h.clock) / 60)) +
        '    {b} Exit',
    ),
  )
}
export function celebrate(d: Ink, a: App, t: number, medal: number, cheers: string[]) {
  if (medal) {
    const c = medalColors[medal]
    d.save(320, 85 - 13 * Math.max(0, 1 - t / 21) ** 2)
    d.halo(0, 0, 35, c, 0.31)
    for (const side of [-1, 1]) {
      d.save(0, 0, side, 1)
      d.poly(NIGHT, [1, 8, 13, 6, 19, 28, 11, 25, 6, 31])
      d.poly('#c54960', [3, 9, 11, 8, 17, 25, 11, 23, 7, 27])
      d.line(9, 10, 13, 22, '#ff9575', 2)
      d.end()
    }
    d.oval(0, 0, 17, 17, NIGHT)
    d.oval(0, 0, 15, 15, mix(c, NIGHT, 0.4))
    d.oval(0, -2, 15, 14, c)
    d.ring(0, -1, 12, 11, mix(c, NIGHT, 0.32))
    text(d, '♪', 0, -8, NIGHT, 2, 'center')
    gleam(d, 10, -11, a.opt.reduceFlashes ? 2 : 3 + Math.sin(t * 0.066), IVORY)
    d.end()
  }
  for (let i = 0; i < 4; i++) {
    const x = 140 + i * 120
    d.oval(x, 115, 32, 4, NIGHT)
    rock(
      d,
      a.party[i].look,
      x,
      113 - 4 * Math.abs(Math.sin(t * 0.11 + i)),
      t + i * 7,
      'cheer',
      i < 2 ? 1 : -1,
      portraitScale(a.party[i].look, 60, 1.4),
    )
    if (medal === 3 && !a.opt.reduceFlashes) gleam(d, x + 27, 80, 2 + Math.sin(t * 0.085 + i), GOLD)
    fit(d, cheers[i] || a.party[i].name, x, 122, 107, colors[i], 1, 'center')
  }
}
export function guestFinal(d: Ink, a: App, t: number) {
  const h = a.hub,
    r = h.night.latest
  heading(
    d,
    r.rule + '  /  ' + r.title + '  /  ' + (h.practice ? 'Practice' : r.players),
    r.medal ? medals[r.medal] + ' medal' : 'Round complete',
    medalColors[r.medal],
  )
  celebrate(d, a, t, r.medal, r.cheers)
  text(d, r.score + ' pts', 320, 136, GOLD, 2.5, 'center')
  fit(d, r.best ? 'New local best!' : r.highlight, 320, 165, 588, MINT, 1.5, 'center')
  if (r.best) fit(d, r.highlight, 320, 187, 588, IVORY, 1.5, 'center')
  fit(d, r.detail, 320, r.best ? 210 : 191, 578, PALE, 1.5, 'center')
  ballot(d, a)
}
