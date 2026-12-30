import test from 'node:test'
import assert from 'node:assert/strict'
import { K, start } from './pilot.mjs'
import { leap, stomp, chapterRoom } from './chapter-pilot.mjs'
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
test('Idle companions leave both players visible when the party stops near the start', () => {
  const p = start('river.catch', [0, 1])
  p.tick(K.right, 66)
  p.tick(0, 80)
  const xs = p.g.w.rocks.map((r) => r.x).sort((a, b) => a - b)
  assert.equal(p.g.w.rocks[1].x, 88)
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] >= 34, xs.join(', '))
  p.tick(0, 120)
  assert.deepEqual(
    p.g.w.rocks.map((r) => r.x).sort((a, b) => a - b),
    xs,
  )
})
test('Companions settle between two players without pacing back and forth across their midpoint', () => {
  for (const [x, distance] of [
    [77, 89],
    [125, 48],
    [175, 35],
    [240, 72],
  ]) {
    for (const first of [-1, 1])
      for (const second of [-1, 1]) {
        const p = start('river.catch', [0, 1])
        const { rocks } = p.g.w
        Object.assign(rocks[0], { x, lastX: x, face: first })
        Object.assign(rocks[1], { x: x + distance, lastX: x + distance, face: second })
        p.tick(0, 120)
        const row = rocks.map((r) => r.x)
        for (const r of rocks.slice(2))
          assert.ok(
            rocks.every((q) => q === r || Math.abs(r.x - q.x) >= 34),
            row.join(', '),
          )
        p.tick(0, 31)
        assert.deepEqual(
          rocks.map((r) => r.x),
          row,
        )
      }
  }
})
test('Four rocks share a short shelf without stacking or leaving its safe footing', () => {
  const p = start('pipes.quarry')
  const { rocks } = p.g.w
  for (const r of rocks) Object.assign(r, { x: 266, y: 117, lastX: 266, lastY: 117 })
  p.tick(0, 55)
  assert.equal(rocks[0].x, 266)
  for (const r of rocks) {
    assert.ok(r.ground && r.x >= 241 && r.x <= 316 && r.y === 117)
    assert.ok(rocks.every((q) => r === q || Math.abs(r.x - q.x) >= 24))
  }
  p.tick(K.a | K.right, 18)
  assert.ok(rocks.slice(1).every((r) => r.x <= 316 && r.y === 117))
})
test('A full shelf keeps the spare rocks one jump back until the trail opens up', () => {
  const p = start('spring.crown')
  const { rocks } = p.g.w
  leap(p, 240, 164)
  p.go(282)
  leap(p, 354)
  p.go(359)
  p.tick(0, 140)
  const row = rocks.map((r) => r.x)
  assert.equal(rocks.filter((r) => r.y === 44).length, 2)
  assert.equal(rocks.filter((r) => r.y === 122).length, 2)
  assert.equal(p.g.split, false)
  for (const r of rocks) {
    assert.ok(r.ground)
    assert.ok(rocks.every((q) => q === r || q.y !== r.y || Math.abs(q.x - r.x) >= 23))
  }
  p.tick(0, 45)
  assert.deepEqual(
    rocks.map((r) => r.x),
    row,
  )
  stomp(p)
  leap(p, 489, 395)
  leap(p, 643, 537)
  p.tick(0, 160)
  assert.ok(rocks.every((r) => r.ground && r.y === 146 && r.x >= 617 && r.x <= 892))
  assert.equal(p.g.split, false)
  assert.equal(p.g.w.deaths, 0)
})
test('The crew makes a shorter step to clear an overlap near a wall', () => {
  const p = start('karst.glass')
  const { rocks } = p.g.w
  for (const [id, x] of [114, 46, 124, 158].entries()) Object.assign(rocks[id], { x, lastX: x })
  p.tick(0, 90)
  assert.equal(rocks[0].x, 114)
  const row = rocks.map((r) => r.x).sort((a, b) => a - b)
  for (let i = 1; i < row.length; i++) assert.ok(row[i] - row[i - 1] >= 29, row.join(', '))
})
test('Two companions waiting below the post office shelf use the space at its edge', () => {
  const p = start('post.shelves')
  const { rocks } = p.g.w
  for (const [id, [x, y]] of [
    [361, 59],
    [276, 103],
    [292, 103],
    [393, 59],
  ].entries())
    Object.assign(rocks[id], { x, y, lastX: x, lastY: y })
  p.tick(0, 80)
  const waiting = rocks.slice(1, 3)
  assert.ok(waiting.every((r) => r.ground && r.y === 103 && r.x >= 247 && r.x <= 302))
  assert.ok(Math.abs(rocks[1].x - rocks[2].x) >= 23)
  const row = rocks.map((r) => r.x)
  p.tick(0, 45)
  assert.deepEqual(
    rocks.map((r) => r.x),
    row,
  )
})
test('Companions use the full chute shelf once the jumper is clear', () => {
  const p = start('carbon.offcut')
  const { rocks } = p.g.w
  for (const [id, x] of [466, 443, 429, 458].entries())
    Object.assign(rocks[id], { x, y: 60, lastX: x, lastY: 60 })
  p.tick(K.a | K.right, 24)
  assert.ok(!p.r().ground)
  const row = rocks.slice(1).sort((a, b) => a.x - b.x)
  for (const [i, r] of row.entries()) {
    assert.ok(r.ground && r.x >= 422 && r.x <= 479 && r.y === 60)
    if (i) assert.ok(r.x - row[i - 1].x >= 25)
  }
  assert.equal(p.g.w.crossings.length, 0)
})
test('A parked rock keeps its place when the rest of the party stops a step or two ahead', () => {
  for (const [from, to] of [
    [185, 221],
    [165, 237],
    [265, 229],
    [221, 149],
  ]) {
    const p = start('river.catch')
    p.go(from)
    p.press(K.down | K.b)
    const parked = p.r(),
      x = parked.x
    p.press(K.next)
    p.go(to)
    p.tick(0, 100)
    const row = p.g.w.rocks.map((r) => r.x).sort((a, b) => a - b)
    assert.ok(parked.park)
    assert.equal(parked.x, x)
    for (let i = 1; i < row.length; i++) assert.ok(row[i] - row[i - 1] >= 34, row.join(', '))
  }
})
test('Making space on a split deck leaves parked rocks and parcel carriers in place', () => {
  for (const duty of ['free', 'park', 'parcel']) {
    const p = start('river.sluice')
    const spare = p.g.w.rocks[3]
    const x = spare.x
    assert.ok(Math.abs(x - 92) > 32)
    spare.park = duty === 'park'
    if (duty === 'parcel') Object.assign(p.g.w.parcel, { holder: 3, t: 90, lane: 1 })
    p.select(1)
    p.go(x)
    p.tick(0, 60)
    if (duty === 'free') assert.ok(Math.abs(spare.x - p.r().x) >= 34)
    else assert.equal(spare.x, x, duty)
  }
})
test('The ride to the exit lifts the front wheels before raised steps and ferries', () => {
  for (const id of ['pipes.lift', 'karst.rafts', 'post.rafts']) {
    const p = start(id)
    const { g } = p
    g.w.on.fill(true)
    g.w.step = id === 'pipes.lift' ? 3 : id === 'karst.rafts' ? 4 : 6
    g.solve()
    p.talk()
    const r = g.w.rocks[3],
      floor = g.ground(r.lane)
    for (let i = 0; i < 300; i++) {
      p.tick()
      for (const q of floor)
        if (r.x + 14 >= q.x && r.x - 14 <= q.end)
          assert.ok(r.y <= q.y + 0.01, id + ' cart at ' + r.x + ', ' + r.y)
    }
    assert.equal(r.x, g.def.length - 89)
    assert.equal(r.y, floor.find((q) => q.end === g.def.length).y)
    assert.equal(r.lastY, r.y)
  }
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
