import assert from 'node:assert/strict'
import { arcade, sortLoads, climbSteps, tune } from '../tests/arc-pilot.mjs'
import { award, twists } from '../src/arcade/rules.ts'
import { seeded } from '../src/util.ts'

// Exercise the ordinary control path. Also run a slower simulation with
// pauses to reorient on every switch and after individual button taps.
// The latter is a timing stress test, not a measure of human ability.
const games = [sortLoads, climbSteps, tune]
const n = Number(process.argv[2]) || 1
for (const paced of [false, true])
  for (const seats of [[0], [0, 1, 2, 3]]) {
    const medals = [0, 0, 0, 0],
      worst = []
    console.log(seats.length + 'P', paced ? 'paced' : 'full speed', n, 'seeds per combination')
    for (const [rule, name] of twists.entries()) {
      const row = []
      for (let i = 0; i < 9; i++) {
        let minimum = Infinity,
          sum = 0
        for (let v = 0; v < n; v++) {
          const seed = 225 + rule + v * 2187
          const p = arcade(i, seats, seed, false, rule),
            a = p.g.arc
          const { select, press, tick } = p
          const rng = seeded(seed * 9 + i)
          if (paced) {
            let selected = -1
            tick(0, 92)
            p.select = (id) => {
              select(id)
              if (id !== selected) tick(0, 18 + Math.floor(rng(25)))
              selected = id
            }
            p.press = (k) => {
              press(k)
              tick(0, 9 + Math.floor(rng(12)))
            }
          }
          games[a.family](p)
          assert.ok(a.finish)
          const earned = award(a)
          medals[earned]++
          if (earned < (paced ? 1 : 3)) worst.push([i, name, seed, a.progress, a.longest])
          minimum = Math.min(a.progress, minimum)
          sum += a.progress
        }
        row.push(String(minimum) + '/' + Math.round(sum / n))
      }
      console.log(name.padEnd(15, ' '), row.map((v) => v.padStart(7, ' ')).join(' '))
    }
    console.log('Min / average moves above. Medal totals from none through gold', medals)
    if (worst.length) {
      console.log('Below target', worst.slice(0, 15))
      process.exitCode = 1
    }
  }
