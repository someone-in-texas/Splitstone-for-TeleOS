import assert from 'node:assert/strict'
import { Crew } from '../src/play/crew.ts'
import { Run } from '../src/play/run.ts'
import { findRoom } from '../src/play/levels.ts'
import { K, streams } from '../src/input.ts'
import { initialOptions } from '../src/settings.ts'
import { defaults, names } from '../src/looks.ts'
import { four } from '../src/util.ts'
export { K }
export const roster = () => four((id) => ({ id, name: names[id], look: defaults[id], perks: [] }))
export function start(id, players = [0], snapshot, variant = 0) {
  const crew = new Crew()
  for (const seat of players) crew.join(seat)
  const game = new Run(findRoom(id), crew, roster(), initialOptions(), snapshot, variant)
  return drive(game)
}
export function drive(g, onTick) {
  let last = [],
    seat = g.crew.first
  const r = () => g.w.rocks[g.crew.seats[seat]]
  const desc = () =>
    JSON.stringify({
      id: g.w.id,
      time: g.w.t,
      step: g.w.step,
      solved: g.w.solved,
      r: r(),
      prompt: g.prompt(r()),
      dialogue: g.w.dialogue[0],
      notice: g.notice,
    })
  function tick(input = 0, n = 1) {
    for (let i = 0; i < n; i++) {
      const held = Array.isArray(input) ? input : four((j) => (seat === j ? input : 0))
      if (onTick) onTick(held)
      else g.tick(streams(held, last))
      last = held
      g.fxQueue.length = 0
    }
  }
  function press(input) {
    tick(input)
    tick()
  }
  function until(when, held = 0, limit = 500) {
    let n = 0
    while (!when() && n++ < limit) tick(typeof held === 'function' ? held() : held)
    assert.ok(when(), 'No progress: ' + desc())
  }
  function select(id) {
    const i = g.crew.owner(id)
    if (i !== -1) {
      seat = i
      return
    }
    for (let j = 0; j < 4 && r().id !== id; j++) press(K.next)
    assert.equal(r().id, id)
  }
  function go(x) {
    const dir = r().x < x ? 1 : -1
    until(() => dir * (x - r().x) < 5, dir === 1 ? K.right : K.left)
    tick(0, 7)
  }
  function jump(held = 0) {
    tick(K.a | held, 8)
    until(() => r().ground, K.a | held)
  }
  function talk() {
    for (let i = 0; i < 32 && g.w.dialogue.length; i++) press(four((j) => (j === g.crew.first ? K.a : 0)))
    assert.ok(!g.w.dialogue.length, desc())
  }
  return { g, r, tick, press, until, go, jump, select, talk, desc, setSeat: (i) => (seat = i) }
}
