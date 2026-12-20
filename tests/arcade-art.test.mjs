import test from 'node:test'
import assert from 'node:assert/strict'
import '../tools/canvas.mjs'
import { Ink } from '../src/art/ink.ts'
import { K } from '../src/input.ts'
import { demoArt } from '../src/ui/arcade.ts'
import { session } from './session.mjs'

test('The Arcade demos keep the chute, jump and tall hats inside all three windows', () => {
  const { app } = session()
  for (const hero of app.party) Object.assign(hero.look, { shape: 7, hat: 4 })
  for (const [w, h] of [
    [337, 80],
    [386, 107],
    [390, 110],
  ]) {
    const d = new Ink(w, h)
    for (const family of [0, 1, 2]) {
      for (const t of [0, 15, 31, 43, 49, 73, 109, 126, 132, 154]) {
        demoArt(d, app, family, 0, 0, w, h, t)
        // Dim background glow can touch the top edge. Bright foreground
        // pixels from a geode, hat or control badge should never reach it.
        const top = d.c.getImageData(0, 0, w, 1).data
        assert.ok(!top.some((v, i) => i % 4 !== 3 && v > 145), [w, h, family, t].join(' / '))
      }
    }
  }
})

test('Guide films follow the selected controller and do not alter a live round', () => {
  const s = session([0, 1])
  s.arcadeLobby()
  const { app } = s
  for (const k of [K.down, K.a, K.left, K.a, K.a, K.menu]) s.press(k)
  assert.equal(app.mode, 'pause')
  assert.equal(app.run.arc.family, 2)
  const before = structuredClone(app.run.arc)
  app.layouts[0] = 'keys'
  app.layouts[1] = 'standard'
  const d = new Ink(390, 110)
  const film = () => {
    demoArt(d, app, 2, 0, 0, 390, 110, 72)
    return d.c.getImageData(0, 0, 390, 110).data
  }
  const space = film()
  app.guide.open(app, 1)
  const pad = film()
  assert.ok(pad.some((v, i) => v !== space[i]))
  app.guide.seat = 0
  assert.deepEqual(film(), space)
  assert.deepEqual(app.run.arc, before)
  assert.equal(app.hub.book.played, 0)
})
