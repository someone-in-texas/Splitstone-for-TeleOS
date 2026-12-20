import { K } from '../input.ts'
import type { Mechanism } from './logic.ts'
import { near, job, type Body } from './world.ts'

export const stands = [47, 122, 197, 272]
export const standAt = (r: Body) => stands.findIndex((x) => near(r, x, 28))
export const launchTick = (i: number) => 25 + i * 37
export const supper = 300
export const parade: Mechanism = {
  holdFormation: true,
  setup({ w }) {
    for (const r of w.rocks) r.x = r.lastX = stands[r.id] + 16
  },
  goal(g) {
    if (g.w.step) return 'Every pebble, both banks'
    if (g.w.on.every(Boolean)) return 'Launch the boats!'
    return 'Fold a lantern    ' + g.w.on.filter(Boolean).length + '/4'
  },
  after() {
    return 'The Knock Below   •   The end'
  },
  prompt({ w, crew }, r) {
    if (w.solved) return '{b} Credits'
    if (w.step) return ''
    if (w.on.every(Boolean)) return '{a} Launch'
    if (r.job) return crew.count < 4 ? '{next} Switch   {b} Leave' : '{b} Leave'
    const i = standAt(r)
    return i < 0 || w.on[i] ? 'Find a letter' : '{b} Fold boat'
  },
  act(g, r, f) {
    const { w } = g
    if (w.solved) {
      if (f.press & K.b) g.go()
      return
    }
    if (w.step || !r.ground || !(f.press & K.b)) return
    const i = standAt(r)
    if (i < 0 || w.on[i]) return
    w.marked[i] = r.id
    w.on[i] = true
    job(r, 'Lantern ' + (i + 1), stands[i])
    g.fx('call', r, r.id, 1)
    g.particles(r, 'note', 11)
    g.dirty = true
  },
  work(g, r, f) {
    const { w } = g
    if (w.step) return
    if (f.press & K.b) {
      const i = w.marked.indexOf(r.id)
      w.marked[i] = -1
      w.on[i] = false
      g.release(r)
    } else if (f.press & K.a && w.on.every(Boolean)) {
      w.step = 1
      g.clearNotice()
      g.dirty = true
    }
  },
  tick(g) {
    const { w } = g
    if (w.solved || !w.step) return
    const t = ++w.delay
    for (let i = 0; i < 5; i++) {
      if (t === launchTick(i)) {
        const rock = i < 4 ? w.rocks[w.marked[i]] : undefined
        g.fx('call', rock, i, 1)
        if (rock) g.particles(rock, 'note', 15)
      }
    }
    if (t === supper) {
      g.solve('See you next year.', 180)
      g.chat('spring.supper')
    }
  },
}
