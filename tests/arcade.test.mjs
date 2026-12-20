import test from 'node:test'
import assert from 'node:assert/strict'
import { arcade, climbSteps, sortLoads, tune } from './arc-pilot.mjs'
import { K } from './pilot.mjs'
import {
  arcState,
  award,
  recordId,
  bankResult,
  defaultBook,
  nextMedal,
  medalHint,
  highlights,
  thresholds,
  targetChain,
} from '../src/arcade/rules.ts'
import { boardResult } from '../src/arcade/night.ts'
import { session } from './session.mjs'
for (let id = 3; id < 9; id++)
  for (const seats of [[0], [0, 1], [0, 1, 3], [0, 1, 2, 3]])
    test('Arcade ' + id + ' • ' + seats, () => {
      const p = arcade(id, seats)
      if (id < 6) climbSteps(p)
      else tune(p)
      const a = p.g.arc
      assert.ok(a.finish)
      assert.ok(award(a) >= 2, a.progress + ' steps')
    })
test('Changing the number of players cannot overwrite a solo score', () => {
  const p = arcade(5),
    a = p.g.arc,
    b = defaultBook()
  climbSteps(p, 3)
  p.g.crew.join(3)
  p.tick(0, 180)
  assert.equal(recordId(a), '5/standard/0/mixed')
  bankResult(a, b)
  assert.equal(b.bests['5/standard/0/1p'], undefined)
})
test('The pulse waits safely for the next player', () => {
  const { g, tick, press } = arcade(7, [0], 2, true)
  press(K.b)
  press(K.a)
  tick(0, 9600)
  assert.equal(g.arc.current, 0)
  assert.equal(g.arc.finish, false)
  assert.equal(g.arc.misses, 1)
})
test('Crystal Radio directs solo handoffs and identifies an unattended tower after an early launch', () => {
  const { g, r, press, tick } = arcade(6, [2], 29)
  const tuneTower = () => {
    press(K.b)
    const q = g.arc.relays[r().lane]
    for (let i = 0; i < q.target.length; i++) {
      if (q.angles[i] !== q.target[i]) press(K.up)
      press(K.right)
    }
  }
  // The only controller starts on C. Select A and start a transmission.
  press(K.next)
  press(K.next)
  assert.match(g.prompt(r()), /Arm tower A/)
  tuneTower()
  assert.match(g.prompt(r()), /Switch .*Arm B/)
  press(K.a)
  tick(0, 80)
  assert.equal(g.arc.current, 1)
  assert.match(g.prompt(r()), /Switch .*Arm B/)
  for (let i = 1; i <= 3; i++) {
    press(K.next)
    tuneTower()
  }
  tick(0, 145)
  assert.equal(g.arc.progress, 1)
})
test('Either player can pass to an empty ridge without stealing a teammate’s rock', () => {
  for (const buttons of [
    [0, 0, K.b, 0],
    [K.b, 0, K.b, 0],
  ]) {
    const p = arcade(3, [0, 2])
    climbSteps(p, 1)
    p.tick(0, 40)
    assert.equal(p.g.prompt(p.g.w.rocks[2]), '{b} Pass to B')
    p.press(buttons)
    assert.deepEqual(p.g.crew.seats, buttons[0] ? [1, -1, 2, -1] : [0, -1, 1, -1])
    p.press([K.b, 0, K.b, 0])
    assert.deepEqual(p.g.crew.seats, buttons[0] ? [1, -1, 2, -1] : [0, -1, 1, -1])
  }
})
test('The next medal remembers a completed chain and respects the practice ceiling on all nine boards', () => {
  for (let id = 0; id < 9; id++) {
    for (const players of [1, 2, 3, 4]) {
      const a = arcState(id, players)
      const [bronze, silver, gold] = thresholds(a)
      const [short, long] = targetChain(a)
      assert.deepEqual(nextMedal(a), { medal: 'Bronze', goal: bronze, chain: 0 })
      a.progress = bronze
      assert.deepEqual(nextMedal(a), { medal: 'Silver', goal: silver, chain: short })
      a.progress = gold
      assert.equal(medalHint(a), 'Silver needs a ' + short + 'x chain')
      a.longest = short
      assert.deepEqual(nextMedal(a), { medal: 'Gold', goal: gold, chain: long })
      a.progress = silver
      a.longest = long
      a.streak = 0
      assert.ok(!medalHint(a).includes('chain'))
      a.progress = gold
      assert.equal(award(a), 3)
      assert.equal(nextMedal(a), undefined)
      a.practice = true
      const book = defaultBook()
      bankResult(a, book)
      assert.equal(award(a), 1)
      assert.equal(nextMedal(a), undefined)
      assert.equal(boardResult(a).medal, 1)
      assert.equal(book.medals[id], 1)
      assert.equal(book.marks[id + '/0'], 1)
    }
  }
})
test('Rock contributions credit passes, catches, climbs and signals without listing zeros', () => {
  const a = arcState(0, 4)
  a.shine[0].loads = 1
  a.shine[1].passes = 3
  a.shine[2].air = 1
  assert.deepEqual(highlights(a), ['1 load', '3 passes', '1 air catch', ''])
  const climb = arcade(3, [0, 1, 2, 3])
  climbSteps(climb, 3)
  assert.deepEqual(highlights(climb.g.arc), ['2 steps', '1 step', '', ''])
  const radio = arcade(6, [0, 1, 2, 3])
  tune(radio, 1)
  assert.deepEqual(boardResult(radio.g.arc).cheers, Array(4).fill('1 tower lit'))
})
test('A new board is ready in the picker after a win, while a rematch repeats the original seed', () => {
  const s = session([0, 1]),
    { app, press, tick } = s
  const finish = () => {
    for (const key of [K.menu, K.down, K.a]) press(key)
    tick(0, 23)
  }
  s.arcadeLobby()
  for (const key of [K.down, K.a, K.next, K.a, K.a]) press(key)
  sortLoads(s.pilot(), 3)
  finish()
  press(K.hit)
  assert.equal(app.hub.mode, 'picker')
  assert.equal(app.hub.board, 1)
  assert.equal(app.hub.twist, 1)
  press(K.up)
  press(K.a)
  press(K.a)
  const seed = app.run.arc.variant
  finish()
  press(K.a)
  assert.equal(app.run.arc.variant, seed)
  assert.equal(app.run.arc.id, 0)
  assert.equal(app.run.arc.twist, 1)
  finish()
  press(K.hit)
  assert.equal(app.hub.board, 0)
})
test('A locked specimen allows practice while keeping the timed board locked', () => {
  const s = session(),
    { app, press } = s
  s.arcadeLobby()
  for (const k of [K.down, K.down, K.down, K.a, K.right, K.a]) press(k)
  assert.equal(app.hub.mode, 'shelf')
  assert.equal(app.hub.board, 1)
  for (const k of [K.b, K.hit, K.a, K.a, K.a]) press(k)
  assert.equal(app.mode, 'play')
  assert.equal(app.run.arc.id, 1)
  assert.ok(app.run.arc.practice)
  assert.deepEqual(app.hub.book, defaultBook())
})
