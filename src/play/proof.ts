import { K } from '../input.ts'
import { seq, wrap } from '../util.ts'
import type { Mechanism } from './logic.ts'
import { job, near, station } from './world.ts'
import type { Run } from './run.ts'

// Each digit is one pressman's layer of the same six-by-six woodcut.
// Match the silhouette exactly: a square of paper can take one coat.
const pictures: Record<string, string[][]> = {
  'karst.door': [['..11..', '.1112.', '11..22', '11..22', '11..22', '1...22']],
  'post.address': [
    ['..1...', '.11...', '.1112.', '211122', '222112', '......'],
    ['......', '...21.', '..221.', '.22111', '.12221', '......'],
  ],
  'post.seal': [['..1...', '..11..', '.2113.', '222133', '4....3', '.4444.']],
}
export const pressX = 153
export const sheets = (id: string) => pictures[id].length
export function transform(i: number, state: number) {
  let x = i % 6,
    y = Math.floor(i / 6)
  for (let j = 0; j < (state & 3); j++) [x, y] = [5 - y, x]
  if (state & 4) x = 5 - x
  return y * 6 + x
}
export function impression({ w, def }: Pick<Run, 'w' | 'def'>) {
  const picture = pictures[w.id][w.step].join('')
  const layers = seq(def.lanes, () => [] as number[])
  const printed = seq(36, () => [] as number[])
  const target = Array.from(picture, (s) => s !== '.')
  for (let i = 0; i < 36; i++) {
    if (!target[i]) continue
    const lane = Number(picture[i]) - 1
    const cell = transform(i, w.slots[lane])
    layers[lane].push(cell)
    printed[cell].push(lane)
  }
  const exact = printed.every((ink, i) => ink.length === Number(target[i]))
  return { layers, printed, target, exact }
}
const ready = (g: Run) => g.w.rocks.filter((r) => r.job).length === g.def.lanes
function resetInk({ w, def }: Run) {
  for (let i = 0; i < def.lanes; i++) {
    const turn = 1 + ((w.variant + i * 2 + w.step) % 3)
    const flip = def.stage > 7 && (i + w.step + w.variant) % 2 === 0
    w.slots[i] = turn + (flip ? 4 : 0)
  }
}
export const proof: Mechanism = {
  setup: resetInk,
  goal(g) {
    if (g.w.delay) return 'Drying the ink...'
    const active = g.w.rocks.filter((r) => r.job).length
    return ready(g)
      ? g.def.goal + (sheets(g.w.id) === 2 ? '   ' + (g.w.step + 1) + '/2' : '')
      : 'Hold every press    ' + active + '/' + g.def.lanes
  },
  prompt(g, r) {
    if (g.w.solved || g.w.delay) return ''
    if (r.job) return '← → Turn   ' + (g.def.stage > 7 ? '{hit} Flip   ' : '') + '{a} Print   {b} Leave'
    if (station(g.w, r.lane)) return g.crew.count < 4 ? '{next} Switch' : ''
    return near(r, pressX, 38) ? '{b} Hold press' : r.x < pressX ? 'Press →' : '← Press'
  },
  act(g, r, f) {
    if (
      g.w.solved ||
      g.w.delay ||
      !r.ground ||
      station(g.w, r.lane) ||
      !near(r, pressX, 38) ||
      !(f.press & K.b)
    )
      return
    job(r, 'Press', pressX)
    g.fx('job', r, r.lane, 1)
    g.clearNotice()
  },
  work(g, r, f) {
    const { w, def } = g
    if (w.delay) return
    const i = r.lane,
      state = w.slots[i]
    if (f.press & K.b) return g.release(r)
    if (f.press & (K.left | K.right)) {
      const step = (f.press & K.left ? -1 : 1) * (state & 4 ? -1 : 1)
      w.slots[i] = (state & 4) + wrap(state + step, 4)
    } else if (def.stage > 7 && f.press & K.hit) {
      w.slots[i] = state ^ 4
    } else if (f.press & K.a) {
      if (!ready(g)) {
        const missing = w.rocks.find((a) => !station(w, a.lane))!
        g.say('Press ' + 'ABCD'[missing.lane] + ' needs a rock at the handle.', 111)
        g.fx('no', r)
      } else if (!impression(g).exact) {
        g.say(
          [
            'Check the middle print. Only one coat on each gold square.',
            'Cover all the gold squares. Keep the ink from overlapping.',
          ],
          137,
        )
        g.fx('no', r)
      } else {
        w.delay = 41
        g.clearNotice()
        g.fx('thump', r, r.id, 1)
        g.particles(r, 'star', 8)
        g.dirty = true
      }
      return
    } else return
    g.dirty = true
    g.clearNotice()
    g.fx('tink', r, i)
    if (impression(g).exact && ready(g)) g.fx('yes', r)
  },
  tick(g) {
    if (!g.w.delay || --g.w.delay) return
    if (g.w.step + 1 < sheets(g.w.id)) {
      g.w.step++
      resetInk(g)
      g.dirty = true
      g.say('One more picture. Watch for a backward stamp.', 140)
      g.fx('bell')
    } else
      g.solve(
        g.def.stage === 7
          ? 'The post office is open!'
          : g.def.lanes === 4
            ? 'Sealed for delivery!'
            : 'Address restored!',
        g.def.lanes === 4 ? 225 : 155,
      )
  },
  help(g) {
    const { w, def } = g
    if (!ready(g)) return 'Walk to the handle on each bank. Press {b} to hold it and {next} to change rocks.'
    if (impression(g).exact) return 'Each square has one coat. Press {a} to print.'
    for (let i = 0; i < def.lanes; i++) {
      const state = w.slots[i]
      if (state & 4) return 'Try flipping the stamp at press ' + 'ABCD'[i] + ' with {hit}.'
      if (state)
        return (
          'Turn press ' + 'ABCD'[i] + ' to the right ' + (4 - state) + (state === 3 ? ' time.' : ' times.')
        )
    }
    return def.goal
  },
  ping(g, r) {
    const pressed = !!station(g.w, r.lane)
    return 'Press ' + 'ABCD'[r.lane] + '   •   ' + (pressed ? 'Compare the pictures' : 'Needs a rock')
  },
}
