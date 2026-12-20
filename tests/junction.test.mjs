import test from 'node:test'
import assert from 'node:assert/strict'
import { K, start } from './pilot.mjs'
import { selector, stationRise, imageDot } from '../src/play/junction.ts'
for (const seats of [[0], [1, 3], [0, 2, 3], [0, 1, 2, 3]]) {
  test('Four occupied selectors and a late fifth note • ' + seats, () => {
    const { g, r, select, go, press, tick, until } = start('carbon.midnight', seats)
    assert.deepEqual(g.w.target, [1, 2, 0, 0])
    select(0)
    press(K.ping)
    assert.ok(g.w.pin.includes('D in  /  LOW'))
    for (let i = 0; i < 4; i++) {
      select(i)
      go(selector(g.w, i))
      press(K.b)
      assert.ok(r().job)
    }
    press(K.a)
    until(() => g.w.track.time < 0)
    assert.equal(g.w.track.fault, 1)
    until(() => !g.w.track.time)
    for (let i = 1; i < 4; i++) {
      select(i)
      press(g.w.target[i] === 2 ? K.up : K.down)
    }
    assert.deepEqual(g.w.slots, g.w.target)
    select(0)
    press(K.b)
    select(2)
    press(K.a)
    until(() => g.w.track.time < 0)
    assert.equal(g.w.track.fault, 0)
    until(() => !g.w.track.time)
    select(0)
    press(K.b)
    press(K.a)
    until(() => g.w.solved)
    assert.ok(g.w.track.locked)
    assert.ok(g.w.rocks.every((q) => !q.job))
  })
  test('Stamp one image and rotate the other • ' + seats, () => {
    const { g, select, go, press, tick, talk } = start('invoice.double', seats)
    select(0)
    go(206)
    press(K.b)
    press(K.roll)
    assert.ok(g.w.glass.away)
    press(K.roll)
    select(1)
    go(206)
    press(K.b)
    press(K.a)
    assert.ok(g.w.glass.bad)
    tick(0, 105)
    press(K.left)
    press(K.a)
    assert.equal(g.w.step, 1)
    talk()
    select(0)
    press(K.left)
    assert.equal(imageDot(g.w), g.w.glass.star)
    press(K.a)
    assert.ok(g.w.solved)
  })
}
test('Controller loss never releases a selector', () => {
  const { g, go, press, r } = start('carbon.midnight', [0, 2])
  go(202)
  press(K.b)
  assert.equal(r().job, 'Selector')
  g.crew.leave(0)
  assert.equal(g.w.rocks[0].job, 'Selector')
  assert.ok(g.crew.claim(2, 0))
  assert.equal(g.crew.seats[2], 0)
})

test('All raised approaches line up with their levers and keep their settings on a fault', () => {
  for (const variant of [1, 2, 3, 4]) {
    const { g, r, tick, go, select, press, until } = start(
      'carbon.midnight',
      [0, 1, 2, 3],
      undefined,
      variant,
    )
    for (let i = 0; i < 4; i++) {
      select(i)
      go(selector(g.w, i))
      press(K.b)
      assert.equal(r().job, 'Selector')
      assert.equal(r().y, 136 + stationRise(g.w, i))
      if (i && g.w.target[i] !== 1) press(g.w.target[i] === 2 ? K.up : K.down)
    }
    select(0)
    if (g.w.target[0] === 1) press(K.up)
    const slots = [...g.w.slots]
    press(K.a)
    until(() => g.w.track.time < 0)
    assert.equal(g.w.track.fault, 0)
    tick(K.b | K.up, 5)
    until(() => g.w.track.time === 0)
    assert.deepEqual(g.w.slots, slots)
    assert.ok(g.w.rocks.every((q) => q.job === 'Selector'))
    press(g.w.target[0] === 2 ? K.up : K.down)
    press(K.a)
    until(() => g.w.solved)
  }
})
