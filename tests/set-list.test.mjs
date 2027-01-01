import assert from 'node:assert/strict'
import test from 'node:test'
import { K } from '../src/input.ts'
import { session } from './session.mjs'
import { playNight } from './night-pilot.mjs'
import { dashInput } from './dash-pilot.mjs'
import { Night } from '../src/arcade/night.ts'

function start(seats) {
  const s = session(seats)
  s.arcadeLobby()
  for (const key of [K.down, K.down, K.a, K.a]) s.press(key)
  return s
}
function finish(s) {
  s.press(K.menu)
  s.press(K.down)
  s.press(K.a)
  s.tick(0, 23)
  assert.equal(s.app.hub.mode, 'results')
}
test('Party Night switches between boards, train and lake without losing votes or campaign data', () => {
  const report = playNight(session([1, 3]), 10, false)
  assert.ok(report.guests >= 3)
  assert.equal(report.main, report.gold)
  assert.ok(report.sum > 10000)
})
test('Party Night gives each changed vote one sound and separates voting from starting', (t) => {
  const s = start([0, 1, 2, 3]),
    { app, press } = s
  const play = t.mock.method(app, 'ui')
  finish(s)
  const sounds = (name) => play.mock.calls.filter(({ arguments: [sound] }) => sound === name)
  assert.equal(sounds('medal').length, 1)
  press([K.up | K.a, K.up, K.up, K.up])
  assert.deepEqual(
    sounds('vote').map((call) => call.arguments[1]),
    app.crew.seats,
  )
  assert.equal(app.hub.mode, 'results')
  assert.deepEqual(app.hub.ballot(app), { count: 4, tied: false, winner: 2 })
  press(K.up | K.hit)
  assert.equal(sounds('vote').length, 4)
  assert.equal(app.hub.mode, 'results')
  press(K.a)
  assert.equal(app.hub.mode, 'demo')
  assert.ok(app.hub.night.guest)
})
test('Three-way voting is by occupied seats. Someone joining gets a fresh vote.', () => {
  const s = start([0, 1, 3]),
    { press, app } = s,
    h = app.hub
  finish(s)
  press([K.left, K.up, K.right, K.up])
  assert.equal(h.winner(app), 2)
  press(K.menu, 3)
  assert.equal(h.votes[3], -1)
  press(K.a, 3)
  assert.equal(h.mode, 'results')
  assert.equal(h.votes[3], -1)
  press([K.down, K.up, 0, K.right])
  assert.equal(h.votes[0], -1)
  press(K.right)
  assert.equal(h.winner(app), 1)
  const votes = [...h.votes]
  press(K.view)
  assert.equal(h.mode, 'recap')
  press(K.a)
  assert.deepEqual(h.votes, votes)
})
test('The ballot keeps in-place reconnects but clears a departed seat before it is reused', () => {
  const s = start([0, 2, 3]),
    { press, app } = s,
    h = app.hub
  finish(s)
  press([K.left, 0, K.up, K.right])
  assert.deepEqual(h.ballot(app), { count: 3, tied: true, winner: 1 })
  app.connected[2] = false
  app.disconnect([2])
  app.connected[2] = true
  press(K.a, 2)
  assert.equal(h.votes[2], 2)
  press(K.view)
  app.connected[2] = false
  app.disconnect([2])
  press(K.b)
  assert.equal(h.mode, 'recap')
  app.connected[2] = true
  press(K.a, 2)
  press(K.a)
  assert.deepEqual(h.votes, [0, -1, -1, 1])
  assert.deepEqual(h.ballot(app), { count: 2, tied: true, winner: 1 })
  press(K.left, 2)
  assert.deepEqual(h.ballot(app), { count: 3, tied: false, winner: 0 })
  press([K.down, 0, K.down, K.down])
  assert.deepEqual(h.ballot(app), { count: 0, tied: false, winner: 0 })
})
test('Advancing Party Night without voting alternates guest games and visits all twelve layouts', () => {
  const s = start([1]),
    guests = []
  for (let round = 2; round <= 48; round++) {
    finish(s)
    const h = s.app.hub
    const offer = h.night.offer
    s.press(K.a)
    if (round % 4 === 0) {
      assert.equal(h.night.guest, offer)
      assert.notEqual(guests.at(-1)?.game, offer.game)
      guests.push(offer)
    } else assert.equal(h.night.guest, undefined)
    s.press(K.a)
  }
  assert.equal(new Set(guests.map((g) => g.game + g.index)).size, 12)
})
test('Guest retries and restarts use the same train and replace just this round in the recap', () => {
  const s = start([0]),
    { press, tick, app } = s,
    h = app.hub
  finish(s)
  const queue = [...h.queue]
  press(K.up)
  press(K.a)
  press(K.a)
  assert.equal(app.mode, 'dash')
  const m = app.dash.court
  for (let i = 0; i < 850; i++) tick(dashInput(m, app.crew))
  assert.ok(m.score > 0)
  finish(s)
  assert.equal(h.total, m.score)
  assert.equal(h.night.history.length, 2)
  assert.deepEqual(h.queue, queue)
  press(K.hit)
  assert.equal(app.dash.court.seed, m.seed)
  assert.equal(h.turn, 2)
  press(K.menu)
  press(K.down)
  press(K.down)
  press(K.a)
  assert.equal(app.dash.court.seed, m.seed)
  finish(s)
  assert.equal(h.total, 0)
  assert.equal(h.night.history.length, 2)
  assert.equal(app.hub.book.dash[m.key].points, m.score)
  press(K.b)
  assert.equal(h.mode, 'recap')
  press(K.b)
  assert.equal(h.mode, 'lobby')
  assert.equal(h.night.guest, undefined)
})
test('The center card offers every guest before repeating and the summary pages do not wrap after 99', () => {
  const night = new Night(),
    seen = new Set()
  night.next(true, false)
  for (let i = 0; i < 12; i++) {
    const next = night.offer
    seen.add(next.game + next.index)
    night.next(false, true)
    assert.ok(night.guest === next)
  }
  assert.equal(seen.size, 12)
  for (let j = 1; j <= 139; j++) night.record(j, { score: 100 })
  assert.equal(night.pages, 24)
  assert.equal(night.page, 23)
  assert.equal(night.total, 13900)
})
test('Letting a vote go by default includes a guest, even with all boards still locked', () => {
  const s = start([2])
  for (let j = 1; j <= 3; j++) {
    finish(s)
    s.press(K.a)
    s.press(K.a)
  }
  assert.ok(s.app.series())
  assert.ok(s.app.hub.night.guest)
})
