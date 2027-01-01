import assert from 'node:assert/strict'
import test from 'node:test'
import { K, defaultMap, Devices } from '../src/input.ts'
import { session } from './session.mjs'
import { Ink } from '../src/art/ink.ts'
import { Dissolve } from '../src/ui/transition.ts'
import '../tools/canvas.mjs'

test('Hold a direction to adjust sound or scroll settings, without repeating toggles or writing at the limit', () => {
  const { app, press, tick } = session()
  for (const key of [K.a, K.up, K.a, K.next, K.down]) press(key)
  const initial = app.opt.music,
    write = app.files.write.bind(app.files)
  let writes = 0
  app.files.write = (...args) => {
    writes++
    return write(...args)
  }
  tick(K.left, 22)
  assert.equal(app.opt.music, initial - 1)
  tick(K.left, 100)
  assert.equal(app.opt.music, 0)
  assert.equal(writes, initial)
  tick()
  for (let i = 0; i < 3; i++) press(K.down)
  tick(K.left, 60)
  assert.equal(app.opt.vibration, 0)
  assert.equal(writes, initial + 1)
  tick(K.left | K.next)
  tick(K.left, 60)
  assert.equal(app.opt.outlines, false)
  tick()
  press(K.down)
  tick(K.down, 44)
  assert.equal(app.settings.row, 5)
  tick()
  tick(K.a, 70)
  assert.equal(app.opt.assist, 1)
  assert.equal(writes, initial + 2)
})

test('Camp navigation repeats in the map, notes and guide without advancing a save', () => {
  const { app, press, tick } = session()
  for (const key of [K.a, K.a, K.a, K.a, K.down, K.down, K.a]) press(key)
  const saved = app.files.load(0).data
  tick(K.right, 44)
  assert.equal(app.camp.stage, 6)
  tick()
  for (const key of [K.b, K.right, K.up, K.up, K.a]) press(key)
  assert.equal(app.camp.page, 'notes')
  tick(K.down, 44)
  assert.equal(app.camp.journal.page, 5)
  tick()
  press(K.b)
  press(K.view)
  tick(K.right, 44)
  assert.equal(app.guide.page, 5)
  assert.deepEqual(app.files.load(0).data, saved)
})

test('Title, files, camp and shared menus belong to the first seat', () => {
  const { app, press } = session([0, 1, 3])
  for (const key of [K.a, K.menu, K.hit, K.b]) press(key, 1)
  assert.equal(app.mode, 'title')
  press(K.a)
  for (const key of [K.down, K.b, K.a]) press(key, 3)
  assert.equal(app.mode, 'home')
  assert.equal(app.index, 0)
  press(K.a)
  press(K.down, 1)
  press(K.a, 3)
  assert.equal(app.library.slot, 0)
  assert.equal(app.library.mode, 'grid')
  press(K.a)
  press(K.a, 1)
  assert.equal(app.library.mode, 'name')
  press(K.a)
  press(K.a, 1)
  press(K.a, 3)
  assert.deepEqual(app.crew.people, [0, 1, 3])
  for (const key of [K.down, K.a, K.b, K.view, K.menu]) press(key, 1)
  assert.equal(app.mode, 'camp')
  assert.equal(app.guide.active, false)
  assert.equal(app.camp.page, 'camp')
  press(K.a)
  assert.equal(app.mode, 'play')
})

test('Only the lead can dismiss a bubble or resume. Everyone can pause or drop in', () => {
  const s = session([0, 1, 3])
  s.newParty()
  const { app, press } = s
  app.run.chat('intro.river.sluice')
  const lines = app.run.w.dialogue
  assert.ok(lines.length)
  const count = lines.length
  press([0, K.a, 0, K.b])
  press(K.menu, 3)
  assert.equal(app.mode, 'pause')
  for (const key of [K.down, K.b, K.hit, K.menu, K.a]) press(key, 3)
  assert.equal(app.mode, 'pause')
  assert.equal(app.index, 0)
  assert.equal(lines.length, count)
  press(K.b)
  press([K.a, K.b, 0, K.a])
  assert.equal(lines.length, count - 1)
  app.crew.leave(0)
  app.run.w.dialogue.push({ speaker: 'Pip', text: 'All aboard.' })
  press(K.b, 3)
  assert.equal(lines.length, count)
  press(K.a, 1)
  assert.equal(lines.length, count - 1)
})

test('Pad gaps, per-player exits and a held secondary button leave menu ownership clear', () => {
  const s = session([1, 3])
  s.arcadeLobby()
  const { app, press, tick } = s
  assert.equal(app.crew.first, 1)
  press(K.down, 3)
  tick(K.a, 5, 3)
  tick()
  assert.equal(app.hub.mode, 'lobby')
  assert.equal(app.hub.choice, 0)
  app.settings.open(app, 'arcade', 4)
  press(K.down, 3)
  press(K.a, 3)
  assert.equal(app.settings.row, 0)
  assert.equal(app.mode, 'options')
  press(K.menu, 3)
  assert.deepEqual(app.crew.people, [1])
  press(K.a, 3)
  assert.deepEqual(app.crew.people, [1, 3])
  press(K.b)
  press(K.a)
  press(K.a, 3)
  assert.equal(app.hub.mode, 'demo')
  press(K.a)
  assert.equal(app.mode, 'play')
})

test('Both keyboard seats can take over a lost pad in place without dropping the other player', () => {
  const s = session([0, 1])
  s.newParty()
  s.press(K.next)
  const { app, press } = s
  const before = app.crew.seats.slice()
  assert.equal(before[0], 2)
  app.disconnect([0, 1])
  const checkpoint = structuredClone(app.run.w)
  press(K.a, 1)
  assert.equal(app.mode, 'lost')
  assert.deepEqual(app.trouble, [0])
  press(K.a, 0)
  assert.equal(app.mode, 'pause')
  assert.deepEqual(app.crew.seats, before)
  assert.deepEqual(app.run.w, checkpoint)
  press(K.a)
  s.tick([K.right, K.right, 0, 0], 15)
  for (const id of before.slice(0, 2)) assert.ok(app.run.w.rocks[id].x > checkpoint.rocks[id].x)
})

test('Play on drops just the missing seats and keeps the current rock for a solo keyboard', () => {
  const s = session([0, 1, 3])
  s.newParty()
  const { app, press } = s
  const before = app.crew.seats.slice()
  app.disconnect([1, 3])
  app.connected[3] = true
  press(K.b)
  assert.equal(app.mode, 'pause')
  assert.deepEqual(app.crew.seats, [before[0], -1, -1, before[3]])
  app.disconnect([0, 3])
  press(K.b, 1)
  assert.deepEqual(app.crew.seats, [-1, before[0], -1, -1])
  press(K.a, 1)
  press(K.next, 1)
  const id = app.crew.seats[1]
  assert.notEqual(id, 0)
  app.disconnect([1])
  press(K.b, 1)
  assert.deepEqual(app.crew.seats, [-1, id, -1, -1])
})

test('A returning keyboard keeps its own rock when a spare claims another in the same tick', () => {
  const s = session([1, 3])
  s.newParty()
  const { app } = s
  app.disconnect([1, 3])
  s.press([K.a, K.a, 0, 0])
  assert.equal(app.mode, 'pause')
  assert.deepEqual(app.crew.seats, [1, 0, -1, -1])
})

test('Native poll is sampled once per display frame and carries a very short tap into one update', () => {
  let polls = 0
  globalThis.window = {
    addEventListener() {},
    TeleOS: {
      pollGamepads: () => [
        { connected: true, id: 'sample', axes: [], buttons: [{ pressed: ++polls === 2 }] },
      ],
    },
  }
  try {
    const input = new Devices()
    input.poll(defaultMap)
    input.take()
    input.poll(defaultMap)
    input.poll(defaultMap)
    assert.equal(input.take()[0].press, K.a)
    assert.equal(input.take()[0].press, 0)
    assert.equal(polls, 3)
  } finally {
    delete globalThis.window
  }
})

test('Dissolves retain the outgoing pixels, finish cleanly and respect Reduced Motion', () => {
  const { app } = session()
  const d = new Ink(1280, 720)
  d.c.scale(2, 2)
  const view = new Dissolve()
  let fill = '#f00000'
  app.render = () => d.r(0, 0, 640, 360, fill)
  const sample = (time) => {
    view.draw(app, d, time)
    return [...d.c.getImageData(1279, 719, 1, 1).data]
  }
  assert.deepEqual(sample(0), [240, 0, 0, 255])
  fill = '#0000f0'
  app.enter('home')
  assert.deepEqual(sample(15), [240, 0, 0, 255])
  const both = sample(98)
  assert.ok(both[0] > 70 && both[2] > 70)
  app.enter('camp')
  fill = '#00f000'
  assert.deepEqual(sample(98), both)
  assert.deepEqual(sample(270), [0, 240, 0, 255])
  app.camp.page = 'music'
  fill = '#aabbcc'
  assert.deepEqual(sample(300), [0, 240, 0, 255])
  app.opt.reduceMotion = true
  assert.deepEqual(sample(301), [170, 187, 204, 255])
  assert.deepEqual(sample(330), [170, 187, 204, 255])
})
