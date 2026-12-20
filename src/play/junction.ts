import { K } from '../input.ts'
import { seeded, wrap } from '../util.ts'
import { job, near, slab, station } from './world.ts'
import type { Mechanism } from './logic.ts'
import type { World } from './world.ts'
import type { Run } from './run.ts'
export const branches = ['Hoist', 'Wash house', 'Cutting room', 'Loading bay']
export const heightNames = ['LOW', 'MID', 'HIGH']
export const adjust = (press: number) => (press & (K.up | K.right) ? 1 : press & (K.down | K.left) ? -1 : 0)
export const selector = (w: World, i: number) => (w.variant ? [176, 212, 238, 196][(i + w.variant) % 4] : 202)
export const stationRise = (w: World, i: number) =>
  w.variant ? [-16, -28, -10, -22][(i + w.variant) % 4] : 0
export const socket = (w: World, i: number) =>
  'ABCD'[wrap(i - 1, 4)] + ' in  /  ' + heightNames[w.target[wrap(i - 1, 4)]]
export const firstFault = (w: World) => w.slots.findIndex((v, i) => v !== w.target[i] || !station(w, i))
export const testTicks = 49
function send(g: Run) {
  const { w } = g
  if (w.track.time || w.solved || w.track.locked) return
  const fault = firstFault(w)
  w.track.fault = fault
  w.track.time = 1
  w.track.glow = 0
  g.fx('bell')
  g.clearNotice()
}
function trolley(g: Run) {
  const { w } = g,
    q = w.track
  if (q.glow) q.glow--
  if (!q.time) return
  if (q.time < 0) {
    if (++q.time === 0) {
      w.track.glow = 167
      g.dirty = true
    }
    return
  }
  const tick = q.time++
  if (tick % testTicks === 1 && tick < testTicks * 4) {
    const i = Math.floor(tick / testTicks)
    g.fx(
      'call',
      w.rocks.find((r) => r.lane === i),
      i,
      1,
    )
  }
  if (q.fault >= 0 && tick >= (1 + q.fault) * testTicks - 5) {
    const a = q.fault,
      b = (a + 1) % 4
    q.glow = 186
    g.fx('no')
    g.say('Gap at ' + 'ABCD'[a] + ' → ' + 'ABCD'[b] + '.  Check the socket in ' + branches[b] + '.', 178)
    w.ping = { from: a, to: b, time: 182, symbol: 0, note: 'Gap' }
    q.time = -Math.round(tick * 0.52)
    return
  }
  if (tick === 4 * testTicks + 20) {
    g.fx('answer', undefined, 4)
    g.say('D   A   F   E  ...  D!     Pip heard us!', 118)
  }
  if (tick > 4 * testTicks + 87) {
    q.locked = true
    q.time = 0
    g.solve('Rails locked!    Catch the downhill car.', 195)
  }
}
export const junction: Mechanism = {
  setup(g) {
    const w = g.w
    const rand = seeded(w.variant * 45689 + 1529)
    w.target = w.variant ? w.rocks.map(() => Math.floor(rand(3))) : [1, 2, 0, 0]
    w.slots.fill(1)
  },
  ground(g, i) {
    const { w } = g,
      x = selector(w, i)
    if (!w.variant) return [slab(0, g.def.length)]
    const rise = stationRise(w, i)
    return [slab(0, x - 90), slab(x - 90, x - 38, 136, 'slope', rise), slab(x - 38, g.def.length, 136 + rise)]
  },
  goal(g) {
    if (g.w.track.time) return 'Testing the clockwise loop'
    const n = g.w.rocks.filter((r) => r.job).length
    return n < 4 ? 'Brace all four selectors   ' + n + '/4' : 'Match A → B → C → D → A'
  },
  prompt(g, r) {
    const w = g.w
    if (w.solved || w.track.time) return ''
    if (r.job) return '↑↓ Rail   {a} Test   {b} Leave'
    if (near(r, selector(w, r.lane), 30)) return '{b} Brace selector'
    return ''
  },
  act(g, r, f) {
    if (!g.w.solved && !g.w.track.time && near(r, selector(g.w, r.lane), 30) && r.ground && f.press & K.b) {
      job(r, 'Selector', selector(g.w, r.lane))
      g.fx('job', r, 0, 1)
      g.dirty = true
      if (!g.w.flags.includes('rail.first')) {
        g.w.flags.push('rail.first')
        g.say('Your rail ends at the next branch.  {ping} Pin its clue.', 162)
      }
    }
  },
  work(g, r, f) {
    if (g.w.track.time) return
    if (f.press & K.b) {
      g.w.slots[r.lane] = 1
      g.release(r)
      return
    }
    const step = adjust(f.press)
    if (step) {
      g.w.slots[r.lane] = wrap(g.w.slots[r.lane] + step, 3)
      g.fx('tink', r, g.w.slots[r.lane])
      g.dirty = true
    }
    if (f.press & (K.a | K.hit)) send(g)
  },
  ping(g, r) {
    g.w.ping.to = wrap(r.lane - 1, 4)
    return branches[r.lane] + '  •  ' + socket(g.w, r.lane)
  },
  tick: trolley,
}

const shift = [1, 5, -1, -5]
export const imageDot = (w: World) => w.glass.ink + shift[w.glass.angle]
export const candidates = (w: World) =>
  [w.glass.ink, w.glass.ink + shift[w.variant % 4]].sort((a, b) => a - b)
export const lensX = 206
export const lens: Mechanism = {
  setup({ w }) {
    const v = w.variant
    w.glass.ink = v ? 6 + (v % 3) + 5 * (Math.floor(v / 3) % 3) : 12
    w.glass.angle = v % 4
    w.glass.star = w.glass.ink + shift[(v + 3) % 4]
    w.glass.stamp = candidates(w).indexOf(w.glass.ink) === 0 ? 1 : 0
  },
  goal: (g) => (g.w.step ? 'Turn the moving dot onto the star' : 'Stamp the fixed dot downstairs'),
  prompt({ w }, r) {
    if (w.solved) return ''
    if (r.job) {
      if (r.lane) return '← → Pick   {a} Stamp   {b} Leave'
      return w.step ? '← → Turn   {a} Read   {b} Leave' : '← → Turn   {roll} Slide   {b} Leave'
    }
    if (near(r, lensX, 28)) return r.lane ? (w.step ? '' : '{b} Use stamp') : '{b} Use calcite'
    return ''
  },
  act(g, r, f) {
    if (
      g.w.solved ||
      !near(r, lensX, 28) ||
      !r.ground ||
      !(f.press & K.b) ||
      station(g.w, r.lane) ||
      (r.lane && g.w.step)
    )
      return
    job(r, r.lane ? 'Stamp' : 'Calcite', lensX)
    g.fx('job', r, 0, 1)
    g.dirty = true
  },
  work(g, r, f) {
    const { w } = g,
      q = w.glass,
      step = adjust(f.press)
    if (f.press & K.b) {
      g.release(r)
      return
    }
    if (step) {
      if (r.lane) q.stamp = 1 - q.stamp
      else q.angle = wrap(q.angle + step, 4)
      g.fx('tink', r, q.angle)
      g.dirty = true
    }
    if (!r.lane) {
      if (f.press & K.roll) {
        q.away = !q.away
        g.fx('switch', r)
      }
      if (f.press & K.a) {
        if (!w.step) g.say('One dot is ink.  Mark it on the grid downstairs.')
        else if (imageDot(w) === q.star && !q.away) {
          g.chat('invoice.arrow')
          g.solve('Star lock open.  Follow the scratched arrow!', 130)
        } else {
          g.fx('no')
          g.say(q.away ? 'Slide the calcite back.' : 'The second image needs to touch the star.')
        }
      }
    } else if (f.press & K.a && !q.bad) {
      q.marked = candidates(w)[q.stamp]
      if (q.marked === q.ink) {
        g.release(r)
        g.fx('yes', r)
        w.step = 1
        q.away = false
        g.chat('invoice.payment')
        g.say('Look upstairs.  Line up the other dot on the star.', 214)
      } else {
        g.fx('no', r)
        q.bad = 103
        q.away = false
        g.say('Empty crate! Watch which dot moves upstairs.')
      }
    }
  },
  ping({ w }, r) {
    const q = w.glass,
      pos = r.lane ? candidates(w)[q.stamp] : imageDot(w)
    return r.lane
      ? 'Stamp   ' + 'ABCDE'[pos % 5] + (Math.floor(pos / 5) + 1)
      : 'Calcite   /   ' + (q.away ? 'Uncovered' : 'Two images')
  },
  tick({ w }) {
    const q = w.glass
    if (q.bad) {
      q.bad--
      if (!q.bad) q.marked = -1
    }
  },
}
