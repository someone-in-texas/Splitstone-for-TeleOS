import { wrap } from '../util.ts'
import type { Run } from './run.ts'
import type { Mechanism } from './logic.ts'
import { glyphNames } from './terrain.ts'
import { near } from './world.ts'

export const bells = [66, 160, 254]
const duets: Record<number, number[]> = {
  7: [2, 0, 1, 2, 0, 1],
  8: [0, 2, 2, 1, 1, 0, 2, 1],
  9: [1, 2, 0, 1, 2, 0],
}
export const flightTicks = 36
export const rainLength = (stage: number) => duets[stage].length
export const dropX = (t: number, stage: number, pair: number) => {
  // A triangular sweep keeps the middle bell as fair as the edges.
  const span = stage === 7 ? 127 : stage === 8 ? 105 : 89
  const s = wrap(t + pair * 79, 2 * span) / span
  return 40 + 240 * (1 - Math.abs(1 - s))
}
export function shower({ w, def, opt }: Run, pair: number) {
  const count = w.slots[pair],
    flight = w.slots[pair + 2]
  const phrase = duets[def.stage],
    goal = phrase.length
  const from = pair * 2 + ((count + w.variant) % 2)
  const to = from % 2 === 0 ? from + 1 : from - 1
  const mark = wrap(phrase[(count + pair) % goal] + pair + w.variant, 3)
  const x = dropX(w.t, def.stage, pair)
  // After a couple of misses, let the same drop ring farther from
  // the center. A correct answer restores the stage's normal window.
  const reach = 27 - (def.stage - 7) * 4 + opt.assist * 9 + w.target[pair] * 5
  const ready = Math.abs(x - bells[mark]) <= reach
  return { from, to, mark, x, count, flight, goal, ready, done: count === goal, reach }
}
export const rain: Mechanism = {
  goal(g) {
    const { w, def } = g,
      n = rainLength(def.stage)
    return def.lanes === 2
      ? def.goal + '   ' + w.slots[0] + '/' + n
      : 'A + B   ' + w.slots[0] + '/' + n + '       C + D   ' + w.slots[1] + '/' + n
  },
  prompt(g, r) {
    if (g.w.solved) return ''
    const q = shower(g, Math.floor(r.lane / 2))
    if (q.done) return 'Duet complete'
    if (q.flight) return ''
    if (r.lane === q.to) return 'Tell ' + 'ABCD'[q.from] + '   ' + glyphNames[q.mark]
    const n = bells.findIndex((x) => near(r, x, 26))
    return n < 0 ? 'Find the bell' : '{hit} Ring ' + glyphNames[n]
  },
  act(g, r, _f, c) {
    if (g.w.solved || !c.hit) return
    const { w } = g,
      pair = Math.floor(r.lane / 2)
    const q = shower(g, pair)
    if (q.done || q.flight || q.from !== r.lane) return
    if (!near(r, bells[q.mark], 26)) {
      g.fx('no', r)
      g.say('Read the bright symbol at ' + 'ABCD'[q.to] + '.', 78)
      return
    }
    if (!q.ready) {
      w.target[pair] = Math.min(3, w.target[pair] + 1)
      g.say(
        [
          'Strike as the drop passes overhead.',
          'Right bell! Tap {hit} when the drop lines up.',
          'Wait for the drop above you, then tap {hit}.',
        ],
        79,
      )
      g.fx('no', r)
      return
    }
    w.slots[pair]++
    w.slots[pair + 2] = flightTicks
    w.target[pair] = 0
    g.fx('call', r, q.count % 5, 1)
    g.particles(r, 'note', 9)
    g.clearNotice()
    g.dirty = true
    g.pin(r.id, 0)
    w.ping.time = flightTicks
  },
  tick(g) {
    const { w, def } = g
    if (w.solved) return
    for (let pair = 0; pair < def.lanes / 2; pair++) {
      if (w.slots[pair + 2] && !--w.slots[pair + 2]) {
        // A second pair may be in flight at the same time.
        if (Math.floor(w.ping.from / 2) === pair && !w.ping.symbol) g.unpin()
        g.fx('splash')
        if (w.slots[pair] === rainLength(def.stage)) g.fx('bell', undefined, 4)
      }
    }
    if (
      w.slots[0] === rainLength(def.stage) &&
      (def.lanes === 2 || w.slots[1] === rainLength(def.stage)) &&
      !w.slots[2] &&
      !w.slots[3]
    )
      g.solve(
        ['Every bell ringing!', 'The ink is flowing!', 'Both duets complete!'][def.stage - 7],
        def.lanes === 4 ? 225 : 145,
      )
  },
  help(g) {
    let q = shower(g, 0)
    if (q.done && g.def.lanes === 4) q = shower(g, 1)
    return (
      'At ' + 'ABCD'[q.from] + ', stand beneath ' + glyphNames[q.mark] + '. Use {hit} as the drop passes.'
    )
  },
  ping(g, r) {
    const q = shower(g, Math.floor(r.lane / 2))
    g.w.ping.to = r.lane === q.from ? q.to : q.from
    if (q.done) return 'Duet complete!'
    if (q.flight) return 'Passing to ' + 'ABCD'[q.from]
    return 'Strike ' + glyphNames[q.mark] + ' at ' + 'ABCD'[q.from]
  },
}
