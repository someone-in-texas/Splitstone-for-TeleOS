import test from 'node:test'
import assert from 'node:assert/strict'
import { Crew } from '../src/play/crew.ts'
import { K, streams } from '../src/input.ts'
import { initialOptions } from '../src/settings.ts'
import { moonGame } from './moon-pilot.mjs'
import { Court, courts, duration, grade, scores } from '../src/arcade/moon.ts'

for (const seats of [[0], [1, 3], [0, 2, 3], [0, 1, 2, 3]])
  for (const [id, name] of courts.entries()) {
    test('Moonball • ' + name + ' ' + seats.length + 'P', () => {
      const m = moonGame(id, seats, 567, 11)
      assert.equal(m.frames, duration)
      assert.ok(m.catches > 20)
      assert.ok(m.rings >= 28, 'Bells rung ' + m.rings)
      assert.equal(grade(m.rings), 3)
      assert.equal(grade(m.rings, true), 1)
      assert.equal(
        m.returns.reduce((n, catches) => n + catches, 0),
        m.catches,
      )
      assert.ok(m.songs >= 5)
      assert.ok(m.key.endsWith('/' + seats.length + 'p'))
      const book = {}
      m.bank(book)
      assert.ok(m.record)
      assert.deepEqual(scores(book), book)
    })
  }
test('A new player can rally by moving. High bells require the extra tap', () => {
  const simple = moonGame(0, [0], 183, 15, false)
  assert.ok(simple.rings >= 5)
  const high = moonGame(2, [0], 183, 15, false)
  assert.equal(high.rings, 2)
  assert.ok(high.longest > 15)
})
test('Landing previews follow wind, changes of court and wall bounces without sound', () => {
  const c = new Crew()
  c.join(0)
  c.join(3)
  const opt = initialOptions()
  opt.music = opt.ui = opt.effects = 0
  const m = new Court(5, 1, true, c, opt)
  let samples = 0
  for (let i = 0; i < duration * 2; i++) {
    const before = m.pods.map((b) => [b.eta, b.landing, b.wait])
    m.tick(streams([i % 120 < 60 ? K.left : K.right, 0, 0, i % 107 < 60 ? K.right : K.left]), c, opt)
    m.fx.length = 0
    for (const [i, b] of m.pods.entries()) {
      if (before[i]?.[0] === 1 && before[i][2] === 0) {
        assert.ok(Math.abs(before[i][1] - b.x) < 1e-7, 'Forecast at ' + m.frames)
        samples++
      }
      assert.ok(b.x >= 15 && b.x <= 625)
      assert.ok(b.landing >= 15 && b.landing <= 625)
      assert.ok(b.tail.length <= 15)
    }
    assert.ok(m.events.length < 100)
  }
  assert.ok(samples > 65)
  assert.ok(!m.finish)
})
test('A missed pod returns to an open spot. Idle controllers cannot farm medals.', () => {
  const c = new Crew(),
    opt = initialOptions()
  for (const i of [0, 1, 2, 3]) c.join(i)
  for (const id of courts.keys()) {
    const m = new Court(id, 413, false, c, opt)
    while (!m.finish) m.tick(streams([]), c, opt)
    assert.ok(m.drops > 5)
    assert.ok(m.songs === 0, id + ' scored ' + m.songs + ' songs')
  }
})

import { courtsTour } from './moon-pilot.mjs'
import { session, fillLibrary } from './session.mjs'
import { seeded } from '../src/util.ts'
import { readBook, arcadeKey } from '../src/arcade/hub.ts'
test('From the lobby to all six courts and back without writing to the library', () => {
  const random = Math.random
  try {
    Math.random = seeded(491559)
    const s = session([0, 2, 3])
    fillLibrary(s)
    const before = new Map(s.data)
    s.arcadeLobby()
    courtsTour(s)
    s.press(K.b)
    assert.equal(s.app.mode, 'home')
    for (const [k, v] of before) assert.equal(s.data.get(k), v)
    const book = readBook(s.data.get(arcadeKey))
    assert.equal(Object.keys(book.moon).length, 6)
    assert.deepEqual(book, s.app.hub.book)
  } finally {
    Math.random = random
  }
})
test('Dropping, rejoining, pause, practice and a same-seed retry keep distinct records', () => {
  const s = session([0, 1]),
    { app: a, press, tick } = s
  s.arcadeLobby()
  for (const k of [K.up, K.up, K.a, K.hit, K.a]) press(k)
  const m = a.lake.court
  assert.ok(m.practice)
  tick(0, 165)
  a.disconnect([1])
  assert.equal(a.lake.mode, 'pause')
  const paused = m.frames
  tick(0, 320)
  assert.equal(m.frames, paused)
  press(K.b)
  press(K.b)
  press(K.a, 3)
  assert.equal(a.crew.count, 2)
  tick(0, duration)
  assert.equal(m.finish, false)
  assert.equal(
    m.returns.reduce((n, catches) => n + catches, 0),
    m.catches,
  )
  press(K.menu)
  press(K.down)
  press(K.a)
  assert.equal(a.lake.mode, 'results')
  assert.ok(m.changed)
  assert.ok(a.hub.book.moon['0/practice/mixed'])
  tick(0, 28)
  press(K.a)
  assert.equal(a.lake.court.seed, m.seed)
  assert.equal(a.lake.court.changed, false)
  press(K.b)
  assert.equal(a.lake.mode, 'rally')
})
test('Ignore broken or unrecognized court scores and accept empty early almanacs', () => {
  assert.deepEqual(scores(null), {})
  assert.deepEqual(
    scores({
      '2/tier/1p': { points: 2, rings: 2, best: 2 },
      '2/standard/2p': { points: 0, rings: -1, best: 0 },
    }),
    {},
  )
})
