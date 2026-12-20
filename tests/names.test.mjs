import assert from 'node:assert/strict'
import test from 'node:test'
import '../tools/canvas.mjs'
import { Ink } from '../src/art/ink.ts'
import { frame, K } from '../src/input.ts'
import { NameBox } from '../src/ui/name.ts'
import { session } from './session.mjs'

function namePixels(box) {
  const d = new Ink(292, 138)
  box.draw(d, 0, 0)
  return d.c.getImageData(12, 3, 268, 26).data
}

for (const [location, value, suggestion, limit] of [
  ['new campaign', '', 'Party 1', 14],
  ['renamed campaign', 'Paper boats', 'Paper boats', 14],
  ['rock', 'Chip', 'Chip', 9],
]) {
  test('Backspace visibly clears the entire suggestion in a ' + location + ' field', () => {
    const box = new NameBox(value, suggestion, limit)
    const blank = new NameBox('', '', limit)
    blank.put('Backspace')
    const empty = namePixels(blank)
    assert.notDeepEqual(namePixels(box), empty)
    assert.equal(box.put('Backspace'), true)
    assert.equal(box.value, '')
    assert.deepEqual(namePixels(box), empty)
    assert.equal(box.put('Backspace'), true)
    assert.deepEqual(namePixels(box), empty)
    assert.equal(box.input(frame(K.a)), suggestion)
  })

  test('Typing replaces a ' + location + ' suggestion, then erasing works one letter at a time', () => {
    const box = new NameBox(value, suggestion, limit)
    box.put('Shift')
    box.put('P')
    box.put('i')
    box.put('p')
    assert.equal(box.done(), 'Pip')
    box.put('Backspace')
    assert.equal(box.value, 'Pi')
    box.input(frame(K.hit))
    assert.equal(box.value, 'P')
    box.put('Backspace')
    assert.equal(box.value, '')
    assert.equal(box.done(), suggestion)
    box.put('Q')
    assert.equal(box.done(), 'Q')
  })
}

test('The controller erase shortcut and on-screen back arrow also clear the selection', () => {
  for (const shortcut of [true, false]) {
    const box = new NameBox('Rook', 'Rook')
    if (shortcut) box.input(frame(K.hit))
    else {
      box.input(frame(K.left))
      box.input(frame(K.a))
    }
    assert.equal(box.value, '')
    assert.equal(box.input(frame(K.menu)), false)
    box.input(frame(K.prev))
    box.input(frame(K.a))
    assert.equal(box.done(), 'A')
  }
})

test('Typing or pressing Backspace on a keyboard returns focus to OK after navigating the keys', () => {
  const { app, press } = session()
  for (const key of [K.a, K.a, K.a, K.up]) press(key)
  for (const letter of 'Gem') assert.ok(app.type(letter))
  press(K.a)
  assert.equal(app.mode, 'camp')
  assert.equal(app.files.load(0).data.name, 'Gem')
  for (const key of [K.down, K.a, K.down, K.a, K.prev]) press(key)
  for (const letter of 'Pips') assert.ok(app.type(letter))
  press(K.left)
  assert.ok(app.type('Backspace'))
  assert.ok(app.type('Enter'))
  assert.equal(app.party[0].name, 'Pip')
})

test('Controller erase and a bare Shift leave the selected letter in place', () => {
  const box = new NameBox('Rook', 'Rook')
  box.input(frame(K.prev))
  box.input(frame(K.right))
  box.input(frame(K.hit))
  assert.ok(box.type('Shift'))
  box.input(frame(K.a))
  assert.equal(box.done(), 'B')
})

test('Held directions scroll the name grid, while holding a letter enters it only once', () => {
  const { app, press, tick } = session()
  for (const key of [K.a, K.a, K.a, K.prev]) press(key)
  tick(K.right, 44)
  assert.equal(app.library.name.cursor, 5)
  tick()
  tick(K.a, 70)
  assert.equal(app.library.name.value, 'F')
})

test('Empty confirm restores defaults and cancelling never changes a stored name', () => {
  const s = session()
  const { app, press } = s
  for (const key of [K.a, K.a, K.a]) press(key)
  assert.ok(app.type('Backspace'))
  press(K.a)
  assert.equal(app.files.load(0).data.name, 'Party 1')
  press(K.down)
  press(K.a)
  const rock = app.party[0].name
  press(K.down)
  press(K.a)
  assert.ok(app.type('Backspace'))
  assert.ok(app.type('Enter'))
  assert.equal(app.party[0].name, rock)
  press(K.a)
  assert.ok(app.type('Backspace'))
  assert.ok(app.type('Escape'))
  assert.equal(app.party[0].name, rock)
  press(K.menu)
  press(K.b)
  for (const end of [K.a, K.menu]) {
    for (const key of [K.hit, K.down, K.down, K.a]) press(key)
    assert.equal(app.library.name.value, 'Party 1')
    assert.ok(app.type('Backspace'))
    assert.equal(app.library.name.value, '')
    press(end)
    assert.equal(app.files.load(0).data.name, 'Party 1')
  }
})
