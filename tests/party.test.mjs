import test from 'node:test'
import assert from 'node:assert/strict'
import { session } from './session.mjs'
import { K } from '../src/input.ts'
import { arcade, sortLoads, climbSteps, tune } from './arc-pilot.mjs'
import { award, twists, recordId, bankResult, defaultBook, boardNames } from '../src/arcade/rules.ts'
import { readBook } from '../src/arcade/hub.ts'
import { seeded } from '../src/util.ts'
const runners = [sortLoads, climbSteps, tune]
for (const [rule, name] of twists.entries())
  for (const crew of [[0], [0, 1, 2, 3]])
    test(name + ' • all nine boards • ' + crew.length + 'P', () => {
      const b = defaultBook()
      for (let i = 0; i < boardNames.length; i++) {
        const p = arcade(i, crew, 225 + rule, false, rule)
        const a = p.g.arc
        runners[a.family](p)
        assert.equal(a.finish, true, boardNames[i])
        assert.ok(p.g.w.t <= 9000)
        assert.equal(award(a), 3, boardNames[i] + ' • ' + a.progress + ' moves, ' + a.longest + ' chain')
        bankResult(a, b)
        assert.ok(b.marks[i + '/' + rule] > 0)
        assert.equal(b.bests[recordId(a)], a.score)
      }
      assert.deepEqual(readBook(JSON.stringify(b)), b)
    })
test('Vote on the deck, replay it and finish three bags without board repeats in each bag', () => {
  const random = Math.random
  try {
    Math.random = seeded(759)
    const s = session([0, 2, 3]),
      { press, app, tick } = s
    s.arcadeLobby()
    press(K.down)
    press(K.down)
    press(K.a)
    const history = []
    for (let i = 0; i < 9; i++) {
      assert.equal(app.hub.mode, 'demo')
      history.push(app.hub.board)
      press(K.a)
      assert.equal(app.mode, 'play')
      const finish = () => {
        press(K.menu)
        press(K.down)
        press(K.a)
        tick(0, 23)
      }
      const seed = app.run.arc.variant
      finish()
      assert.equal(app.hub.offers.length, 2)
      if (i === 0) {
        press(K.hit)
        assert.equal(app.run.arc.variant, seed)
        finish()
      }
      press([K.left, 0, K.right, K.right])
      assert.equal(app.hub.winner(app), 1)
      const offer = app.hub.offers[1]
      press(K.a)
      assert.equal(app.hub.board, offer.board)
      assert.equal(app.hub.twist, offer.twist)
    }
    for (let i = 0; i < 9; i += 3) assert.equal(new Set(history.slice(i, i + 3)).size, 3)
  } finally {
    Math.random = random
  }
})
test('Quick Mix gives one of each family, then a trip back to the lobby', () => {
  const s = session(),
    { app, press } = s
  s.arcadeLobby()
  press(K.a)
  const games = []
  for (let i = 0; i < 3; i++) {
    press(K.a)
    const a = app.run.arc
    assert.equal(a.twist, 0)
    games.push(a.family)
    runners[a.family](s.pilot())
    s.tick(0, 24)
    press(K.a)
  }
  assert.deepEqual(games.sort(), [0, 1, 2])
  assert.equal(app.hub.mode, 'lobby')
})
test('Quick Mix can deal all six family orders on a new console', () => {
  const random = Math.random
  try {
    Math.random = seeded(71849)
    const s = session(),
      { app, press } = s,
      orders = new Set()
    s.arcadeLobby()
    for (let i = 0; i < 72; i++) {
      press(K.a)
      const order = [app.hub.board, ...app.hub.queue]
      orders.add(order.join(''))
      assert.deepEqual(order.sort(), [0, 3, 6])
      press(K.b)
    }
    assert.equal(orders.size, 6)
  } finally {
    Math.random = random
  }
})
