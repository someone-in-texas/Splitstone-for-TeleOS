import assert from 'node:assert/strict'
import { K } from '../src/input.ts'
import { arrival, roundTicks, lines } from '../src/arcade/dash.ts'
import { four } from '../src/util.ts'
export const gestures = [K.a, K.roll, K.hit]
export function dashInput(m, crew, lead = 11) {
  return four((seat) => {
    const i = crew.seats[seat]
    if (i === -1) return 0
    const s = m.upcoming(i)
    if (!s || s.queued[i]) return 0
    return arrival(s, i) - m.ticks === lead ? gestures[s.kind] : 0
  })
}
export function trainsTour(s) {
  const { app: a, tick, press, mark } = s
  for (let n = 0; n < 3; n++) press(K.up)
  s.menuMark('train-lobby')
  press(K.a)
  s.menuMark('train-choose')
  for (const id of lines.keys()) {
    if (id) press(K.down)
    press(K.a)
    assert.equal(a.mode, 'dash')
    assert.equal(a.dash.mode, 'rally')
    const m = a.dash.court
    assert.equal(m.id, id)
    while (!m.finish && m.clock < roundTicks + 5) {
      tick(dashInput(m, a.crew))
      if (m.clock === 137 || m.clock === 265 || m.clock === 1473) mark('train-' + id + '-' + m.clock)
    }
    assert.equal(a.dash.mode, 'results')
    assert.equal(m.perfect, m.total * a.crew.count)
    assert.equal(m.longest, m.total)
    assert.equal(m.medal, 3)
    tick(0, 22)
    mark('train-results-' + id)
    press(K.b)
  }
  press(K.b)
  assert.equal(a.hub.mode, 'lobby')
}
