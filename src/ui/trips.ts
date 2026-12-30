import { Ink, PALE, NIGHT, MINT, GOLD, IVORY, colors, gem, emblem } from '../art/ink.ts'
import { text, block, plate } from '../art/type.ts'
import { rock } from '../art/rock.ts'
import { millWheel, cart, rail } from '../art/river.ts'
import { background } from '../art/backdrop.ts'
import { lamp } from '../art/scenery.ts'
import { crate } from '../art/junction.ts'
import { tripRoom, trips, lapTime, tripInfo, outingKey } from '../arcade/trips.ts'
import { heading, button, ticket, footer } from './panels.ts'
import type { App } from '../app.ts'
export function tripStamp(d: Ink, app: App, t: number) {
  const id = app.hub.trip
  d.save(310, 79)
  d.clip(0, 0, 287, 104)
  background(d, tripRoom(id).scene, 0, 0, 288, 109, t, 0)
  d.r(0, 0, 288, 104, '#10102755')
  if (id === 1) millWheel(d, 92, 62, t * 0.004)
  if ([0, 5, 6].includes(id)) {
    const x = 82 + Math.sin(t * 0.018) * 22
    d.r(0, 84, 290, 20, NIGHT)
    rail(d, 0, 84, 287)
    cart(d, x, 84, t, '#ce544f', 80)
    lamp(d, x, 49)
    for (let j = 0; j < 3; j++) {
      d.line(143, 78, 293, 79 - j * 24, NIGHT, 6)
      d.line(144, 79, 294, 80 - j * 24, colors[j], 2)
    }
  }
  if (id === 2) {
    plate(d, 42, 10, 99, 81, '#e1aa6a', GOLD)
    for (let i = 0; i < 5; i++) {
      d.r(50 + i * 21, 15, 1, 69, IVORY)
      d.r(50, 15 + i * 17, 84, 1, IVORY)
    }
    d.oval(92, 49, 4, 4, NIGHT)
    d.oval(92 + Math.cos(t * 0.03) * 21, 49 + Math.sin(t * 0.03) * 17, 4, 4, NIGHT)
  }
  if (id === 3)
    for (let i = 0; i < 4; i++) gem(d, 32 + i * 34, 104, 15, 48 + Math.sin(t * 0.1 + i) * 20, colors[i])
  if (id === 4) for (let i = 0; i < 3; i++) crate(d, 54 + i * 32, 91 - (i % 2) * 27)
  d.end()
  d.save(501, 171)
  for (let i = 3; i >= 0; i--) {
    const x = 43 * (i % 2),
      y = i > 1 ? -45 : 0
    d.oval(x, y, 18, 3, NIGHT)
    rock(d, app.party[i].look, x, y, t + i * 13, 'wave', -1, 0.78, true)
  }
  d.end()
  for (let i = 0; i < 30; i++) {
    d.r(310 + i * 10, 78, 4, 2, IVORY)
    d.r(310 + i * 10, 181, 4, 2, IVORY)
  }
}
export function drawTrips(d: Ink, a: App, t: number) {
  const h = a.hub,
    trip = h.trip,
    def = tripRoom(trip),
    key = (s: string) => a.key(s)
  if (h.mode === 'postcard') {
    const q = h.postcard!
    heading(
      d,
      'Day Trips   /   ' +
        (q.changed ? 'Mixed crew' : q.players + 'P') +
        '    •    ' +
        (q.seed ? 'Remix' : 'Classic'),
      def.name,
    )
    for (let i = 0; i < 4; i++) {
      const x = 161 + i * 106
      rock(d, a.party[i].look, x, 146 - 4 * Math.sin(t * 0.12 + i), t + i * 12, 'cheer', 1, 1.74, true)
      emblem(d, i, x, 160, 5, colors[i])
    }
    text(d, lapTime(q.time), 320, 182, GOLD, 3, 'center')
    text(
      d,
      q.practice
        ? 'Practice complete'
        : q.record
          ? 'New local best!'
          : 'Best    ' + lapTime(h.book.times[outingKey(q)]),
      320,
      221,
      MINT,
      1.5,
      'center',
    )
    text(
      d,
      def.kind === 'cart'
        ? q.lamps + ' lamps    •    ' + q.bumps + ' bumps'
        : q.assisted
          ? 'Assisted run'
          : 'All four made it through!',
      320,
      249,
      IVORY,
      1.5,
      'center',
    )
    button(d, 224, 278, 192, 32, key('{a} Try again'), true)
    footer(d, key('{hit} New remix     {b} Day Trips'))
    return
  }
  heading(d, 'Arcade   /   A single room with the whole crew', 'Day Trips')
  for (const [i] of trips.entries()) button(d, 38, 73 + i * 33, 234, 28, tripRoom(i).name, i === trip, 1.5)
  ticket(d, 302, 71, 303, 227)
  tripStamp(d, a, t)
  block(d, trips[trip][1], 453, 192, 277, IVORY, 1.5, 'center')
  block(d, trips[trip][2], 453, 235, 268, PALE, 1, 'center')
  const selected = tripInfo(trip, a.crew.count, +h.remix, h.practice, a.opt.assist)
  const time = h.book.times[outingKey(selected)]
  text(d, '←  ' + (h.remix ? 'Remix' : 'Classic') + '  →', 453, 269, GOLD, 1.5, 'center')
  text(
    d,
    (h.practice ? 'Practice' : a.opt.assist ? 'Assisted' : 'Standard') +
      '   •   ' +
      a.crew.count +
      'P   •   ' +
      (time ? 'Best   ' + lapTime(time) : 'No time yet'),
    320,
    310,
    MINT,
    1,
    'center',
  )
  footer(d, key('{a} Go / join    {hit} ' + (h.practice ? 'Time trial' : 'Practice') + '    {b} Back'))
}
