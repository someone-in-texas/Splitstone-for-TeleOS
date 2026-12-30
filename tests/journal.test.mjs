import test from 'node:test'
import assert from 'node:assert/strict'
import '../tools/canvas.mjs'
import { Ink } from '../src/art/ink.ts'
import { sketch } from '../src/art/notebook.ts'
import { journey } from '../src/saves.ts'
import { session } from './session.mjs'
import { K } from '../src/input.ts'
import { discovered, notes } from '../src/ui/journal.ts'
import { lines } from '../src/art/type.ts'
test('Each unfinished field note has a distinct clue that fits the right page', () => {
  assert.equal(new Set(notes.map((n) => n.clue)).size, notes.length)
  for (const [i, note] of notes.entries())
    assert.ok(lines('Stage ' + (i + 1) + '   •   ' + note.clue, 213, 1.5).length <= 7, note.title)
})
test('Discoveries, not the stage number, open pages. Each page has its own playable study.', () => {
  const s = session()
  s.campaign('graphite', 'river.mill')
  const a = s.app,
    journal = a.camp.journal
  assert.equal(discovered(a.journey.f, 0), false)
  const done = session()
  done.campaign('diamond')
  assert.equal(notes.length, 9)
  for (let i = 6; i < 9; i++) assert.equal(discovered(done.app.journey.f, i), false)
  done.chapter2()
  const next = (k) => done.press(k)
  next(K.a)
  next(K.right)
  next(K.a)
  const { journey, camp } = done.app
  const before = JSON.stringify(journey.f)
  for (const [i, note] of notes.entries()) {
    assert.equal(camp.page, 'notes')
    assert.equal(camp.journal.page, i)
    assert.equal(camp.journal.step, 0)
    assert.ok(discovered(journey.f, i))
    assert.ok(lines(note.body, 213, 1.5).length <= 7, note.title)
    next(K.a)
    assert.equal(camp.journal.step, 1)
    if (i === 2 || i === 7) {
      next(K.hit)
      assert.equal(camp.journal.alternate, true)
    }
    if (i === 5) {
      for (let j = 0; j < 4; j++) next(K.a)
      assert.equal(camp.journal.step, 5)
      next(K.a)
      assert.equal(camp.journal.step, 1)
    }
    next(K.right)
  }
  next(K.b)
  assert.equal(camp.page, 'camp')
  assert.equal(JSON.stringify(journey.f), before)
})

test('All three river studies respond in still mode without needing to wait for an animation', () => {
  const file = journey('River')
  const pageImage = (page, step, age, alternate = false) => {
    const d = new Ink(640, 360)
    sketch(d, file, { page, step, age, alternate, t: 0, still: true }, true)
    return Buffer.from(d.c.getImageData(63, 81, 231, 152).data)
  }
  for (const page of [6, 7, 8]) {
    const first = pageImage(page, 0, 0)
    const changed = pageImage(page, 1, 0)
    assert.ok(!first.equals(changed), notes[page].title)
    assert.ok(changed.equals(pageImage(page, 1, 2500)), notes[page].title)
  }
  assert.ok(!pageImage(7, 1, 0).equals(pageImage(7, 1, 0, true)))
  for (let step = 1; step < 4; step++) assert.ok(!pageImage(8, step, 0).equals(pageImage(8, step + 1, 0)))
})
