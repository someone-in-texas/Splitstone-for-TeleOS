import assert from 'node:assert/strict'
import test from 'node:test'
import { session } from './session.mjs'
import { start, K } from './pilot.mjs'
import { amberRoom } from './amber-pilot.mjs'
import { journey, level, decode, campaignKey, perks } from '../src/saves.ts'
import { collection, souvenirs, bankAmber, flecks } from '../src/collection.ts'
import { findRoom, rooms } from '../src/play/levels.ts'
import { parts } from '../src/looks.ts'
import { chapterRoom } from './chapter-pilot.mjs'

for (const r of rooms.filter((r) => r.amber))
  test('A clean solo run can reach every amber fleck • ' + r.id, () => {
    for (const variant of [0, 1, 34, 827]) {
      const p = start(r.id, [2], undefined, variant)
      amberRoom(p)
      assert.equal(p.g.w.deaths, 0)
      assert.equal(p.g.w.coins.length, r.amber.length)
      assert.ok(!r.bar || p.g.w.bar)
      assert.equal(p.g.next, r.next)
    }
  })
for (const route of ['graphite', 'diamond'])
  test('All seven souvenirs and wearing a new hat • ' + route, () => {
    const s = session(route === 'graphite' ? [0] : [0, 1, 2, 3])
    s.campaign(route, '', true)
    const f = decode(s.data.get(campaignKey(0)))
    let found = 0
    for (let i = 1; i <= 6; i++) {
      const c = collection(f, i)
      found += c.found
      assert.ok(c.complete)
    }
    assert.equal(found, 58)
    assert.equal(souvenirs(f).length, 27)
    assert.equal(souvenirs(journey('Fresh')).length, 20)
    const press = (...keys) => keys.forEach((k) => s.press(k))
    const hero = s.app.crew.seats[s.app.crew.first]
    press(K.a, K.down, K.a, K.up, K.up, K.up)
    for (let j = 0; j <= f.party[hero].look.hat; j++) press(K.left)
    press(K.menu)
    assert.equal(s.app.mode, 'camp')
    const after = decode(s.data.get(campaignKey(0)))
    assert.equal(parts.hat[after.party[hero].look.hat], 'Maestro')
    assert.equal(after.xp, f.xp)
  })
test('Flecks accumulate over visits, and every discovery pays only once', () => {
  const f = journey('Laura'),
    def = findRoom('river.catch')
  assert.equal(bankAmber(f, def, [1, 3]), 8)
  assert.deepEqual(flecks(f, def), [1, 3])
  assert.equal(bankAmber(f, def, [0, 1, 2, 3]), 8 + 15)
  assert.deepEqual(flecks(f, def), [0, 1, 2, 3])
  assert.equal(bankAmber(f, def, [0, 1, 2, 3]), 0)
  assert.equal(f.flags.length, 1)
})
test('Visit the other workshop and replay its finale while keeping original story history', () => {
  const s = session()
  s.campaign('graphite')
  const press = (...keys) => keys.forEach((k) => s.press(k))
  press(K.a, K.down, K.down, K.a, K.left, K.left, K.down, K.down, K.down, K.down, K.a)
  assert.equal(s.app.run.def.id, 'carbon.prism')
  assert.equal(s.app.run.w.route, 'diamond')
  for (let n = 0; n < 6; n++) {
    chapterRoom(s.pilot(), 'diamond')
    if (s.app.mode === 'camp') break
  }
  assert.equal(s.app.mode, 'camp')
  assert.ok(s.app.camp.otherRoute(s.app))
  assert.equal(s.app.journey.f.route, 'graphite')
  press(K.down, K.down, K.a)
  assert.equal(s.app.camp.node, 4)
  press(K.next, K.down, K.down, K.a)
  assert.equal(s.app.run.def.id, 'gallery.shutters')
  assert.equal(s.app.run.w.route, 'diamond')
  assert.equal(s.app.journey.f.route, 'graphite')
})
test('The early XP curve migrates a valid loadout without taking away a level', () => {
  const f = journey('Kin')
  delete f.curve
  f.xp = 2300
  f.party[0].perks = [perks[7]]
  const copy = decode(JSON.stringify(f))
  assert.equal(copy.curve, 2)
  assert.equal(level(copy.xp), 8)
  assert.deepEqual(copy.party[0].perks, [perks[7]])
})
