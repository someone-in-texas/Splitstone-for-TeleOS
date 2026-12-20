import assert from 'node:assert/strict'
import { rooms } from '../src/play/levels.ts'
import { start, K } from '../tests/pilot.mjs'
import { freezeRoom, decode, journey } from '../src/saves.ts'
import { four, seeded } from '../src/util.ts'
import { frame, layout } from '../src/ui/camera.ts'
import { Signal } from '../src/art/signals.ts'

// Feed held buttons, diagonals and competing claims to every room. Check the
// entire save path on dirty ticks and periodically between jobs. Optionally
// resume on different seats. These runs complement the solving playthroughs.
const shuffle = process.argv.includes('--reload')
const seed = Number(process.argv.find((v) => v.startsWith('--seed='))?.slice(7) || 91149)
const random = seeded(seed),
  choice = (a) => a[Math.floor(random(a.length))]
const group = () => choice([[0], [0, 1], [2], [1, 3], [0, 2, 3], [0, 1, 2, 3]])
const gesture = () =>
  choice([K.left, K.right, K.right, K.right, K.right, 0, 0, 0]) |
  choice([
    K.roll,
    K.roll,
    K.roll,
    K.b,
    K.b,
    K.hit,
    K.hit,
    K.a,
    K.a,
    K.a,
    K.next,
    K.ping,
    K.view,
    K.ping | K.left,
    K.down | K.b,
    K.up | K.a,
    K.b | K.a,
    K.prev,
    K.a | K.roll,
    0,
  ])
let samples = 0,
  frames = 0,
  resumes = 0
for (const def of rooms) {
  for (let trial = 0; trial < 10; trial++) {
    const seats = group(),
      variant = trial < 4 ? 0 : Math.floor(random(365))
    let p = start(def.id, seats, undefined, variant)
    const f = journey('Overnight')
    f.node = f.previous = def.id
    f.reached = [def.id]
    p.g.opt.toggle = trial % 2 === 1
    p.g.opt.assist = trial % 3
    let inputs = four(gesture),
      cams = [],
      last = 0
    const signal = new Signal()
    for (let j = 0; j < 4850 && !p.g.next; j++) {
      frames++
      inputs = inputs.map((old) => (random(1) < 0.109 ? gesture() : old))
      p.tick(inputs)
      const g = p.g
      if (g.w.ping.time) {
        signal.prepare(g)
        for (const a of signal.anchors) assert.ok(a.every(Number.isFinite), def.id)
      }
      if (!g.logic.drive) cams = layout(g).map((box, i) => frame(g, box, cams[i]))
      const change = shuffle && j > 0 && j % 901 === 0
      if (j - last >= 36 || g.dirty || change) {
        last = j
        f.world = freezeRoom(g.w)
        g.dirty = false
        samples++
        const file = decode(JSON.stringify(f))
        assert.ok(file, def.id + ' • trial ' + trial + ' • tick ' + j + ' • seed ' + seed)
        if (change && !g.next) {
          p = start(def.id, group(), file.world, variant)
          assert.deepEqual(p.g.w, f.world)
          p.g.opt.toggle = random(1) < 0.5
          p.g.opt.assist = Math.floor(random(3))
          p.g.opt.hints = 2
          inputs = four(() => 0)
          cams = []
          resumes++
        }
      }
    }
  }
}
console.log({ seed, rooms: rooms.length, frames, samples, resumes })
