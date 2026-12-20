import { K, streams } from '../src/input.ts'
import { Crew } from '../src/play/crew.ts'
import { initialOptions } from '../src/settings.ts'
import { Court } from '../src/arcade/moon.ts'
import { four } from '../src/util.ts'

export function moonPilot(m, crew, pace = 5, leap = true) {
  const last = four(() => 0)
  return () => {
    const target = m.pods.slice().sort((a, b) => a.eta + a.wait - b.eta - b.wait)
    const hold = four(() => 0),
      people = crew.people.slice()
    for (const b of target) {
      if (!people.length) break
      const dist = (i) => Math.abs(b.landing - m.hands[i].x)
      people.sort((a, d) => dist(a) - dist(d))
      const i = people.shift()
      const h = m.hands[i]
      if (m.frames % pace === 0) {
        const slack = 10 + pace * 1.18
        last[i] = dist(i) < slack ? 0 : b.landing > h.x ? K.right : K.left
        if (last[i] && dist(i) > 130) last[i] |= K.roll
      }
      hold[i] = last[i]
      if (leap && b.eta === 8 && !b.wait) hold[i] |= K.a
    }
    return hold
  }
}
export function moonGame(id, seats = [0], seed = 5, pace = 5, leap = true) {
  const crew = new Crew(),
    opt = initialOptions()
  for (const seat of seats) crew.join(seat)
  const m = new Court(id, seed, false, crew, opt),
    input = moonPilot(m, crew, pace, leap)
  let before = four(() => 0)
  while (!m.finish) {
    const f = input()
    m.tick(streams(f, before), crew, opt)
    m.fx.length = 0
    before = f
  }
  return m
}

import assert from 'node:assert/strict'
export function courtsTour(s) {
  const { app: a, press, tick, mark } = s
  press(K.up)
  press(K.up)
  s.menuMark('moon-lobby')
  press(K.a)
  s.menuMark('moon-choose')
  for (let i = 0; i < 6; i++) {
    press(K.a)
    assert.equal(a.lake.mode, 'rally')
    const m = a.lake.court,
      input = moonPilot(m, a.crew, 7)
    assert.equal(m.id, i)
    while (!m.finish && m.frames < 4600) {
      tick(input())
      if (m.frames === 734 || m.frames === 2252) mark('court-' + i + '-' + m.frames)
    }
    assert.equal(a.lake.mode, 'results')
    assert.ok(m.rings >= 21)
    tick(0, 21)
    mark('score-' + i)
    press(K.b)
    press(K.down)
  }
  press(K.b)
  assert.equal(a.hub.mode, 'lobby')
}
