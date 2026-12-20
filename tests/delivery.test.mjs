import test from 'node:test'
import assert from 'node:assert/strict'
import { arcade, sortLoads } from './arc-pilot.mjs'
import { award } from '../src/arcade/rules.ts'
import { K } from '../src/input.ts'
import { held } from '../src/arcade/delivery.ts'
for (let board = 0; board < 3; board++)
  for (const seats of [[0], [0, 1], [0, 1, 3], [0, 1, 2, 3]])
    test('Delivery ' + board + ' • ' + seats, () => {
      const p = arcade(board, seats)
      sortLoads(p)
      const a = p.g.arc
      assert.ok(a.finish)
      assert.ok(a.passes)
      assert.ok(award(a) >= 1, a.progress + ' delivered')
    })
test('A missed load keeps the geode in hand and an early tap reaches the cart', () => {
  const { g, r, until, press, tick } = arcade(0, [0], 3)
  until(() => held(g, r()))
  press(K.b)
  assert.equal(held(g, r()).color, 0)
  assert.equal(g.arc.passes, 0)
  until(() => r().x <= 80, K.left)
  tick(K.left | K.b)
  assert.ok(held(g, r()))
  tick(K.left, 8)
  assert.equal(g.arc.progress, 1)
  assert.equal(held(g, r()), undefined)
})
test('Pass always wins over a pending load and remains explicit under Chain Reaction', () => {
  for (const twist of [0, 5]) {
    const { g, r, until, press, tick } = arcade(0, [0], 3, false, twist)
    until(() => held(g, r()))
    until(() => r().x <= 80, K.left)
    tick(K.left | K.b)
    if (twist) {
      tick(K.left, 8)
      press(K.b)
      assert.match(g.prompt(r()), /Pass once first/)
    }
    press(K.hit)
    assert.equal(g.arc.progress, 0)
    assert.equal(g.arc.passes, 1)
    assert.equal(g.arc.loads[0].loadUntil, 0)
    assert.ok(g.arc.loads[0].pipe > 0)
  }
})
