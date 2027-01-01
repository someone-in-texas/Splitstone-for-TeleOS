import assert from 'node:assert/strict'
import test from 'node:test'
import '../tools/canvas.mjs'
import { Ink } from '../src/art/ink.ts'
import { TitleSequence, opening } from '../src/art/twilight.ts'
import { K } from '../src/input.ts'
import { session } from './session.mjs'

function visits(seed, hours = 1) {
  const scene = new TitleSequence(seed)
  const events = [scene.event]
  for (let i = 0; i < hours * 3600 * 60; i++) {
    scene.tick()
    if (scene.event && scene.event !== events.at(-1)) events.push(scene.event)
  }
  return events
}

test('The bridge has quiet intervals, mixed traffic and its own random stream', (t) => {
  t.mock.method(Math, 'random', () => assert.fail('Title scenery must not draw from the gameplay RNG'))
  const events = visits(96512, 4)
  assert.deepEqual(events[0], opening)
  assert.notDeepEqual(events.slice(1, 6), visits(276).slice(1, 6))
  const gaps = new Set(),
    between = new Set(),
    intervals = []
  let last = 0
  for (let i = 1; i < events.length; i++) {
    const e = events[i],
      previous = events[i - 1]
    const gap = e.start - (previous.start + previous.duration)
    assert.ok(gap >= 7 * 60 && gap <= 20 * 60)
    gaps.add(gap)
    if (e.kind === 'train') {
      intervals.push((e.start - events[last].start) / 60)
      between.add(i - last - 1)
      last = i
    } else {
      assert.notEqual(previous.kind, e.kind)
      assert.notEqual(events[i - 2]?.kind, e.kind)
    }
  }
  const mean = intervals.reduce((n, x) => n + x, 0) / intervals.length
  assert.ok(mean > 36 && mean < 54)
  assert.ok(gaps.size > 100 && Math.max(...intervals) - Math.min(...intervals) > 25)
  for (const n of [0, 1, 2]) assert.ok(between.has(n))
})

test('Each visit is visible from either side without covering the start prompt or title lettering', () => {
  const { app } = session()
  const d = new Ink(640, 360)
  const seen = new Set()
  const draw = (event) => {
    app.title.event = event
    app.render(d)
    return Buffer.from(d.c.getImageData(0, 0, 640, 360).data)
  }
  for (const e of visits(3219, 2)) {
    const key = e.kind + e.reverse
    if (seen.has(key)) continue
    seen.add(key)
    app.title.frame = Math.round(e.start + e.duration * 0.5)
    const quiet = draw(undefined),
      active = draw(e)
    assert.ok(!quiet.equals(active), key)
    assert.ok(quiet.subarray(287 * 640 * 4).equals(active.subarray(287 * 640 * 4)), key)
    for (let y = 16; y < 110; y++) {
      const start = (y * 640 + 100) * 4
      assert.ok(quiet.subarray(start, start + 440 * 4).equals(active.subarray(start, start + 440 * 4)), key)
    }
  }
  assert.equal(seen.size, 12)
})

test('Only visible title and home screens advance the scene, and Reduced Motion gives a still frame', () => {
  const { app, tick, press } = session()
  tick(0, 800)
  assert.equal(app.title.frame, 800)
  press(K.a)
  press(K.up)
  press(K.a)
  assert.equal(app.mode, 'options')
  const start = app.title.frame
  tick(0, 500)
  assert.equal(app.title.frame, start)
  press(K.b)
  tick(0, 10)
  assert.ok(app.title.frame > start)
  press(K.b)
  assert.equal(app.mode, 'title')
  app.opt.reduceMotion = true
  const d = new Ink(640, 360)
  const snapshot = () => {
    app.render(d)
    return Buffer.from(d.c.getImageData(0, 0, 640, 360).data)
  }
  const before = snapshot(),
    frame = app.title.frame
  tick(0, 2400)
  assert.equal(app.title.frame, frame)
  assert.ok(before.equals(snapshot()))
})
