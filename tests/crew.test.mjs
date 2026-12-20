import test from 'node:test'
import assert from 'node:assert/strict'
import { K, start } from './pilot.mjs'
import { leap, chapterRoom } from './chapter-pilot.mjs'
import { freezeRoom, decode, journey } from '../src/saves.ts'
import { layout } from '../src/ui/camera.ts'
import { rooms } from '../src/play/levels.ts'
import { session } from './session.mjs'
test('Two claims for one free rock leave the runner-up on their own rock', () => {
  const p = start('gallery.cases', [0, 2])
  p.press([K.next, 0, K.prev, 0])
  assert.deepEqual(p.g.crew.seats, [1, -1, 2, -1])
  assert.equal(layout(p.g)[1].id, 2)
})
test('A held shoulder is a picker and never cycles first', () => {
  const p = start('carbon.midnight')
  p.tick(K.next, 21)
  assert.equal(p.g.crew.picker[0], 0)
  assert.equal(p.r().id, 0)
  p.tick(K.next | K.right)
  p.tick(K.next)
  p.tick(K.next | K.right)
  p.tick()
  assert.equal(p.r().id, 2)
  p.tick(K.prev, 23)
  p.tick(K.prev | K.b)
  p.tick()
  assert.equal(p.r().id, 2)
})
test('Four players trade places by consent. Stale offers expire.', () => {
  const p = start('night.first', [0, 1, 2, 3])
  p.press([K.next, 0, 0, 0])
  assert.deepEqual(p.g.crew.seats, [0, 1, 2, 3])
  assert.equal(p.g.crew.want[0], 1)
  p.tick(0, 361)
  assert.equal(p.g.crew.want[0], -1)
  p.press([0, K.prev, 0, 0])
  p.press([K.next, 0, 0, 0])
  assert.deepEqual(p.g.crew.seats, [1, 0, 2, 3])
  assert.deepEqual(
    layout(p.g).map((p) => p.seat),
    [0, 1, 2, 3],
  )
})
for (const seats of [
  [0, 1],
  [0, 2, 3],
])
  test('Picking each other trades braced rocks with spare seats • ' + seats, () => {
    const p = start('carbon.midnight', seats)
    const { crew } = p.g
    const offer = (seat, target) => {
      p.setSeat(seat)
      if (p.g.opt.toggle) p.press(K.up | K.next)
      else p.tick(K.next, 20)
      const hold = p.g.opt.toggle ? 0 : K.next
      for (let i = 0; i < 4 && crew.picker[seat] !== target; i++) {
        p.tick(hold | K.right)
        p.tick(hold)
      }
      assert.equal(crew.picker[seat], target)
      if (p.g.opt.toggle) p.press(K.a)
      else p.tick()
    }
    const other = seats[1]
    p.go(202)
    p.press(K.b)
    assert.equal(p.r().job, 'Selector')
    offer(0, other)
    assert.equal(crew.want[0], other)
    assert.equal(crew.seats[0], 0)
    p.setSeat(other)
    p.press(K.next)
    assert.equal(crew.want[0], -1, 'Switching to a spare must cancel a pending trade')
    assert.notEqual(crew.seats[other], 0)
    p.press(K.prev)
    assert.equal(crew.seats[other], other)
    p.g.opt.toggle = seats.length === 3
    offer(0, other)
    offer(other, 0)
    assert.equal(crew.seats[0], other)
    assert.equal(crew.seats[other], 0)
    assert.equal(p.r().job, 'Selector')
    assert.ok(crew.want.every((id) => id === -1))
    assert.deepEqual(
      layout(p.g)
        .slice(0, seats.length)
        .map((pane) => pane.seat),
      seats,
    )
  })
test('Two independent pairs can both accept offers on the same tick', () => {
  const p = start('night.first', [0, 1, 2, 3])
  p.press([K.next, 0, K.next, 0])
  assert.deepEqual(p.g.crew.want, [1, -1, 3, -1])
  p.press([0, K.prev, 0, K.prev])
  assert.deepEqual(p.g.crew.seats, [1, 0, 3, 2])
  assert.deepEqual(p.g.crew.want, [-1, -1, -1, -1])
})
test('Two portraits aimed at the same spare never create an accidental swap request', () => {
  const p = start('night.first', [0, 1])
  p.tick([K.next, K.next], 20)
  p.tick([K.next | K.right, K.next | K.right])
  p.tick([K.next, K.next])
  p.tick([K.next | K.right, K.next])
  p.tick()
  assert.deepEqual(p.g.crew.seats, [2, 1, -1, -1])
  assert.deepEqual(p.g.crew.want, [-1, -1, -1, -1])
})
test('No companion can cross a gap before a successful landing, or collect the reward alone', () => {
  const p = start('pipes.quarry')
  p.go(169)
  p.tick(K.right | K.a, 22)
  assert.ok(!p.r().ground)
  assert.equal(p.g.w.crossings.length, 0)
  assert.ok(p.g.w.rocks.slice(1).every((r) => r.x < 190))
  p.until(() => p.r().ground, K.a | K.right)
  const pockets = p.g.w.coins.slice()
  assert.equal(p.g.w.crossings.length, 1)
  const f = journey('Quarry')
  f.node = 'pipes.quarry'
  f.reached.push(f.node)
  f.world = freezeRoom(p.g.w)
  const restored = decode(JSON.stringify(f))
  const q = start('pipes.quarry', [0], restored.world)
  q.tick(0, 137)
  assert.ok(q.g.w.rocks.every((r) => r.x >= 234))
  assert.deepEqual(q.g.w.coins, pockets)
})
test('Switching midair never strands or injures the previous rock', () => {
  const p = start('pipes.quarry')
  p.go(166)
  p.tick(K.right | K.a, 13)
  p.press(K.next)
  assert.equal(p.r().id, 1)
  p.tick(0, 170)
  const old = p.g.w.rocks[0]
  assert.ok(old.ground && !old.hurt)
  assert.ok(old.x < 190 || old.x >= 234)
})
test('A missed jump returns the rock to the nearest safe ledge and can be retried', () => {
  const p = start('pipes.quarry')
  p.until(() => p.r().hurt, K.right)
  p.until(() => !p.r().hurt)
  assert.equal(p.g.w.deaths, 1)
  assert.ok(p.r().ground && p.r().x <= 190)
  leap(p, 270, 174)
  assert.ok(p.r().x > 234)
})
test('A manually parked companion waits, causing the shared camera to split and merge with hysteresis', () => {
  const p = start('river.catch')
  p.press(K.down | K.b)
  p.press(K.next)
  assert.ok(p.g.w.rocks[0].park)
  p.go(344)
  assert.equal(p.g.w.rocks[0].x, 54)
  // The flat test course is long enough to push both camera thresholds.
  const q = start('night.platform', [0, 1])
  q.go(201)
  leap(q, 275)
  q.go(384)
  leap(q, 479)
  assert.equal(q.g.split, true)
  q.select(1)
  q.go(193)
  leap(q, 281)
  q.tick(0, 65)
  assert.equal(q.g.split, false)
})
for (const def of rooms.filter((r) => ['ride', 'trail'].includes(r.kind)))
  test('Solo companions stay together • ' + def.id, () => {
    const p = start(def.id)
    chapterRoom(p)
    assert.ok(p.g.w.solved)
    assert.equal(p.g.split, false)
    assert.ok(p.g.w.rocks.every((r) => Math.abs(r.x - p.r().x) < 220))
  })
test('A crew can reset, take the earlier room and return to an intact checkpoint', () => {
  const s = session([0])
  s.campaign('diamond', 'river.mill')
  const p = s.pilot()
  p.go(218)
  p.jump()
  p.press(K.b)
  assert.equal(p.r().job, 'Ratchet')
  s.press(K.menu)
  const choose = (name) => {
    const menu = s.app.pauseMenu()
    const i = menu.indexOf(name)
    assert.ok(i >= 0)
    for (let j = 0; j < i; j++) s.press(K.down)
    s.press(K.a)
  }
  choose('Reset room')
  assert.equal(s.app.run.w.rocks[0].job, '')
  s.press(K.menu)
  choose('Earlier checkpoint')
  assert.equal(s.app.run.def.id, 'river.skips')
  assert.equal(s.app.journey.f.node, 'river.mill')
  s.press(K.menu)
  choose('Back to camp')
  s.press(K.a)
  assert.equal(s.app.run.def.id, 'river.mill')
})
