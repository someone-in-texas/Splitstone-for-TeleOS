import test from 'node:test'
import assert from 'node:assert/strict'
import { start, drive, roster, K } from './pilot.mjs'
import { inspect, connect, rescue, encore, homeward, tuneRing } from './chapter-pilot.mjs'
import { Run } from '../src/play/run.ts'
import { Crew } from '../src/play/crew.ts'
import { rooms, findRoom } from '../src/play/levels.ts'
import { initialOptions } from '../src/settings.ts'
import { pathHome, wired, bypass, rings, warning, tuned, panels, latched } from '../src/play/gallery.ts'
import { validMechanisms } from '../src/room-check.ts'
import { freezeRoom } from '../src/saves.ts'
const runners = { cases: inspect, shutters: connect, sorter: rescue, encore, homeward }
function routeRoom(route, players, room = 'gallery.shutters', v = 0) {
  const crew = new Crew()
  for (const i of players) crew.join(i)
  return drive(new Run(findRoom(room), crew, roster(), initialOptions(), undefined, v, undefined, route))
}
for (const room of rooms.filter((d) => d.stage === 6)) {
  for (const players of [[0], [0, 3], [0, 1, 3], [0, 1, 2, 3]]) {
    for (const route of room.kind === 'shutters' ? ['graphite', 'diamond'] : ['graphite'])
      test('The Fifth Note • ' + room.id + ' ' + players.length + 'P ' + route, () => {
        const p = routeRoom(route, players, room.id)
        runners[room.kind](p)
        assert.ok(p.g.w.solved, p.desc())
        if (room.bar) assert.ok(p.g.w.bar, p.desc())
        if (['sorter', 'encore', 'homeward'].includes(room.kind)) assert.equal(p.g.next, room.next)
        if (room.kind === 'sorter') assert.ok(p.g.w.flags.includes('found.pip'))
        if (room.kind === 'encore') assert.equal(p.g.w.river.knocks, 5)
      })
  }
}
for (const route of ['graphite', 'diamond'])
  test(route + ' bypass • every reachable contact arrangement can be solved', () => {
    for (let variant = 0; variant < 5; variant++) {
      const { g } = routeRoom(route, [0], undefined, variant)
      const w = g.w
      assert.equal(pathHome(w).length, 4)
      const seen = new Set([w.slots[0]])
      for (const lights of seen) {
        assert.equal(lights & (1 << bypass(w)), 1 << bypass(w))
        w.slots[0] = lights
        assert.equal(
          pathHome(w).reduce((n, j) => n ^ wired(w, j), lights),
          63,
        )
        for (let i = 0; i < 6; i++) seen.add(lights ^ wired(w, i))
      }
      assert.equal(seen.size, 32)
    }
  })
test('A switch cancels the claw warning. Its hatch and rock survive a reload.', () => {
  const p = start('gallery.sorter')
  p.go(rings[0])
  p.until(() => p.g.w.sorter.clock > 25)
  p.select(1)
  p.tick(0, warning(p.g) + 20)
  assert.ok(!p.g.w.on[0])
  p.select(0)
  p.until(() => p.g.w.sorter.clock > 1)
  assert.ok(p.g.w.sorter.clock < 15)
  p.until(() => p.g.w.sorter.after > 0)
  assert.equal(p.g.w.sorter.miss, false)
  p.tick(0, 49)
  tuneRing(p, 0)
  const q = start('gallery.sorter', [1, 2], freezeRoom(p.g.w))
  assert.equal(tuned(q.g.w), 1)
  q.tick(0, 400)
  assert.equal(tuned(q.g.w), 1)
  q.select(0)
  q.press(K.b)
  assert.ok(q.g.w.on[0])
})

test('A lucky knock cannot bypass the linked lens. The latch survives a save or a bad guess.', () => {
  const p = start('gallery.cases')
  const mark = p.g.w.target[0]
  p.go(panels[mark])
  p.press(K.hit)
  assert.ok(latched(p.g.w, 0))
  assert.ok(!p.g.w.on[0])
  assert.match(p.g.notice, /lens in case D/)
  p.select(3)
  p.press(K.b)
  const q = start('gallery.cases', [0, 1, 3], freezeRoom(p.g.w))
  assert.ok(!latched(q.g.w, 0))
  q.go(panels[(mark + 1) % panels.length])
  q.press(K.hit)
  assert.ok(!latched(q.g.w, 0) && !q.g.w.on[0])
  q.go(panels[mark])
  q.press(K.hit)
  assert.ok(q.g.w.on[0])
})

test('The claw learns after each miss but assists retain the full warning', () => {
  for (const assist of [0, 1, 2]) {
    const p = start('gallery.sorter')
    p.g.opt.assist = assist
    for (let i = 0; i < 4; i++) {
      assert.equal(warning(p.g), assist ? 126 : 83 - i * 10)
      p.select(i)
      p.go(rings[i])
      const q = p.g.w.sorter
      p.until(() => q.slot === i && q.clock >= 30 && !q.after)
      p.go(rings[i] + (i === 3 ? -48 : 48))
      p.until(() => q.after > 0)
      assert.ok(q.miss, p.desc())
      p.go(rings[i])
      p.press(K.b)
      assert.equal(tuned(p.g.w), i + 1)
    }
  }
})

test('Every seating of the four resonators can play the call, including across reloads', () => {
  const first = start('gallery.sorter')
  for (let i = 0; i < 4; i++) tuneRing(first, i)
  for (let i = 0; i < 4; i++) {
    first.select(i)
    first.press(K.b)
  }
  const arrange = (xs) =>
    xs.length ? xs.flatMap((x) => arrange(xs.filter((v) => v !== x)).map((ys) => [x, ...ys])) : [[]]
  const pads = [K.left, K.up, K.down, K.right]
  for (const order of arrange([0, 1, 2, 3])) {
    const p = start('gallery.sorter', [0], freezeRoom(first.g.w))
    for (const [i, id] of order.entries()) {
      p.select(id)
      p.go(rings[i])
      p.press(K.b)
    }
    assert.equal(tuned(p.g.w), 4)
    p.press(pads[order.indexOf(0)])
    p.tick(0, 10)
    p.press(pads[order.indexOf(0)])
    assert.equal(p.g.w.step, 1)
    assert.match(p.g.notice, /for A/)
    p.press(pads[order.indexOf(1)])
    const saved = freezeRoom(p.g.w)
    assert.ok(validMechanisms(p.g.def, saved))
    const q = start('gallery.sorter', [1, 3], saved)
    q.tick(0, 10)
    q.press(pads[order.indexOf(2)])
    q.tick(0, 10)
    q.press(pads[order.indexOf(3)])
    q.until(() => q.g.w.solved)
    assert.ok(q.g.w.flags.includes('found.pip'))
  }
})

test('Repeated confirm plays one voice. A co-op crew can tap its own notes in order.', () => {
  const p = start('gallery.sorter', [0, 1, 2, 3])
  for (let i = 0; i < 4; i++) tuneRing(p, i)
  p.select(0)
  for (let i = 0; i < 4; i++) {
    p.press(K.a)
    p.tick(0, 10)
  }
  assert.equal(p.g.w.step, 1)
  for (const i of [1, 2, 3]) {
    p.select(i)
    p.press(K.a)
    p.tick(0, 10)
  }
  p.until(() => p.g.w.solved)
  assert.ok(p.g.w.flags.includes('found.pip'))
})
