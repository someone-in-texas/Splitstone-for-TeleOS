import test from 'node:test'
import assert from 'node:assert/strict'
import { session } from './session.mjs'
import { K, start } from './pilot.mjs'
import { lines } from '../src/art/type.ts'
import { guideRows, pages } from '../src/ui/guide.ts'

test('Each lesson fits the sitting-room layout with both hold settings', () => {
  for (const toggle of [false, true])
    for (const i of pages.keys()) {
      const lessons = guideRows(i, toggle)
      assert.equal(lessons.length, 3)
      for (const [, explanation] of lessons) assert.ok(lines(explanation, 294, 1.5).length <= 2, explanation)
    }
})
test('The guide never advances a campaign room or changes a save', () => {
  const s = session([1, 3]),
    { press, tick, app } = s
  s.newParty()
  press(K.menu)
  const world = structuredClone(app.run.w),
    save = new Map(s.data)
  press(K.down)
  press(K.hit, 3)
  assert.equal(app.guide.active, false)
  press(K.hit)
  assert.equal(app.guide.active, true)
  assert.equal(app.guide.seat, 1)
  press(K.roll)
  const t = app.guide.clock
  tick(0, 540)
  assert.equal(app.guide.clock, t)
  press(K.next)
  assert.equal(app.guide.clock, t + 15)
  press(K.prev)
  for (let i = 0; i < pages.length; i++) {
    assert.equal(app.guide.page, i)
    press(K.down)
  }
  press(K.b)
  assert.equal(app.mode, 'pause')
  assert.equal(app.index, 1)
  assert.equal(app.guide.active, false)
  assert.deepEqual(app.run.w, world)
  assert.deepEqual(s.data, save)
})
test('Open the right guide at the demo, during a round and at the lake', () => {
  const s = session([0, 2]),
    { press, tick, app } = s
  s.arcadeLobby()
  press(K.down)
  press(K.a)
  press(K.right)
  press(K.a)
  assert.equal(app.hub.mode, 'demo')
  press(K.hit)
  tick(0, 750)
  assert.equal(app.guide.page, 6)
  assert.ok(!app.run)
  press(K.hit)
  press(K.a)
  press(K.menu)
  press(K.hit)
  const before = app.run.arc.remaining
  tick(0, 661)
  assert.equal(app.guide.page, 6)
  assert.equal(app.run.arc.remaining, before)
  press(K.b)
  press(K.up)
  press(K.a)
  assert.equal(app.hub.mode, 'lobby')
  for (let n = 0; n < 4; n++) press(K.down)
  press(K.a)
  press(K.a)
  press(K.menu)
  press(K.hit)
  assert.equal(app.guide.page, 8)
  assert.equal(app.mode, 'moon')
  const snapshot = structuredClone(app.lake.court)
  tick(0, 411)
  assert.deepEqual(structuredClone(app.lake.court), snapshot)
  press(K.b)
  assert.equal(app.lake.mode, 'pause')
})
test('Reduced motion starts with a still frame and allows manual stepping', () => {
  const { app, press, tick } = session()
  app.opt.reduceMotion = true
  for (const k of [K.a, K.left, K.a, K.hit]) press(k)
  assert.equal(app.guide.frozen, true)
  tick(0, 210)
  assert.equal(app.guide.clock, 70)
  press(K.up)
  press(K.prev)
  assert.equal(app.guide.clock, 55)
  press(K.b)
  assert.equal(app.mode, 'options')
})
test('Signal selection with toggle holds never releases an operator', () => {
  const { g, r, go, press, tick } = start('carbon.midnight')
  g.opt.toggle = true
  go(202)
  press(K.b)
  for (const [i, key] of [K.down, K.left, K.up, K.right].entries()) {
    press(K.down | K.ping)
    press(key)
    tick(0, 111)
    assert.equal(g.crew.signaling[0], true)
    tick(K.ping, i === 2 ? 28 : 1)
    tick()
    assert.equal(g.w.ping.symbol, i)
    assert.equal(g.crew.signaling[0], false)
  }
  press(K.down | K.ping)
  press(K.left)
  press(K.b)
  assert.equal(g.w.ping.symbol, 3)
  assert.equal(g.w.slots[0], 1)
  assert.equal(r().job, 'Selector')
  press(K.ping)
  assert.equal(g.w.ping.symbol, 0)
})
