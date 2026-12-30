import test from 'node:test'
import assert from 'node:assert/strict'
import '../tools/canvas.mjs'
import { Ink } from '../src/art/ink.ts'
import { rock, headroom } from '../src/art/rock.ts'
import { defaults, parts } from '../src/looks.ts'
import { crewStrip } from '../src/ui/panels.ts'
import { sharedCart } from '../src/art/night.ts'
import { start, K } from './pilot.mjs'
import { session } from './session.mjs'

// Include outlines and the moving feathers and train steam. Use bounds
// measured from actual opaque pixels at the default foot anchor.
test('Badges and portraits leave space for every hat and silhouette pairing', () => {
  const d = new Ink(60, 60)
  for (const [shape, silhouette] of parts.shape.entries()) {
    for (const [hat, name] of parts.hat.entries()) {
      const l = { ...defaults[0], base: 10, accessory: hat ? 12 : 14, shape, hat }
      for (const [pose, t] of [
        ['idle', 0],
        ['idle', 23],
        ['idle', 46],
        ['idle', 69],
        ['wave', 6],
      ]) {
        d.c.clearRect(0, 0, 60, 60)
        rock(d, l, 30, 54, t, pose)
        const pix = d.c.getImageData(0, 0, 60, 60).data
        const top = Math.floor(pix.findIndex((value) => value !== 0) / 240)
        assert.ok(
          top > 0 && 54 - top <= headroom(l),
          silhouette + ' • ' + name + ' • ' + pose + ' ' + t + ' • ' + (54 - top) + ' / ' + headroom(l),
        )
      }
    }
  }
})

test('Tall souvenirs fit inside the camp and Arcade crew cards', () => {
  const s = session([0, 1, 2, 3])
  s.newParty()
  for (const [i, p] of s.app.party.entries())
    p.look = { ...p.look, base: 10, shape: 7, hat: [25, 27, 28, 29][i] }
  const d = new Ink(640, 120)
  for (const t of [0, 23, 46, 69]) {
    d.clear()
    crewStrip(d, s.app, t, 60)
    // The top outline is at 59. No feather should reach into the heading.
    assert.ok(!d.c.getImageData(0, 0, 640, 59).data.some(Boolean))
    assert.ok(d.c.getImageData(0, 59, 640, 1).data.some(Boolean))
  }
})

test('The wardrobe test slope follows a high jump without painting on its controls', () => {
  const { app, press, tick } = session()
  for (const k of [K.a, K.right, K.right, K.a, K.down, K.down, K.a]) press(k)
  app.opt.assist = 2
  app.opt.outlines = true
  Object.assign(app.party[0].look, { shape: 7, hat: 25, accessory: 12 })
  const d = new Ink(640, 360)
  const controls = () => Buffer.from(d.c.getImageData(11, 11, 300, 21).data)
  app.render(d)
  const before = controls()
  for (let i = 0; i < 50; i++) {
    tick(K.a)
    if (i % 4 === 0) {
      app.render(d)
      assert.ok(controls().equals(before), 'jump frame ' + i)
      if (i === 24) {
        assert.ok(app.closet.editors[0].dummy.y < 30)
        const hat = d.c.getImageData(18, 32, 78, 29).data
        assert.ok(hat.filter((v, j) => j % 4 === 0 && v > 200).length > 100)
      }
    }
  }
})

test('A ducking crew never appears through the cart wheels or below the rail', () => {
  const { g } = start('night.run')
  const d = new Ink(190, 110)
  g.opt.outlines = true
  const render = (duck, t) => {
    d.clear()
    sharedCart(d, g, 95, 90, t, duck)
    return Buffer.from(d.c.getImageData(0, 63, 190, 47).data)
  }
  for (const shape of [1, 5, 7]) {
    for (const p of g.party) p.look = { ...p.look, shape, hat: 25 + p.id, accessory: 12 }
    for (const t of [0, 13, 42, 68]) {
      const upright = render(false, t)
      const top = Buffer.from(d.c.getImageData(0, 0, 190, 63).data)
      assert.deepEqual(render(true, t), upright)
      assert.ok(!top.equals(Buffer.from(d.c.getImageData(0, 0, 190, 63).data)))
      // A little lamplight falls below the rail. No solid pixels may follow.
      const below = d.c.getImageData(0, 94, 190, 16).data
      assert.ok(!below.some((n, i) => i % 4 === 3 && n > 24))
    }
  }
})
