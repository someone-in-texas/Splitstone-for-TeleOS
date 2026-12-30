import { K } from '../input.ts'
import { wrap } from '../util.ts'
import type { Mechanism } from './logic.ts'
import type { Run } from './run.ts'
import { near, station, job } from './world.ts'
import { adjust } from './junction.ts'
export const desk = 228
export const bins = [89, 192, 295]
export function realMarks(g: Run) {
  const v = g.w.variant + (g.def.stage === 4 ? 2 : 0),
    j = g.w.step
  return [wrap(v + j * 2, 4), wrap(v + j + 3, 4)]
}
export const trueBin = (g: Run) => wrap((g.def.stage === 3 ? 2 : 0) + g.w.step + g.w.variant, 3)
// The cutter prints the fixed marks onto each stone. On the second pass
// the bed folds over its other axis. The two stones never trade places.
export const mirrorAxis = (g: Run) => (g.w.step ? '↑ ↓' : '← →')
export const inspected = (g: Run) => g.w.on[g.w.step] || g.w.glass.away || !!g.w.glass.angle
export function binMarks(g: Run, i: number) {
  const real = realMarks(g),
    k = wrap(i - trueBin(g), 3)
  if (g.def.id === 'carbon.facets') {
    // NW, NE, SE, SW. Each decoy has one unreflected mark.
    const flip = g.w.step ? 3 : 1
    return real.map((n, j) => (k === j + 1 ? n : n ^ flip))
  }
  if (k > 0) real[k - 1] = wrap(real[k - 1] + 1 + (i % 2), 4)
  return real
}
export const quarter = ['NW', 'NE', 'SE', 'SW']
export const ledger: Mechanism = {
  goal(g) {
    const task = !inspected(g)
      ? 'Turn or slide the windows above'
      : g.def.id === 'carbon.facets'
        ? 'Flip each fixed mark  ' + mirrorAxis(g)
        : 'Match the fixed dots below'
    return task + '   ' + g.w.step + '/2'
  },
  act(g, r, f) {
    if (g.w.solved || !(f.press & K.b)) return
    if (!r.lane && near(r, desk, 33) && !station(g.w, 0)) {
      job(r, 'Reader', desk, 136)
      g.fx('job', r)
      return
    }
    if (!r.lane) return
    const index = bins.findIndex((x) => near(r, x, 33))
    if (index === -1) return
    if (!inspected(g)) {
      g.say('Bins locked. Inspect both marks upstairs first.')
      g.fx('no', r)
      return
    }
    if (index !== trueBin(g)) {
      g.fx('no', r)
      g.say(
        g.def.id === 'carbon.facets'
          ? 'One mark still needs a flip  ' + mirrorAxis(g)
          : 'One mark is false.  Turn the windows again.',
      )
      g.w.glass.bad = 80
      return
    }
    g.fx('yes', r, 1, 1)
    g.particles(r, 'star', 6)
    if (++g.w.step === 2) {
      if (g.def.stage === 4) g.chat('diamond.pella')
      else g.chat('invoice.destination')
      g.solve('Both matches confirmed!', 115)
    } else {
      g.w.glass.away = false
      g.w.glass.angle = 0
      g.unpin()
      g.say(
        g.def.id === 'carbon.facets'
          ? 'The bed turns! Flip the next pair top to bottom.'
          : 'A fresh pair of marks appeared.',
        110,
      )
    }
    g.dirty = true
  },
  work(g, r, f) {
    if (f.press & K.b) {
      g.release(r)
      return
    }
    const step = adjust(f.press)
    if (step) {
      g.w.glass.angle = wrap(g.w.glass.angle + step, 3)
      g.fx('tink', r, 2)
    }
    if (f.press & K.roll) g.w.glass.away = !g.w.glass.away
    if (step || f.press & K.roll) {
      g.w.on[g.w.step] = true
      g.dirty = true
    }
  },
  prompt(g, r) {
    if (g.w.solved) return ''
    if (r.job) return '← → Rotate   {roll} Slide   {b} Leave'
    if (!r.lane && near(r, desk, 33)) return '{b} Inspect'
    if (r.lane && bins.some((x) => near(r, x, 33)))
      return inspected(g) ? '{b} Pick this pair' : 'Inspect upstairs'
    return ''
  },
  ping(g, r) {
    const k = bins.findIndex((x) => near(r, x, 60))
    if (r.lane && k >= 0)
      return binMarks(g, k)
        .map((q) => quarter[q])
        .join(' and ')
    if (!inspected(g)) return 'Compare the fixed stamps'
    const marks = realMarks(g)
      .map((q) => quarter[q])
      .join(' and ')
    return g.def.id === 'carbon.facets' ? marks + '   •   Flip each ' + mirrorAxis(g) : marks
  },
  help(g) {
    if (!inspected(g)) return 'Use {b} at the upper desk. Turn with the arrows or slide with {roll}.'
    return 'Try bin ' + 'ABC'[trueBin(g)] + ' on the lower deck.'
  },
  tick(g) {
    if (g.w.glass.bad > 0) g.w.glass.bad--
  },
}
export const parcelX = (i: number) => 58 + 62 * i
export const weights = (g: Run) => (g.w.variant % 2 ? [7, 4, 6, 1, 3, 5] : [2, 5, 4, 3, 7, 1])
export function total(g: Run, i: number) {
  return weights(g).reduce((s, x, k) => s + (g.w.balance.deck[k] === i ? x : 0), 0)
}
export const balance: Mechanism = {
  setup(g) {
    g.w.balance.deck = g.w.variant % 2 ? [0, 1, 0, 1, 1, 0] : [1, 0, 1, 1, 0, 1]
  },
  goal: (g) => 'Equal weight    A ' + total(g, 0) + '  /  B ' + total(g, 1),
  prompt(g, r) {
    const index = g.w.balance.deck.findIndex((i, k) => i === r.lane && near(r, parcelX(k), 26))
    return !g.w.solved && index >= 0 ? '{b} Transfer ' + weights(g)[index] + ' kg' : ''
  },
  act(g, r, f) {
    const q = g.w.balance
    if (!(f.press & K.b) || g.w.solved || q.t) return
    const k = q.deck.findIndex((i, j) => i === r.lane && near(r, parcelX(j), 27))
    if (k < 0) return
    q.moving = k
    q.t = 49
    g.fx('job', r, 1, 1)
  },
  tick(g) {
    const q = g.w.balance
    if (!q.t) return
    if (--q.t === 24) q.deck[q.moving] = 1 - q.deck[q.moving]
    if (q.t === 0) {
      q.moving = -1
      g.dirty = true
      if (total(g, 0) === total(g, 1)) g.solve('Balanced!  The lift can carry both loads.', 114)
      else g.fx('land')
    }
  },
  ping(g, r) {
    return 'Scale ' + 'AB'[r.lane] + '   ' + total(g, r.lane) + ' kg'
  },
}
export const doors = [166, 336]
export const forkChoice: Mechanism = {
  goal: (g) => (g.w.step ? 'Confirm your route at the door' : 'Workshop ←   or   → Sorting floor'),
  prompt(g, r) {
    const i = doors.findIndex((x) => near(r, x, 40))
    if (i === -1) return ''
    return g.w.step === i + 1 ? '{a} Travel    {b} Cancel' : i ? '{b} Diamond floor' : '{b} Graphite works'
  },
  act(g, r, f) {
    if (g.w.solved) return
    const i = doors.findIndex((x) => near(r, x, 40))
    if (i === -1) return
    if (g.w.step === i + 1 && f.press & K.a) {
      g.w.route = i ? 'diamond' : 'graphite'
      g.solve('Route chosen', 24)
      g.go(i ? 'carbon.prism' : 'carbon.soot')
      return
    }
    if (f.press & K.b) {
      g.w.step = g.w.step === i + 1 ? 0 : i + 1
      if (g.w.step)
        g.say(
          i ? 'Pella’s sorter  •  Return chute in the gallery' : 'Nell’s workshop  •  Gallery shutter bypass',
          184,
        )
      else g.clearNotice()
      g.fx('select')
    }
  },
}
// The two workshops teach a 5 by 4 board with a complete blueprint.
// At the interchange the wires are missing. Plan one continuous strip.
const paths = [
  [5, 6, 11, 12, 13, 8, 9],
  [10, 11, 6, 7, 2, 3, 8, 13, 14],
  [5, 0, 1, 6, 11, 16, 17, 12, 7, 8, 13, 14],
  [10, 15, 16, 11, 6, 1, 2, 7, 12, 13, 8, 3, 4],
]
// The remixed board admits two complete traces. Follow either valid
// prefix with the ping and the optional full blueprint, even on reload.
const secondTrace = [10, 15, 16, 11, 12, 13, 8, 7, 6, 1, 2, 3, 4]
export function wiring(g: Run) {
  if (g.def.id !== 'carbon.interchange') return paths[g.def.scene === 'diamond' ? 1 : 0]
  if (!(g.w.variant % 2)) return paths[2]
  return g.w.power.trace[4] === secondTrace[4] ? secondTrace : paths[3]
}
export const mapOnly = (g: Run) =>
  g.def.id === 'carbon.interchange' && !g.opt.assist && g.w.hints < 3 && !g.w.power.circuit
export const workbench = 232
export const motorX = 252
function contact(g: Run, i: number) {
  const q = g.w.power
  q.tested[i] = true
  if (i === 1) {
    q.live = true
    g.fx('yes')
    g.say('Graphite conducts!   Test both samples.', 124)
  } else {
    q.live = false
    g.fx('no')
    g.say('The diamond stays dark.  What about the pencil?', 136)
  }
  if (q.tested.every(Boolean) && q.live && !q.ink) {
    q.ink = true
    q.length = 1
    q.trace[0] = wiring(g)[0]
    g.w.step = 1
    if (g.def.id !== 'carbon.interchange') {
      g.chat('carbon.conducts')
    }
    g.say('Draw the trace upstairs. The other board is the plan.', 184)
  }
  g.dirty = true
}
export function drawTrace(g: Run, press: number) {
  const q = g.w.power,
    path = wiring(g),
    v = q.trace[q.length - 1]
  if (press & K.hit) {
    if (q.length > 1) {
      q.trace[--q.length] = -1
      g.dirty = true
      g.fx('back')
    }
    return
  }
  const dx = press & K.left ? -1 : press & K.right ? 1 : 0,
    dy = press & K.up ? -1 : press & K.down ? 1 : 0
  if (!dx && !dy) return
  if (dx && dy) {
    g.fx('no')
    g.say('One direction at a time. No diagonal lines.', 91)
    return
  }
  const next = v + dx + dy * 5
  if (next < 0 || next >= 20 || Math.abs((next % 5) - (v % 5)) > 1) {
    g.fx('no')
    return
  }
  if (q.length > 1 && next === q.trace[q.length - 2]) {
    q.trace[--q.length] = -1
    g.dirty = true
    g.fx('back')
    return
  }
  if (q.length >= 20 || q.trace.includes(next) || !path.includes(next)) {
    g.fx('no')
    g.say('That contact is insulated. Look at the plan.', 101)
    return
  }
  if (next === path.at(-1) && q.length + 1 !== path.length) {
    g.fx('no')
    g.say('Save the gold contact for last. {hit} undoes a stroke.', 124)
    return
  }
  q.trace[q.length++] = next
  g.fx('tink', undefined, q.length % 4)
  g.dirty = true
  if (q.length === path.length) {
    if (q.trace.slice(0, q.length).every((n, i) => n === path[i])) {
      q.circuit = true
      g.w.step = 2
      g.fx('job', station(g.w, 0), 2, 1)
      g.say(
        g.def.id === 'carbon.interchange'
          ? 'Line connected! Pull the lever below.'
          : 'Click!  Now use the motor lever downstairs.',
        186,
      )
    } else g.say('A missing contact!   {hit} Undo the last stroke.', 152)
  }
}
export const circuit: Mechanism = {
  setup(g) {
    if (g.def.id === 'carbon.interchange') {
      const q = g.w.power
      q.tested = [true, true]
      q.ink = true
      q.length = 1
      q.trace[0] = wiring(g)[0]
      q.live = true
      g.w.step = 1
    }
  },
  goal(g) {
    if (g.w.step === 1 && g.def.id === 'carbon.interchange')
      return 'Visit every contact once   ' + g.w.power.length + '/' + wiring(g).length
    return ['Test both carbon samples', 'Follow the other board’s trace', 'Pull the motor lever below'][
      g.w.step
    ]
  },
  prompt(g, r) {
    if (g.w.solved) return ''
    if (r.job)
      return g.w.step === 2
        ? '{b} Leave'
        : g.w.step === 1
          ? 'Arrows draw   {hit} Undo   {b} Leave'
          : '← → Sample   {a} Test   {b} Leave'
    if (!r.lane && near(r, workbench, 30)) return '{b} Workbench'
    if (r.lane && near(r, motorX, 30)) return '{b} Start motor'
    return ''
  },
  act(g, r, f) {
    if (!(f.press & K.b) || g.w.solved) return
    if (!r.lane && near(r, workbench, 30) && !station(g.w, 0)) {
      job(r, 'Workbench', workbench, 136)
      g.fx('job', r)
    }
    if (r.lane && near(r, motorX, 30)) {
      if (g.w.power.circuit) {
        g.w.flags.push('found.conductor')
        g.solve(
          g.def.id === 'carbon.interchange'
            ? 'Junction powered! The line is clear.'
            : 'Relay live. Separate motor supply engaged!',
          137,
        )
      } else {
        g.say('No signal. The upper board needs a continuous trace.')
        g.fx('no')
      }
    }
  },
  work(g, r, f) {
    if (f.press & K.b) {
      g.release(r)
      return
    }
    if (!g.w.power.ink) {
      if (f.press & 15) {
        g.w.slots[0] = 1 - g.w.slots[0]
        g.fx('move')
      }
      if (f.press & K.a) contact(g, g.w.slots[0])
    } else if (!g.w.power.circuit) drawTrace(g, f.press)
  },
  ping(g) {
    const q = g.w.power,
      k = wiring(g)[q.length]
    if (q.ink && !q.circuit && q.trace.slice(0, q.length).some((n, i) => n !== wiring(g)[i]))
      return 'Back up to the last matching contact'
    return q.circuit
      ? 'Motor ready'
      : q.ink
        ? 'Next contact   ' + 'ABCDE'[k % 5] + (Math.floor(k / 5) + 1)
        : 'Check the carbon samples'
  },
}
