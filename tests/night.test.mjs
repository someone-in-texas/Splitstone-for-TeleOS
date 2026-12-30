import test from 'node:test'
import assert from 'node:assert/strict'
import { start, K } from './pilot.mjs'
import { departures, downTrack, platform, echo } from './chapter-pilot.mjs'
import { rooms } from '../src/play/levels.ts'
import { leverX, obstacles, token } from '../src/play/night.ts'
const runners = { signals: departures, cart: downTrack, trail: platform, echo }
for (const room of rooms.filter((d) => d.stage === 5 || d.kind === 'cart')) {
  for (const players of room.kind === 'signals' ? [[0], [2, 3], [0, 2, 3], [0, 1, 2, 3]] : [[0]]) {
    for (const v of [0, 1])
      test('All aboard • ' + room.id + ' ' + players.length + 'P v' + v, () => {
        const p = start(room.id, players, undefined, v)
        runners[room.kind](p)
        assert.ok(p.g.w.solved, p.desc())
        if (room.bar) assert.ok(p.g.w.bar, p.desc())
        assert.equal(p.g.w.cart.bumps, 0)
        assert.equal(p.g.w.deaths, 0, p.desc())
        if (room.kind === 'cart') assert.equal(p.g.next, room.next)
      })
  }
}
test('A wrong signal backs up to the last success, leaving the first switch intact', () => {
  const p = start('night.first')
  for (const i of [0, 1]) {
    p.select(i)
    p.go(leverX)
    p.press(K.b)
  }
  const q = p.g.w.trains[0]
  p.select(0)
  p.press(K.up)
  assert.equal(q.point, token(p.g, 0))
  p.select(1)
  p.press(K.a)
  p.until(() => q.index === 1)
  assert.ok(q.brake)
  p.press(K.a)
  p.until(() => q.fault)
  p.until(() => !q.fault)
  assert.equal(q.index, 1)
  assert.equal(q.point, 2)
  p.select(0)
  p.press(K.up)
  p.select(1)
  p.press(K.a)
  p.until(() => q.index === 2)
})
test('Missing every gate only loses time and rotates the instructions for each obstacle', () => {
  const p = start('night.rooftops')
  const cart = p.g.w.cart,
    gates = obstacles(p.g),
    notices = [[], []]
  p.until(
    () => {
      if (cart.bumps > notices[0].length + notices[1].length)
        notices[Number(gates[cart.cleared].over)].push(p.g.notice)
      return p.g.next !== null
    },
    0,
    3000,
  )
  assert.equal(cart.bumps, 13)
  for (const [i, messages] of notices.entries()) {
    assert.equal(new Set(messages).size, 3)
    assert.ok(messages[1].includes(i ? '{roll}' : '{a}'))
    assert.equal(messages[0], messages[3])
  }
})
