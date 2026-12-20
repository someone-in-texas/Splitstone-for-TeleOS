import test from 'node:test'
import assert from 'node:assert/strict'
import { start } from './pilot.mjs'
import { playTrail, playPipes, feed, combat } from './chapter-pilot.mjs'
import { rooms } from '../src/play/levels.ts'
const routines = { trail: playTrail, ride: playTrail, pipes: playPipes, send: feed, fight: combat }
for (const room of rooms.filter((d) => d.stage <= 2 && routines[d.kind]))
  test('No perks • ' + room.id, () => {
    const p = start(room.id)
    routines[room.kind](p)
    assert.ok(p.g.w.solved, p.desc())
    if (room.bar) assert.ok(p.g.w.bar, p.desc())
    assert.equal(p.g.w.deaths, 0, p.desc())
  })

import { playLedger, playLens, playCircuit, archive, weigh, split } from './chapter-pilot.mjs'
import { Expedition } from '../src/journey.ts'
import { journey, Files } from '../src/saves.ts'
const office = {
  fight: combat,
  trail: archive,
  lens: playLens,
  ledger: playLedger,
  send: feed,
  balance: weigh,
  fork: split,
  circuit: playCircuit,
}
for (const room of rooms.filter((d) => [3, 4].includes(d.stage) && office[d.kind]))
  for (const v of [0, 1])
    test('Workshop • ' + room.id + ' v' + v, () => {
      const p = start(room.id, [0], undefined, v)
      office[room.kind](p)
      assert.ok(p.g.w.solved, p.desc())
      if (room.bar) assert.ok(p.g.w.bar, p.desc())
      assert.equal(p.g.w.deaths, 0, p.desc())
    })
test('Return to the fork without rewriting the original choice', () => {
  const mem = new Map()
  const storage = new Files({ getItem: (k) => mem.get(k), setItem: (k, v) => mem.set(k, v) })
  const f = journey('Echoes')
  f.node = 'carbon.fork'
  f.reached.push(f.node)
  const j = new Expedition(3, f, storage)
  const p = start('carbon.fork')
  split(p, 1)
  j.complete(p.g)
  assert.equal(j.f.route, 'diamond')
  assert.equal(j.f.node, 'carbon.prism')
  j.beginReplay()
  const q = start('carbon.fork')
  split(q, 0)
  assert.equal(j.complete(q.g), 'carbon.soot')
  assert.equal(j.route, 'graphite')
  assert.equal(storage.load(3).data.route, 'diamond')
  assert.equal(storage.load(3).data.node, 'carbon.prism')
})
