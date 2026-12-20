import assert from 'node:assert/strict'
import test from 'node:test'
import { K, streams } from '../src/input.ts'
import { initialOptions } from '../src/settings.ts'
import { Crew } from '../src/play/crew.ts'
import {
  chart,
  counts,
  lines,
  Roof,
  arrival,
  signX,
  seatX,
  roundTicks,
  routes,
  ledger,
  early,
  late,
} from '../src/arcade/dash.ts'
import { arcadeKey, readBook } from '../src/arcade/hub.ts'
import { dashInput, trainsTour, gestures } from './dash-pilot.mjs'
import { session, fillLibrary } from './session.mjs'
import { beat, loop } from '../src/sound/score.ts'
import { four } from '../src/util.ts'

test('Traveling signals use a fixed number of scoring windows and clear the last player before reversing', () => {
  assert.equal(loop('dash') * beat('dash') * 60, roundTicks)
  assert.equal(beat('dash') * 60, 15)
  for (const id of lines.keys()) {
    const combos = new Set()
    for (let seed = 0; seed < 251; seed++) {
      const signs = chart(id, seed)
      combos.add(signs.map((s) => s.kind + '/' + s.time).join(','))
      assert.equal(signs.length, counts[id])
      for (const [n, s] of signs.entries()) {
        assert.ok(routes[id].includes(s.kind))
        for (let i = 0; i < 4; i++) {
          assert.equal(signX(id, s, arrival(s, i)), seatX(id, i))
          const t = arrival(s, i)
          if (n) assert.ok(t - arrival(signs[n - 1], i) > early(2) + late(2))
          assert.ok(t >= 90 && t + late(2) + 1 < roundTicks)
        }
        if (n && s.direction !== signs[n - 1].direction) assert.ok(s.time - signs[n - 1].time >= 150)
      }
    }
    assert.ok(combos.size > 20)
  }
})
function ride(seats, id, play, assist = 0) {
  const crew = new Crew(),
    opt = initialOptions()
  for (const seat of seats) crew.join(seat)
  opt.assist = assist
  const m = new Roof(id, 239, false, crew, opt)
  let last = []
  while (!m.finish && m.clock < 5000) {
    const held = play(m, crew)
    m.tick(streams(held, last), crew, opt)
    m.fx.length = 0
    last = held
  }
  assert.equal(m.ticks, roundTicks)
  return m
}
for (const seats of [[3], [0, 2], [0, 1, 3], [0, 1, 2, 3]])
  for (const [id, name] of lines.entries()) {
    test('Dash • ' + name + ' ' + seats.length + 'P', () => {
      const m = ride(seats, id, dashInput)
      assert.equal(m.lit, m.total)
      assert.equal(m.perfect, m.total * m.players)
      assert.equal(m.longest, m.total)
      assert.equal(m.clean, m.total)
      assert.equal(m.medal, 3)
      assert.equal(m.key, id + '/standard/' + seats.length + 'p')
    })
  }
test('Use the whole window on sight, miss a few signals and still play through to gold', () => {
  for (const id of lines.keys()) {
    const m = ride([0, 3], id, (run, crew) =>
      four((seat) => {
        const i = crew.seats[seat]
        if (i === -1) return 0
        const s = run.upcoming(i)
        if (!s || s.serial % 17 === 0 || s.queued[i]) return 0
        const delay = ((s.serial * 7 + i * 19) % 32) - 7
        return arrival(s, i) - run.ticks === delay ? gestures[s.kind] : 0
      }),
    )
    assert.equal(m.lit, m.total - Math.ceil(m.total / 17))
    assert.equal(m.medal, 3)
    assert.ok(m.perfect > 0 && m.perfect < m.lit * 2)
  }
})
test('Idle pads, all buttons together and one held input cannot play the train', () => {
  for (const input of [0, K.roll, K.a | K.hit | K.roll]) {
    const m = ride([0, 1, 2, 3], 4, () => four(() => input))
    assert.equal(m.score, 0)
    assert.equal(m.medal, 0)
  }
})
test('Assist widens both sides of the window and uses its own record', () => {
  for (const lead of [29, -12]) {
    const play = (m, crew) => dashInput(m, crew, lead)
    const base = ride([0, 1], 5, play),
      assisted = ride([0, 1], 5, play, 2)
    assert.equal(base.score, 0)
    assert.equal(assisted.lit, assisted.total)
    assert.equal(assisted.key, '5/assist/2p')
  }
})
test('Practice waits for each player and a late join keeps a mixed record', () => {
  const { app: a, press, tick, arcadeLobby } = session([0])
  arcadeLobby()
  for (const k of [K.up, K.up, K.up, K.a, K.hit, K.a]) press(k)
  const m = a.dash.court
  tick(0, 480)
  const stop = m.ticks
  assert.equal(m.held, 0)
  tick(0, 1300)
  assert.equal(m.ticks, stop)
  press(K.a, 3)
  press(K.a)
  assert.equal(m.changed, true)
  tick(0, 150)
  assert.equal(m.lit, 1)
  press(K.menu)
  press(K.hit)
  assert.equal(a.guide.page, 9)
  press(K.b)
  press(K.down)
  press(K.a)
  assert.equal(a.dash.mode, 'results')
  assert.ok(a.hub.book.dash['0/practice/mixed'])
  tick(0, 21)
  press(K.a)
  assert.equal(a.dash.court.seed, m.seed)
  assert.equal(a.dash.court.key, '0/practice/2p')
})
test('Six trains leave all six campaigns and backups alone', () => {
  const s = session([0, 1, 2, 3])
  fillLibrary(s)
  const before = new Map(s.data)
  s.arcadeLobby()
  trainsTour(s)
  const b = readBook(s.data.get(arcadeKey))
  assert.deepEqual(b, s.app.hub.book)
  assert.equal(Object.keys(b.dash).length, 6)
  assert.deepEqual(
    ledger({ ...b.dash, '7/standard/1p': b.dash['0/standard/4p'], '0/standard/mixed': { points: -1 } }),
    b.dash,
  )
  for (const [k, v] of before) assert.equal(s.data.get(k), v)
})

test('Resuming at a signal gives everyone a count-in without moving the goalposts', () => {
  const { app: a, press, tick, arcadeLobby } = session([0, 1])
  arcadeLobby()
  for (const k of [K.up, K.up, K.up, K.a, K.a]) press(k)
  tick(0, 96)
  const m = a.dash.court,
    before = m.ticks
  assert.equal(a.musicFrame, before)
  press(K.menu)
  assert.equal(a.musicFrame, null)
  tick(0, 510)
  press(K.a)
  tick(0, 70)
  assert.equal(m.ticks, before)
  tick(0, 1)
  assert.equal(a.musicFrame, before)
  tick(dashInput(m, a.crew, arrival(m.next, 0) - before))
  tick(0, 80)
  assert.equal(m.lit, 1)
})
