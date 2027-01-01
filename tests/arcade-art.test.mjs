import test from 'node:test'
import assert from 'node:assert/strict'
import '../tools/canvas.mjs'
import { Ink, colors, GOLD } from '../src/art/ink.ts'
import { basaltScene, carrySpot, deliveryFront } from '../src/art/arcade.ts'
import { ledge } from '../src/arcade/climb.ts'
import { held } from '../src/arcade/delivery.ts'
import { Rule } from '../src/arcade/rules.ts'
import { frame, layout } from '../src/ui/camera.ts'
import { GameView } from '../src/ui/game.ts'
import { arcade } from './arc-pilot.mjs'
import { start } from './pilot.mjs'
import { K } from '../src/input.ts'
import { demoArt } from '../src/ui/arcade.ts'
import { session } from './session.mjs'

function geodePixels(d, x, y, color) {
  const sample = Buffer.from(d.c.getImageData(Math.round(x) - 9, Math.round(y) - 9, 19, 19).data)
  const rgb = parseInt(colors[color].slice(1) + 'ff', 16)
  let total = 0
  for (let i = 0; i < sample.length; i += 4) if (sample.readUInt32BE(i) === rgb) total++
  return total
}
test('A catch attaches to the live hand immediately and stays visible throughout assisted split-screen jumps', () => {
  for (const seats of [
    [0, 1],
    [0, 1, 2],
    [0, 1, 2, 3],
  ])
    for (const twist of [Rule.classic, Rule.air]) {
      const p = arcade(0, seats, 3, false, twist)
      const { g } = p,
        r = p.r()
      g.party[0].look = { ...g.party[0].look, shape: 7, hat: 25 }
      g.opt.assist = 2
      p.until(() => held(g, r))
      const load = held(g, r)
      const d = new Ink(640, 360),
        pane = layout(g)[0]
      const hand = carrySpot(g, r)
      assert.ok(Math.abs(hand.x - r.x) >= 27)
      const snapshot = structuredClone(load)
      deliveryFront(d, g, r.lane, g.w.t)
      assert.ok(geodePixels(d, hand.x, hand.y, load.color) > 55)
      assert.deepEqual(load, snapshot)
      const view = new GameView()
      let camera
      for (let i = 0; i < 76; i++) {
        p.tick(K.a)
        camera = frame(g, pane, camera)
        const { x, y } = carrySpot(g, r)
        assert.ok(y - camera.y >= 42 && y - camera.y < pane.h - 11)
        if (i % 5 === 0) {
          view.render(d, g)
          // Even allowing for camera smoothing, the core is still visible.
          assert.ok(
            geodePixels(d, x - camera.x, y - camera.y, load.color) > 45,
            [seats, twist, i].join(' / '),
          )
        }
      }
      assert.ok(r.ground)
    }
})

test('A geode switches hands beside a wall or another courier, with room for both loads', () => {
  const { g } = arcade(0, [0, 1, 2, 3])
  const [a, , b] = g.w.rocks
  g.arc.loads = [{ held: a.id }, { held: b.id }]
  a.x = 15
  a.face = -1
  assert.ok(carrySpot(g, a).x > a.x)
  a.x = 110
  b.x = 165
  a.face = 1
  b.face = -1
  assert.ok(carrySpot(g, a).x < a.x)
  assert.ok(carrySpot(g, b).x > b.x)
  b.x = g.def.length - 15
  b.face = 1
  assert.ok(carrySpot(g, b).x < b.x)
})

test('A delivery at either wall keeps its chute arrow inside the deck', () => {
  const { g, r } = arcade(0, [0, 1, 2, 3], 3, true, Rule.chain)
  const d = new Ink(g.def.length, 180)
  g.w.rocks[2].x = 160
  g.arc.loads = [{ held: r().id, lane: r().lane, id: 1, color: 0 }]
  for (const face of [-1, 1]) {
    r().face = face
    r().x = face < 0 ? 41 : g.def.length - 41
    const { x, y } = carrySpot(g, r())
    assert.equal(x, face < 0 ? 13 : g.def.length - 13)
    d.clear()
    deliveryFront(d, g, r().lane, 0)
    const arrow = Buffer.from(d.c.getImageData(x - face * 11 - 4, y - 13, 9, 10).data)
    assert.ok(arrow.includes(Buffer.from(GOLD.slice(1) + 'ff', 'hex')))
  }
})

test('A parcel lifted above a crowded hand stays below the split border and clear of the name', () => {
  const seats = [0, 1, 2, 3]
  for (const p of [start('river.sluice', seats), arcade(0, seats, 3, true, Rule.air)]) {
    const { g } = p,
      [, r, , buddy] = g.w.rocks
    g.opt.assist = 2
    g.opt.large = true
    for (const q of g.party) q.look = { ...q.look, shape: 7, hat: 25 }
    r.x = 15
    r.face = -1
    buddy.x = 61
    if (g.arc) {
      g.arc.wait = 400
      g.arc.loads = [{ color: 0, held: r.id, x: r.x, y: 81, lane: r.lane, pipe: 0, id: 1 }]
    } else Object.assign(g.w.parcel, { holder: r.id, lane: r.lane, t: 90, shape: 0 })
    g.say('New cart positions! Match the symbols.')
    p.tick([0, K.a, 0, K.a], g.arc ? 32 : 24)
    const spot = carrySpot(g, r)
    assert.equal(spot.x, r.x)
    const d = new Ink(640, 360)
    new GameView().render(d, g)
    for (const pane of layout(g).filter((p) => g.w.rocks[p.id].lane === r.lane)) {
      const cam = frame(g, pane)
      assert.ok(Math.round(spot.y) - cam.y >= (pane.y ? 33 : 22))
      assert.ok(geodePixels(d, pane.x + spot.x - cam.x, pane.y + spot.y - cam.y, 0) > 60)
    }
  }
})

test('Arcade notices and spare portraits never obscure the split-screen clock or score', () => {
  const d = new Ink(640, 360)
  for (const seats of [
    [0, 1],
    [0, 1, 2],
    [0, 1, 2, 3],
  ]) {
    const { g } = arcade(0, seats)
    g.opt.large = true
    g.arc.remaining = 505
    g.arc.score = 54230
    g.arc.flash = 12
    g.arc.lastBy = 1
    g.arc.lastPoints = 125
    const score = () => {
      new GameView().render(d, g)
      return Buffer.from(d.c.getImageData(30, 169, 300, 22).data)
    }
    g.say('Cart swap!  Check the flags.')
    const before = score()
    g.say('New cart positions! Match the symbols.')
    assert.ok(before.equals(score()))
    if (seats.length === 2) {
      g.clearNotice()
      assert.ok(before.equals(score()))
    }
  }
})

test('Basalt hints clear a teammate still on the step below the camera', (t) => {
  const { g } = arcade(3, [0, 1, 2, 3])
  g.arc.rise = [24, 24]
  g.arc.foam = [160, 160]
  const r = g.w.rocks[2]
  Object.assign(r, { x: 215, y: 136, ground: true })
  assert.ok(g.prompt(r))
  const pane = layout(g)[2],
    cam = frame(g, pane)
  const paint = () => {
    const d = new Ink(640, 360)
    new GameView().render(d, g)
    const x = pane.x + r.x - cam.x,
      y = pane.y + r.y - cam.y
    return {
      face: Buffer.from(d.c.getImageData(x - 15, y - 26, 30, 26).data),
      hints: Buffer.from(d.c.getImageData(pane.x, pane.y + 139, pane.w, 18).data),
    }
  }
  const shown = paint()
  t.mock.method(g, 'prompt', () => '')
  const hidden = paint()
  assert.ok(shown.face.equals(hidden.face))
  assert.ok(!shown.hints.equals(hidden.hints))
})

test('Resting foam still leaves the moving Basalt target at its physical landing point', () => {
  const { g } = arcade(5, [0, 1], 0, false, Rule.shuffle)
  g.arc.foam[0] = 168
  const d = new Ink(320, 180)
  for (const time of [18, 74, 135]) {
    g.w.t = time
    d.c.clearRect(0, 0, 320, 180)
    basaltScene(d, g, 0, 0)
    const p = ledge(g.arc, 0, 1, time)
    const x = Math.round(p.x),
      y = p.y
    const sample = (dx) => d.c.getImageData(x + dx, y, 1, 1).data[0]
    assert.equal(sample(-p.half + 1), 255)
    assert.equal(sample(p.half - 2), 255)
  }
})

test('Two Moonball catch calls stay off the court, even with both players on the same shore', () => {
  const s = session([0, 1, 2, 3])
  s.arcadeLobby()
  const { app } = s
  app.lake.index = 4
  app.lake.start(app)
  s.tick(0, 5)
  const m = app.lake.court,
    d = new Ink(640, 360)
  const draw = () => {
    app.render(d)
    const area = (...rect) => Buffer.from(d.c.getImageData(...rect).data)
    return [area(0, 0, 640, 301), area(0, 301, 114, 27), area(526, 301, 114, 27)]
  }
  m.events = [0, 3].map((hue) => ({ kind: 'catch', hue, x: 73 + hue * 11, y: 237, age: 19, value: '' }))
  for (const reduced of [false, true]) {
    app.opt.reduceMotion = reduced
    for (const e of m.events) e.value = ''
    const before = draw()
    m.events[0].value = 'High!'
    m.events[1].value = 'Relay!'
    const after = draw()
    assert.ok(before[0].equals(after[0]))
    assert.ok(!before[1].equals(after[1]))
    assert.ok(!before[2].equals(after[2]))
  }
})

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
