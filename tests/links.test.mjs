import test from 'node:test'
import assert from 'node:assert/strict'
import { start, K } from './pilot.mjs'
import { tuneRing } from './chapter-pilot.mjs'
import { rings } from '../src/play/gallery.ts'
import { arcade } from './arc-pilot.mjs'
import { rooms } from '../src/play/levels.ts'
import { Signal } from '../src/art/signals.ts'
import { layout } from '../src/ui/camera.ts'
import { Rule } from '../src/arcade/rules.ts'
function check(p) {
  const { g } = p
  for (const id of [0, 1, 2, 3]) {
    p.select(id)
    p.press(K.ping)
    assert.ok(g.w.ping.time > 0)
    assert.doesNotMatch(g.w.pin, /NaN|undefined/)
    const trace = new Signal()
    for (const overview of [false, true]) {
      g.crew.overview = overview
      trace.prepare(g)
      for (const panel of layout(g)) trace.project(panel, g.w.rocks[panel.id].lane, 0, 0)
      assert.ok(trace.anchors.length)
      for (const [lane, x, y] of trace.anchors) {
        assert.ok(lane >= 0 && lane < g.def.lanes && Number.isFinite(x + y), g.def.id + ' ' + trace.anchors)
      }
      for (const point of trace.points)
        if (point) assert.ok(point.x >= 0 && point.y >= 0 && point.x <= 640 && point.y <= 360)
    }
    g.crew.overview = false
  }
}
test('Every tabletop clue resolves to visible world coordinates after a switch', () => {
  for (const room of rooms) if (!['homeward', 'cart'].includes(room.kind)) check(start(room.id))
  for (let i = 0; i < 9; i++)
    for (const variant of [0, Rule.shuffle, Rule.duo]) check(arcade(i, [0], 14, true, variant))
})
test('The rail clue stays pinned through a switch and follows the world, even after a swap', () => {
  const p = start('carbon.midnight', [0, 1, 2, 3])
  p.press(K.ping)
  p.press([K.next, K.prev])
  assert.deepEqual(p.g.crew.seats, [1, 0, 2, 3])
  assert.match(p.g.w.pin, /D in.*LOW/)
  const trace = new Signal()
  trace.prepare(p.g)
  for (const pane of layout(p.g)) trace.project(pane, p.g.w.rocks[pane.id].lane, 0, 0)
  assert.deepEqual(
    trace.points.map((q) => [q.x, q.y]),
    [
      [403, 113],
      [623, 272],
    ],
  )
})
test('Ping wheel captures a single direction and does not activate a mechanism', () => {
  const p = start('invoice.double')
  p.go(206)
  p.press(K.b)
  p.tick(K.ping, 21)
  p.tick(K.ping | K.right)
  p.tick(0)
  assert.match(p.g.w.pin, /Go!/)
  assert.equal(p.g.w.glass.angle, 0)
  assert.equal(p.g.w.rocks[0].job, 'Calcite')
})
test('The solo finale points at the next note, even when another rock is selected', () => {
  const p = start('gallery.sorter')
  for (let i = 0; i < 4; i++) tuneRing(p, i)
  const trace = new Signal()
  for (const [i, pad] of [K.left, K.up, K.down, K.right].entries()) {
    p.press(K.ping)
    trace.prepare(p.g)
    assert.deepEqual(trace.anchors, [[0, rings[i], 129]])
    assert.equal(p.g.prompt(p.r()), ['← Play D', '↑ Play A', '↓ Play F', '{a} Play E'][i])
    p.press(pad)
    assert.equal(p.g.w.pin, '')
    assert.equal(p.g.w.ping.time, 0)
    p.tick(0, 10)
  }
  assert.equal(p.g.prompt(p.r()), '')
})
