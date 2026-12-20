import assert from 'node:assert/strict'
import test from 'node:test'
import { session } from './session.mjs'
import { decode, journey } from '../src/saves.ts'
import { K } from '../src/input.ts'
import { defaults, preset } from '../src/looks.ts'
import { joinPrompt } from '../src/ui/panels.ts'

test('Two players can hold different directions to browse rows and presets independently', () => {
  const { app, press, tick } = session([0, 1])
  for (const key of [K.a, K.right, K.right, K.a]) press(key)
  press(K.a, 1)
  tick([K.down, K.right, 0, 0], 44)
  assert.equal(app.closet.editors[0].row, 5)
  assert.deepEqual(app.party[0].look, defaults[0])
  assert.deepEqual(app.party[1].look, preset(5, 1))
  tick()
  tick([K.a, K.roll, 0, 0], 60)
  assert.deepEqual(app.closet.editors[0].locked, ['shape'])
  assert.deepEqual(app.party[1].look, preset(4, 1))
})

test('Four fitters can work and finish independently. An early finish can be undone.', () => {
  const { app, press } = session([0, 1, 2, 3])
  for (const b of [K.a, K.right, K.right, K.a]) press(b)
  press([0, K.a, K.a, K.a])
  press([K.right, K.right, K.right, K.right])
  press([K.b, K.right, K.down, K.ping])
  assert.equal(app.mode, 'closet')
  assert.deepEqual([...app.closet.ready], [0])
  press([K.a, K.b, K.a, K.b])
  assert.ok(app.closet.editors[2].name)
  assert.deepEqual([...app.closet.ready], [1, 3])
  for (const key of [K.prev, K.a, K.right, K.a, K.next, K.a]) press(key, 2)
  press([K.right, 0, K.down, 0])
  press([K.b, 0, K.a, 0])
  assert.ok(app.closet.editors[2].practice)
  press(K.b, 2)
  assert.equal(app.mode, 'closet')
  press(K.b, 2)
  assert.equal(app.mode, 'closet')
  assert.equal(app.closet.ready.size, 4)
  press(K.menu, 2)
  assert.equal(app.mode, 'closet')
  press(K.up)
  press(K.a)
  assert.equal(app.mode, 'home')
  const { party, favorites } = app.files.presets()
  assert.equal(party[2].name, 'Ab')
  assert.deepEqual(favorites, [preset(1, 3)])
  assert.deepEqual(
    party.map((p) => p.look),
    [preset(2, 0), preset(2, 1), preset(1, 2), preset(1, 3)],
  )
})
test('A lock survives shuffle, presets and applying a favorite', () => {
  const { app, press } = session()
  for (const key of [K.a, K.right, K.right, K.a, K.ping, ...Array(5).fill(K.down), K.right, K.a, K.hit])
    press(key)
  assert.equal(app.party[0].look.shape, 1)
  for (const key of [K.up, K.up, K.a, K.right, K.a]) press(key)
  assert.deepEqual(app.party[0].look, { ...defaults[0], shape: 1 })
  for (const key of [K.up, K.up, K.up, K.right, K.right]) press(key)
  assert.deepEqual(app.party[0].look, { ...preset(2, 0), shape: 1 })
  press(K.roll)
  assert.deepEqual(app.party[0].look, preset(1, 0))
})
test('The join key belongs to the available seat', () => {
  const { app } = session()
  app.crew.join(0)
  app.layouts = ['keys', 'second', 'switch', 'ps']
  assert.equal(joinPrompt(app), 'H Join')
  app.connected[2] = true
  assert.equal(joinPrompt(app), 'H / A Join')
  app.crew.join(2)
  app.crew.join(1)
  assert.equal(joinPrompt(app), 'Join on a pad')
  app.connected[3] = true
  assert.equal(joinPrompt(app), '× Join')
})
test('Appearance imports allow reordered JSON keys and reject foreign parts', () => {
  const f = journey('Alder')
  f.party[0].look = Object.fromEntries(Object.entries(defaults[0]).reverse())
  assert.deepEqual(decode(JSON.stringify(f)).party[0].look, defaults[0])
  f.party[0].look.paint = 'extra'
  assert.equal(decode(JSON.stringify(f)), null)
})
import { wardrobeKey, defaultParty } from '../src/saves.ts'
test('Arcade players bring their own names and rotate through wardrobe favorites independently', () => {
  const state = new Map()
  const fit = session([0, 1], state)
  for (const k of [K.a, K.right, K.right, K.a]) fit.press(k)
  fit.press(K.a, 1)
  fit.press(K.right, 1)
  fit.press(K.down)
  fit.press(K.a)
  for (const k of [K.prev, K.a, K.right, K.a, K.next, K.a]) fit.press(k)
  fit.press(K.ping, 1)
  fit.press(K.right, 1)
  fit.press(K.menu)
  const data = new Map(state)
  const { app, arcadeLobby, press, tick } = session([0, 2], state)
  arcadeLobby()
  assert.equal(app.party[0].name, 'Ab')
  assert.deepEqual(app.party[1].look, preset(2, 1))
  assert.equal(app.hub.getLookName(1), 'Wardrobe')
  press([K.prev, 0, K.prev, 0])
  assert.equal(app.hub.tag(0), 'Favorite 1')
  assert.equal(app.hub.tag(1), 'Favorite 1')
  assert.deepEqual(app.party[0].look, preset(1, 1))
  assert.deepEqual(app.party[1].look, preset(1, 1))
  assert.notEqual(app.party[1].look, app.party[0].look)
  press(K.next, 2)
  assert.equal(app.hub.tag(1), 'Wardrobe')
  tick(0, 157)
  assert.equal(app.hub.tag(1), 'READY')
  const turns = []
  for (let i = 0; i < 5; i++) {
    turns.push(JSON.stringify(app.party[1].look))
    press(K.next, 2)
  }
  // The matching, built-in looks should not appear twice.
  assert.equal(new Set(turns.slice(0, 4)).size, 4)
  assert.equal(turns[4], turns[0])
  assert.deepEqual(data, state)
  press(K.a)
  press(K.a)
  assert.equal(app.run.party[0].name, 'Ab')
  assert.ok(app.run.party.every((r) => !r.perks.length))
  assert.deepEqual(data, state)
})
test('A borrowed concert hat and campaign perks cannot sneak into an Arcade preset', () => {
  const party = defaultParty()
  party[0].perks = ['Shell']
  party[0].look.hat = 26
  const data = new Map([[wardrobeKey, JSON.stringify({ version: 1, party, favorites: [party[0].look] })]])
  const s = session([0], data)
  s.arcadeLobby()
  for (let j = 0; j < 11; j++) {
    assert.deepEqual(s.app.party[0].perks, [])
    assert.ok(s.app.party[0].look.hat < 20)
    s.press(K.next)
  }
})

function wardrobe(seats = [0, 1]) {
  const s = session(seats)
  for (const key of [K.a, K.right, K.right, K.a]) s.press(key)
  for (const seat of seats.slice(1)) s.press(K.a, seat)
  return s
}
test('Browse, Keep and Back never change a look. Undo restores the whole fitting after a load', () => {
  const { app, press } = wardrobe()
  for (const key of [K.ping, K.right, K.ping, K.right, K.down, K.down, K.down, K.left]) press(key)
  const before = structuredClone(app.party[0])
  const e = app.closet.editors[0]
  const history = e.undo.length
  assert.equal(e.fav, 0)
  assert.deepEqual(before.look, preset(2, 0))
  press(K.a)
  assert.equal(e.preview.load, false)
  press(K.a)
  assert.deepEqual(app.party[0], before)
  assert.equal(e.preview, undefined)
  press(K.a)
  press(K.right)
  press(K.b)
  assert.equal(e.undo.length, history)
  assert.deepEqual(app.party[0], before)
  press(K.a)
  const expected = structuredClone(e.preview.look)
  for (let j = 0; j < 7; j++) {
    press(K.right, 1)
    press(K.ping, 1)
  }
  press(K.right)
  press(K.a)
  assert.deepEqual(app.party[0].look, expected)
  press(K.b)
  press(K.roll)
  assert.deepEqual(app.party[0], before)
  assert.equal(e.undo.length, history)
  assert.equal(e.set, 2)
  press(K.menu)
  assert.deepEqual(app.files.presets().party[0], before)
})
test('Two ready players can fit different spares without giving up seats. Only the leader can finish', () => {
  const { app, press } = wardrobe()
  const seats = app.crew.seats.slice()
  for (const k of [K.right, K.b, K.down, K.a]) press([k, k])
  assert.deepEqual(app.closet.visiting, [2, -1, -1, -1])
  press(K.next, 1)
  assert.deepEqual(app.closet.visiting, [2, 3, -1, -1])
  press([K.right, K.right])
  press(K.right, 1)
  press(K.down, 1)
  press(K.a, 1)
  app.layouts[1] = 'second'
  for (const c of ['S', 'u', 'n', 'Enter']) assert.ok(app.type(c))
  press([K.b, K.b])
  press(K.menu, 1)
  assert.equal(app.mode, 'closet')
  assert.deepEqual(app.crew.seats, seats)
  press(K.up)
  press(K.a)
  assert.equal(app.mode, 'home')
  const { party } = app.files.presets()
  assert.deepEqual(
    party.map((p) => p.look),
    [preset(1, 0), preset(1, 1), preset(1, 2), preset(2, 3)],
  )
  assert.equal(party[3].name, 'Sun')
})
test('A late arrival takes a spare first, then the last borrowed editor without inheriting a prompt', () => {
  const { app, press } = wardrobe([0])
  press(K.b)
  press(K.next)
  assert.equal(app.closet.visiting[0], 1)
  press(K.ping)
  for (const k of [K.down, K.down, K.down, K.a]) press(k)
  assert.ok(app.closet.editors[1].preview)
  press(K.a, 1)
  press(K.a, 2)
  assert.deepEqual(app.crew.seats, [0, 2, 3, -1])
  press(K.a, 3)
  assert.deepEqual(app.crew.seats, [0, 2, 3, 1])
  assert.equal(app.closet.visiting[0], -1)
  assert.equal(app.closet.editors[1].preview, undefined)
  assert.equal(app.closet.ready.has(0), true)
  press(K.down, 3)
  assert.equal(app.closet.editors[1].row, 4)
  assert.equal(app.mode, 'closet')
})
