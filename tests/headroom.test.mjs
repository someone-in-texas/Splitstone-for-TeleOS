import test from 'node:test'
import assert from 'node:assert/strict'
import '../tools/canvas.mjs'
import { Ink } from '../src/art/ink.ts'
import { rock, headroom } from '../src/art/rock.ts'
import { defaults, parts } from '../src/looks.ts'
import { crewStrip } from '../src/ui/panels.ts'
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
