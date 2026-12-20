import test from 'node:test'
import assert from 'node:assert/strict'
import { start, K } from './pilot.mjs'
import { rideAt } from './chapter-pilot.mjs'
import { session } from './session.mjs'
import { campaignKey, decode, journey } from '../src/saves.ts'
import { sweeps, rideCount, railway } from '../src/play/courses.ts'
import { rooms } from '../src/play/levels.ts'

const rides = { 'carbon.descent': 26, 'night.run': 24, 'night.rooftops': 39 }
test('Every cart course has an authored lamp and obstacle layout', () => {
  assert.deepEqual(
    rooms.filter((r) => r.kind === 'cart').map((r) => r.id),
    Object.keys(rides),
  )
  assert.equal(rideCount, 3)
  for (const [id, n] of Object.entries(rides)) assert.equal(railway(id).lights.length, n)
})

for (const [id, count] of Object.entries(rides))
  test('Every lamp at all three speeds, early or late, on both routes • ' + id, () => {
    for (const assist of [0, 1, 2])
      for (const tilt of [0, K.left, K.right])
        for (const delay of [-3, 0, 3])
          for (const remix of [0, 77]) {
            const p = start(id, remix ? [0, 1, 3] : [2], undefined, remix)
            p.g.opt.assist = assist
            p.g.opt.toggle = !!remix
            rideAt(p, tilt, delay)
            const note = JSON.stringify({ id, assist, tilt, delay, remix })
            assert.ok(p.g.next, note)
            assert.equal(p.g.w.cart.bumps, 0, note)
            assert.equal(p.g.w.coins.length, count, note)
          }
  })
test('The map and homeward wagon keep three stars after a dimmer replay and a new controller', () => {
  const s = session([3])
  s.campaign('diamond', '', true)
  const key = campaignKey(0),
    read = () => decode(s.data.get(key))
  const f = read()
  assert.deepEqual(f.lamps, rides)
  assert.equal(sweeps(f.lamps), 3)
  assert.equal(
    s.measure.reduce((n, r) => n + r.amber, 0),
    58,
  )
  assert.equal(
    s.measure.reduce((n, r) => n + r.lanterns, 0),
    89,
  )
  const second = session([0, 2], s.data)
  const press = (...keys) => keys.forEach((k) => second.press(k))
  press(K.a, K.a, K.a, K.a, K.down, K.down, K.a, K.left, K.left, K.up)
  const a = second.app
  assert.equal(a.camp.page, 'map')
  press(K.a)
  assert.equal(a.run?.def.id, 'carbon.descent')
  assert.deepEqual(a.run.railPass, { best: 26, stars: 3 })
  second.tick(0, 790)
  assert.equal(a.mode, 'camp')
  assert.deepEqual(read().lamps, rides)
  assert.equal(read().route, 'diamond')
  assert.equal(read().xp, f.xp)
})
test('A missed obstacle never blocks travel or the next lamp', () => {
  const p = start('night.run')
  p.tick(0, 2200)
  assert.equal(p.g.next, 'night.platform')
  assert.ok(p.g.w.cart.bumps > 0)
  assert.ok(p.g.w.coins.length > 0 && p.g.w.coins.length < 24)
})
test('Older saves can earn trim and impossible imported records never award it', () => {
  const f = journey('Glimmer')
  delete f.lamps
  assert.deepEqual(decode(JSON.stringify(f)).lamps, {})
  f.lamps = { 'night.run': 24 }
  assert.equal(decode(JSON.stringify(f)), null)
  f.cleared = ['night.run']
  for (const lamps of [
    { 'night.run': 25 },
    { 'night.run': 1.5 },
    { 'night.run': -1 },
    { 'river.mill': 0 },
    null,
    [],
  ]) {
    f.lamps = lamps
    assert.equal(decode(JSON.stringify(f)), null)
  }
})
