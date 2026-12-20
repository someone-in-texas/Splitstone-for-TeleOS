import { K } from '../input.ts'
import { wrap, toward, seq } from '../util.ts'
import { slab, job, near, type Body, type World } from './world.ts'
import type { Mechanism } from './logic.ts'
import type { Run } from './run.ts'
import { glyphNames } from './terrain.ts'

const letter = (lane: number) => 'ABCD'[lane]
export const clueFor = (lane: number) => (lane + 1) % 4
const reader = (lane: number) => wrap(lane - 1, 4)
export const latched = (w: World, lane: number) => !w.on[lane] && w.marked[reader(lane)] < 0
export const panels = [95, 153, 211, 269]
export const panelAt = (r: Body) => panels.findIndex((x) => near(r, x, 27))
export const cases: Mechanism = {
  setup({ w }) {
    w.target = w.rocks.map((_r, i) => wrap([2, 3, 1, 0][i] + w.variant * (i + 1), 4))
    w.slots = w.rocks.map((r) => (r.lane + w.variant) % 4)
  },
  right(g, r) {
    return g.w.on[r.lane] ? g.def.length : 298
  },
  goal(g) {
    if (g.w.marked.every((n) => n < 0)) return 'Turn a lens for the next case'
    return 'Knock out the loose panels   ' + g.w.on.filter(Boolean).length + '/4'
  },
  prompt(g, r) {
    const { w } = g,
      i = r.lane
    if (w.solved) return ''
    if (w.on[i] || panelAt(r) < 0) return '{b} Turn lens for ' + letter(clueFor(i))
    if (latched(w, i)) return 'Need lens ' + letter(reader(i)) + '   {b} Turn for ' + letter(clueFor(i))
    return '{hit} Knock   {b} Turn lens'
  },
  act(g, r, f, c) {
    const { w } = g,
      i = r.lane
    if (w.solved) return
    if (f.press & K.b) {
      const to = clueFor(i)
      if (latched(w, to)) {
        g.particles(w.rocks[to], 'star', 5)
        g.say('Case ' + letter(to) + ' unlatched. Strike its matching panel.', 90)
      }
      w.slots[i] = wrap(w.slots[i] + 1, 4)
      w.marked[i] = w.target[to]
      g.fx('tink', r, w.slots[i])
      g.dirty = true
    }
    const n = panelAt(r)
    if (w.on[i] || n < 0 || (!c.slam && !c.hit)) return
    if (latched(w, i)) {
      g.fx('no', r)
      g.say('Turn the lens in case ' + letter(reader(i)) + ' to release these panels.', 110)
      return
    }
    if (n !== w.target[i]) {
      g.fx('no', r)
      g.say('Solid. Check the fixed dot in case ' + letter(reader(i)) + '.', 98)
      return
    }
    w.on[i] = true
    g.dirty = true
    g.fx('thump', r, i, 1)
    g.particles(r, 'star', 11)
    if (w.on.every(Boolean)) g.solve('All four tunnels open!', 180)
    else g.say('Service tunnel ' + letter(i) + ' open.', 69)
  },
  ping(g, r) {
    const i = r.lane,
      n = clueFor(i)
    g.w.ping.to = n
    return (
      'Case ' +
      letter(n) +
      '    •    ' +
      (g.w.marked[i] === -1 ? 'Turn the lens in ' + letter(i) : glyphNames[g.w.marked[i]])
    )
  },
}

// A reversible two-row circuit. Scrambling by legal switch presses guarantees
// that the board can be restored, even when a friend has bypassed a relay.
export const switches = [91, 184, 277]
export const bypass = (w: World) => (w.route === 'diamond' ? 5 : 0)
export const switchAt = (r: Body) => {
  const col = switches.findIndex((x) => near(r, x, 35))
  return col === -1 ? -1 : col + r.lane * 3
}
export function wired(w: World, n: number) {
  const fixed = bypass(w)
  if (n === fixed || n < 0 || n > 5) return 0
  let mask = 1 << n
  if (n % 3 === 1) mask |= 1 << ((n + 3) % 6)
  if (n % 3) mask |= 1 << (n - 1)
  if (n % 3 < 2) mask |= 1 << (n + 1)
  return mask & ~(1 << fixed)
}
export const lit = (w: World, n: number) => !!(w.slots[0] & (1 << n))
export function pathHome(w: World) {
  let best: number[] | undefined
  for (let mask = 0; mask < 64; mask++) {
    if (mask & (1 << bypass(w))) continue
    let lights = w.slots[0]
    const moves = []
    for (let i = 0; i < 6; i++)
      if (mask & (1 << i)) {
        lights ^= wired(w, i)
        moves.push(i)
      }
    if (lights === 63 && (!best || moves.length < best.length)) best = moves
  }
  return best
}
const loc = (n: number) => (n < 3 ? 'upper' : 'lower') + ' ' + ['left', 'middle', 'right'][n % 3]
export const shutters: Mechanism = {
  setup({ w }) {
    const gates = seq(6, (i) => i).filter((i) => i !== bypass(w))
    w.slots[0] = 63
    for (let i = 0; i < 4; i++) w.slots[0] ^= wired(w, gates[(i + w.variant) % gates.length])
  },
  ground(g, lane) {
    return lane
      ? [slab(0, g.def.length), slab(531, 599, 98, 'ledge'), slab(449, 520, 60, 'ledge')]
      : [slab(0, g.def.length)]
  },
  right(g) {
    return g.w.solved ? g.def.length : 338
  },
  goal(g) {
    return 'Light every contact   ' + seq(6, (i) => i).filter((i) => lit(g.w, i)).length + '/6'
  },
  help(g) {
    const n = pathHome(g.w)?.[0]
    return n === undefined
      ? 'The shutters have power!'
      : 'Try the ' + loc(n) + ' switch. Ask again for the next move.'
  },
  prompt(g, r) {
    if (g.w.solved) return ''
    const idx = switchAt(r)
    if (idx < 0) return ''
    if (idx === bypass(g.w)) return idx ? 'Pella’s chute' : 'Nell’s rubbing'
    return '{b} Flip linked lights'
  },
  act(g, r, f, c) {
    const { w } = g,
      n = switchAt(r)
    if (w.solved || !r.ground || n < 0 || (!(f.press & K.b) && !c.slam)) return
    const mask = wired(w, n)
    if (!mask) {
      g.say('This contact is already held for you.')
      return
    }
    w.slots[0] ^= mask
    w.slots[1] = n
    w.delay = 68
    g.dirty = true
    g.fx('spark', r, n % 4, 1)
    g.particles(r, 'star', 4)
    if (w.slots[0] === 63) {
      w.flags.push('found.' + (bypass(w) ? 'return-chute' : 'bypass'))
      g.solve('Both motors running.  Past the shutters!', 185)
    }
  },
  tick(g) {
    if (g.w.delay) g.w.delay--
  },
  ping(g, r) {
    const n = switchAt(r)
    if (n < 0) return 'Find the linked lights'
    return loc(n) + ' switch    •    ' + (n === bypass(g.w) ? 'held' : lit(g.w, n) ? 'on' : 'off')
  },
}

export const rings = [62, 161, 263, 362]
export const ringAt = (r: Body) => rings.findIndex((x) => near(r, x, 29))
export const seated = (w: World, n: number) => w.rocks.find((r) => r.job === 'Resonator ' + (n + 1))
export const tuned = (w: World) => w.rocks.filter((r) => r.job).length
// A fresh warning after every switch, and no rush to sit down once a
// hatch opens. Assists keep the full window through all four dodges.
export const warning = (g: Run) => (g.opt.assist ? 126 : 83 - Math.min(3, g.w.on.filter(Boolean).length) * 10)
const hunting = (r: Body) => !r.job && !r.park && !r.hurt
function chase(g: Run) {
  const { w } = g,
    q = w.sorter
  if (q.after) {
    q.after--
    if (!q.after) {
      q.slot = -1
      q.target = -1
      q.clock = 0
    }
    return
  }
  const active = g.active().filter(hunting)
  if (!active.some((r) => r.id === q.target)) {
    q.clock = 0
    q.slot = -1
    q.target = -1
  }
  if (q.clock > 0) {
    const wait = warning(g)
    // A restored game or an assist change can shorten the current window.
    if (q.clock >= wait) q.clock = 1
    if (++q.clock === wait - 18) g.fx('bell', w.rocks[q.target])
    if (q.clock < wait) return
    const r = w.rocks[q.target],
      i = q.slot
    q.miss = !near(r, q.x, 30)
    q.after = 43
    if (q.miss) {
      w.on[i] = true
      g.dirty = true
      g.fx('spark', r, i, 1)
      g.say('Hatch ' + (i + 1) + ' open.  {b} Seat a rock there.', 106)
    } else {
      g.fx('hurt', r, 0, 1)
      r.face = q.x < 213 ? 1 : -1
      r.vx = r.face * 3.5
      r.vy = -3.5
      r.ground = false
      g.say('Caught!  Move out of the red ring.', 91)
    }
    return
  }
  const first = active.find((r) => ringAt(r) >= 0 && r.ground && !w.on[ringAt(r)])
  const focus = first || active[0]
  if (!focus) return
  q.target = focus.id
  q.x = toward(q.x, first ? rings[ringAt(first)] : focus.x, 4.2)
  if (first && Math.abs(q.x - rings[ringAt(first)]) < 1) {
    q.slot = ringAt(first)
    q.x = rings[q.slot]
    q.clock = 1
    q.miss = false
    g.clearNotice()
    g.fx('job', first)
  }
}
export const melody = ['D', 'A', 'F', 'E', 'D']
export const ringPads = [
  [K.left, '←'],
  [K.up, '↑'],
  [K.down, '↓'],
  [K.right, '→'],
] as const
export const callRing = (w: World) => rings.findIndex((_, n) => seated(w, n)?.id === w.step)
function callHint(w: World) {
  const i = callRing(w)
  return i < 0 ? 'Listen for Pip' : 'Tap ' + ringPads[i][1] + ' for ' + melody[w.step] + ' from any ring.'
}
function answer(g: Run) {
  const { w } = g,
    q = w.sorter,
    t = ++q.finale
  if (t === 43) {
    g.fx('call', undefined, 4, 1)
    g.say('D   A   F   E     •     D!', 72)
  }
  if (t === 87) {
    g.fx('thump', undefined, 1, 1)
    g.particles(w.rocks[1], 'star', 14)
  }
  if (t === 128) {
    w.flags.push('found.pip')
    g.solve('Five stones. One ticket home.', 250)
    g.chat('gallery.question')
  }
  if (t === 217) g.go()
}
export const sorter: Mechanism = {
  holdFormation: true,
  setup({ w }) {
    for (const r of w.rocks) r.x = r.lastX = [110, 207, 310, 400][r.id]
  },
  goal(g) {
    const { w } = g,
      n = tuned(w)
    if (w.sorter.finale) return 'Listen for Pip'
    if (n === 4) return 'Play D A F E   •   Next ' + melody[w.step]
    if (w.sorter.clock && !w.sorter.after) return 'Move clear of the red ring!'
    return 'Lure the claw to an empty ring   ' + n + '/4'
  },
  after() {
    return 'Pip is free!'
  },
  right(g) {
    return g.def.length
  },
  prompt(g, r) {
    const { w } = g,
      q = w.sorter
    if (q.finale) return ''
    if (tuned(w) === 4) {
      const key = r.id === w.step ? '{a}' : ringPads[callRing(w)][1]
      return key + ' Play ' + melody[w.step]
    }
    if (r.job) return '{b} Leave'
    const n = ringAt(r)
    if (n === -1) return ''
    if (w.on[n]) return seated(w, n) ? 'Safe' : '{b} Tune resonator'
    if (q.clock && q.target === r.id && !q.after) return '← Dodge →'
    return 'Attract claw'
  },
  act(g, r, f) {
    const { w } = g,
      n = ringAt(r)
    if (w.sorter.finale || n < 0 || !w.on[n] || seated(w, n) || !r.ground || !(f.press & K.b)) return
    job(r, 'Resonator ' + (n + 1), rings[n])
    g.fx('call', r, r.id, 1)
    g.particles(r, 'note', 9)
    g.dirty = true
    g.clearNotice()
    if (tuned(w) === 4) {
      g.say('Play D A F E. Tap any ring’s arrow or use {a} for your own note.', 200)
      g.unpin()
    }
  },
  work(g, r, f) {
    const { w } = g,
      q = w.sorter
    if (q.finale) return
    if (f.press & K.b) {
      w.step = 0
      g.unpin()
      g.release(r)
      return
    }
    if (tuned(w) !== 4 || w.delay) return
    // Anyone can strike any resonator by direction. A also sounds the
    // player's own note, so teams can answer in turn without swapping.
    const i = ringPads.findIndex(([key]) => f.press & key)
    const singer = i >= 0 ? seated(w, i) : f.press & (K.a | K.hit) ? r : undefined
    if (!singer) return
    if (singer.id !== w.step) {
      g.fx('no', singer)
      g.say(callHint(w), 113)
      return
    }
    g.clearNotice()
    g.fx('call', singer, w.step, 1)
    g.particles(singer, 'note', 8)
    g.unpin()
    w.step++
    w.delay = 8
    g.dirty = true
    if (w.step === 4) q.finale = 1
  },
  tick(g) {
    if (g.w.delay) g.w.delay--
    if (g.w.sorter.finale) answer(g)
    else chase(g)
  },
  ping(g, r) {
    if (tuned(g.w) === 4) return callHint(g.w)
    const n = ringAt(r)
    return n === -1
      ? 'Look for a dark ring'
      : 'Ring ' + (n + 1) + '    •    ' + (r.job ? 'Ready' : g.w.on[n] ? 'Hatch open' : 'Dodge here')
  },
  help(g) {
    if (tuned(g.w) === 4) return callHint(g.w)
    return g.w.on.some((open, i) => open && !seated(g.w, i))
      ? 'Return to an open hatch. Use {b} to seat a rock, then choose a free rock.'
      : 'Stand on a dark ring. When it turns red, move clear until the claw lands.'
  },
}
export const rideLength = 738
export const homeward: Mechanism = {
  drive(g) {
    const t = g.w.t
    if (t === 4 || t === rideLength - 52) g.fx('whistle')
    if (t === 237) g.fx('roll')
    if (t === 374) g.fx('catch', undefined, 4, 1)
    if (t >= rideLength) {
      g.solve('The river at last.', 0)
      g.go()
    }
  },
}
export const encore: Mechanism = {
  holdFormation: true,
  setup({ w }) {
    for (const r of w.rocks) r.x = r.lastX = 68 + 66 * r.id
    w.river.pip = 345
  },
  goal(g) {
    const { w } = g
    return w.step < 4
      ? 'Tap ' + melody[w.step] + ' with ' + g.party[w.step].name
      : w.step === 4
        ? 'One more note...'
        : 'Where did that come from?'
  },
  after() {
    return 'The Fifth Note    •    The end'
  },
  prompt({ w, crew }, r) {
    if (w.solved) return '{b} Credits'
    if (w.step >= 4) return ''
    if (w.step === r.id) return '{b} Tap ' + melody[r.id]
    return crew.owner(w.step) < 0 ? '{next} Switch' : ''
  },
  act(g, r, f, c) {
    const { w } = g
    if (w.solved) {
      if (f.press & K.b) g.go()
      return
    }
    if (w.step >= 4 || (!(f.press & K.b) && !c.slam && !c.hit)) return
    g.fx('call', r, r.id, 1)
    g.particles(r, 'note', 9)
    if (r.id === w.step) {
      w.step++
      w.river.knocks = w.step
      w.delay = 0
      g.dirty = true
      g.clearNotice()
    }
  },
  tick(g) {
    const { w } = g
    if (w.step < 4 || w.solved) return
    const t = ++w.delay
    if (t === 103) {
      g.fx('call', undefined, 4, 1)
      w.river.knocks = 5
      w.step = 5
    }
    if (t === 164) {
      g.chat('encore.rest')
    }
    if ([211, 231, 245, 270, 301, 322].includes(t)) {
      g.fx('thump', undefined, 0, t === 301 ? 1 : 0)
      w.river.call = t
    }
    if (t === 360) {
      g.chat('encore.knocks')
      g.solve('Home.  For now.', 100)
    }
  },
}
