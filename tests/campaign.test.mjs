import test from 'node:test'
import assert from 'node:assert/strict'
import { session, fillLibrary } from './session.mjs'
import { K } from '../src/input.ts'
import { seeded } from '../src/util.ts'
import { level } from '../src/saves.ts'
import { arcadeKey } from '../src/arcade/hub.ts'
for (const [crew, route] of [
  [[0], 'graphite'],
  [[3], 'diamond'],
  [[1, 3], 'graphite'],
  [[0, 1, 3], 'diamond'],
  [[0, 1, 2, 3], 'diamond'],
]) {
  test('From title through credits • ' + route + ' • seats ' + crew, () => {
    const s = session(crew)
    s.campaign(route)
    const f = s.app.journey.f
    assert.equal(level(f.xp), 8)
    assert.equal(f.flags.includes(route === 'graphite' ? 'found.bypass' : 'found.return-chute'), true)
    assert.ok(f.party.every((r) => !r.perks.length))
    assert.deepEqual(s.app.files.load(0).data, f)
    s.press(K.a)
    assert.equal(s.app.mode, 'camp')
    s.press(K.a)
    assert.equal(s.app.run.def.id, 'karst.steps')
  })
}
test('Solo • all nine standard boards and six untouched campaign files', () => {
  const prev = Math.random
  try {
    Math.random = seeded(491559)
    const s = session([0])
    fillLibrary(s)
    const original = new Map(s.data)
    assert.equal(original.size, 12)
    s.arcadeLobby()
    for (let i = 0; i < 9; i++) s.arcadeRound(i)
    for (const [k, v] of original) assert.equal(s.data.get(k), v)
    const b = JSON.parse(s.data.get(arcadeKey))
    assert.ok(b.medals.every((n) => n > 0))
    assert.equal(b.played, 9)
    assert.equal(s.app.hub.setsOpen, 10)
  } finally {
    Math.random = prev
  }
})
