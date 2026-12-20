import test from 'node:test'
import assert from 'node:assert/strict'
import '../tools/canvas.mjs'
import { Ink, GOLD, IVORY, colors } from '../src/art/ink.ts'
import { GameView } from '../src/ui/game.ts'
import { start } from './pilot.mjs'

function sample(g, x, y, w, h) {
  const d = new Ink(1280, 720)
  d.c.scale(2, 2)
  new GameView().render(d, g)
  return Buffer.from(d.c.getImageData(x * 2, y * 2, w * 2, h * 2).data)
}

function count(pixels, color) {
  const rgba = parseInt(color.slice(1) + 'ff', 16)
  let visible = 0
  for (let i = 0; i < pixels.length; i += 4) if (pixels.readUInt32BE(i) === rgba) visible++
  return visible
}

test('Controller badges leave the actual weights, inspection marks, trace and echo symbols readable', () => {
  for (const [id, x] of [
    ['invoice.scales', 58],
    ['invoice.copies', 89],
    ['invoice.double', 111],
    ['carbon.interchange', 64],
    ['night.echo', 191],
  ]) {
    const p = start(id, [0, 1, 2, 3])
    const { g } = p
    p.select(1)
    p.go(x)
    p.tick(0, 60)
    // The first 320 pixels of lane B contain the clue. Compare the
    // same live pixels in four-player and solo overview, without a
    // second controller label. Do not depend on the board's palette.
    const clue = () => sample(g, 320 + x - 9, 63, 18, 22)
    const staffed = clue()
    for (const seat of [1, 2, 3]) g.crew.leave(seat)
    g.crew.overview = true
    assert.ok(staffed.equals(clue()), id)
  }
})

test('Large and ordinary hints leave the action buttons intact at each split size', () => {
  for (const n of [1, 2, 3, 4]) {
    const { g } = start('night.echo', [0, 1, 2, 3].slice(0, n))
    assert.ok(g.prompt(g.lead()))
    const buttons = () => sample(g, 5, n === 1 ? 296 : 151, 151, n === 1 ? 15 : 13)
    for (const large of [false, true]) {
      g.opt.large = large
      g.clearNotice()
      const before = buttons()
      g.say(g.def.hints.at(-1))
      assert.ok(before.equals(buttons()), n + 'P, large=' + large)
    }
  }
})

test('A pinned clue and the compass leave the lower rail height clear', () => {
  const { g } = start('carbon.midnight', [0, 1, 2, 3])
  g.opt.large = true
  const exit = () => count(sample(g, 197, 221, 81, 16), GOLD)
  const before = exit()
  assert.ok(before > 0)
  g.pin(0, 0)
  assert.equal(exit(), before)
  g.say(g.def.hints.at(-1))
  assert.equal(exit(), before)
})

test('The local number on the lower signal board stays legible under a large hint', () => {
  const { g } = start('night.first', [0, 1, 2, 3])
  g.opt.large = true
  const title = () => count(sample(g, 23, 208, 43, 16), IVORY)
  const before = title()
  assert.ok(before > 0)
  g.say(g.def.hints.at(-1))
  assert.equal(title(), before)
})

test('Long names and a large hint leave the pier, stamp and bell instructions on the lower board intact', () => {
  for (const [id, x, y, w, h, color] of [
    ['karst.bends', 45, 208, 14, 16, GOLD],
    ['karst.door', 44, 208, 46, 16, colors[0]],
    ['spring.bells', 132, 206, 107, 13, GOLD],
  ]) {
    const p = start(id, [0, 1, 2, 3])
    p.talk()
    const { g } = p
    const caption = () => count(sample(g, x, y, w, h), color)
    const before = caption()
    assert.ok(before > 0, id)
    for (const who of g.party) who.name = 'WWWWWWWWWWWW'
    g.opt.large = true
    g.say(g.def.hints.at(-1))
    assert.equal(caption(), before, id)
  }
})
