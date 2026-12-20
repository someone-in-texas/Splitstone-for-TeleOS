import test from 'node:test'
import assert from 'node:assert/strict'
import { K, start } from './pilot.mjs'
import { session } from './session.mjs'
import { frame, layout } from '../src/ui/camera.ts'
import { freezeRoom } from '../src/saves.ts'

const crewSizes = [[3], [0, 2], [0, 1, 3], [0, 1, 2, 3]]
function inspect(g, cams = []) {
  if (g.logic.drive) return []
  return layout(g).map((p, i) => {
    const camera = frame(g, p, cams[i])
    for (const r of p.shared ? g.w.rocks : [g.w.rocks[p.id]]) {
      const x = r.x - camera.x,
        y = r.y - camera.y
      const bounds = [p.w / p.s, p.h / p.s]
      if (x < 14 || x > bounds[0] - 14 || (r.ground && (y < 29 || y > bounds[1] + 1))) {
        assert.fail(
          JSON.stringify({ room: g.def.id, people: g.crew.people, id: r.id, t: g.w.t, p, x, y, bounds }),
        )
      }
    }
    return camera
  })
}
for (const players of crewSizes) {
  test('Leaving a case while three others are closed • ' + players.length + 'P', () => {
    const p = start('gallery.cases', players)
    p.select(3)
    p.press(K.b)
    p.select(0)
    p.go(211)
    p.press(K.hit)
    assert.deepEqual(p.g.w.on, [true, false, false, false])
    let cams = []
    for (let i = 0; i < 130; i++) {
      p.tick(K.right)
      cams = inspect(p.g, cams)
    }
    assert.ok(p.r().x > 400)
    p.press(K.view)
    inspect(p.g)
    const restored = start(p.g.def.id, players, freezeRoom(p.g.w))
    inspect(restored.g)
    restored.select(0)
    restored.tick(K.left, 140)
    assert.ok(restored.r().x < 160)
  })
  test('Every pane keeps its own rock on screen through a full expedition • ' + players.length + 'P', () => {
    const s = session(players)
    let cams = [],
      room = ''
    const tick = s.app.tick.bind(s.app)
    s.app.tick = (pads) => {
      tick(pads)
      const g = s.app.run
      if (!g) return
      if (room !== g.def.id) {
        room = g.def.id
        cams = []
      }
      cams = inspect(g, cams)
    }
    s.campaign(players.length % 2 ? 'diamond' : 'graphite', '', true)
    s.chapter2()
  })
}
test('A dispersed party reloads directly into a split, even during paused dialogue', () => {
  const q = start('night.platform', [0, 1])
  q.g.w.rocks[0].x = 512
  q.g.chat('night.station')
  const p = start(q.g.def.id, [0, 1], freezeRoom(q.g.w))
  p.tick(0, 3)
  assert.equal(layout(p.g).length, 2)
  inspect(p.g)
})
