import assert from 'node:assert/strict'
import test from 'node:test'
import { start, K } from './pilot.mjs'
import { archive, combat, leap } from './chapter-pilot.mjs'
import { decode, freezeRoom, journey } from '../src/saves.ts'
import { validMechanisms } from '../src/room-check.ts'
import { findRoom } from '../src/play/levels.ts'
import { roomState } from '../src/play/world.ts'
import { rollers } from '../src/play/terrain.ts'
import { springX } from '../src/play/combat.ts'
import {
  binMarks,
  bins,
  desk,
  inspected,
  mapOnly,
  motorX,
  realMarks,
  trueBin,
  wiring,
  workbench,
} from '../src/play/sorting.ts'

test('Both workshops require a fresh inspection before a bin can be picked', () => {
  for (const id of ['invoice.copies', 'carbon.facets']) {
    let p = start(id)
    p.select(1)
    p.go(bins[trueBin(p.g)])
    p.press(K.b)
    assert.equal(p.g.w.step, 0)
    assert.match(p.g.notice, /locked/)
    p.select(0)
    p.go(desk)
    p.press(K.b)
    p.press(K.right)
    p.press(K.left)
    p.press(K.ping)
    assert.equal(inspected(p.g), true)
    p = start(id, [1, 3], freezeRoom(p.g.w))
    assert.equal(inspected(p.g), true)
    p.select(1)
    p.press(K.b)
    assert.equal(p.g.w.step, 1)
    assert.equal(inspected(p.g), false)
    assert.equal(p.g.w.pin, '')
    p.select(0)
    p.press(K.roll)
    p.select(1)
    p.go(bins[(trueBin(p.g) + 1) % 3])
    p.press(K.b)
    assert.equal(p.g.w.step, 1)
    p.go(bins[trueBin(p.g)])
    p.press(K.b)
    assert.ok(p.g.w.solved, id)
  }
})

test('Each cutter pass has one reflected pair and two distinct near misses in every remix', () => {
  for (let v = 0; v < 12; v++) {
    const { g } = start('carbon.facets', [0], undefined, v)
    for (const pass of [0, 1]) {
      g.w.step = pass
      const reflection = pass ? [3, 2, 1, 0] : [1, 0, 3, 2]
      const fixed = realMarks(g),
        expected = fixed.map((n) => reflection[n]),
        shown = bins.map((_, i) => binMarks(g, i))
      assert.equal(new Set(shown.map(String)).size, 3)
      for (const [i, pair] of shown.entries()) {
        const matches = pair.filter((n, j) => n === expected[j])
        assert.equal(matches.length, i === trueBin(g) ? 2 : 1)
      }
    }
  }
})

test('A graphite spring resists a sideways strike. A return roll avoids the second die.', () => {
  const p = start('carbon.dies')
  p.until(() => p.r().x >= springX(p.g) - 15, K.right | K.roll)
  p.tick(0, 12)
  p.press(K.hit)
  assert.equal(p.g.w.enemy.hp, 2)
  assert.match(p.g.notice, /from above/)
  for (const assist of [0, 1, 2])
    for (const toggle of [false, true])
      for (const crew of [[1], [0, 3], [0, 1, 3], [0, 1, 2, 3]]) {
        const run = start('carbon.dies', crew)
        Object.assign(run.g.opt, { assist, toggle })
        combat(run)
        assert.ok(run.g.w.solved, run.desc())
        assert.ok(
          run.g.w.rocks.every((r) => r.hp === 2),
          run.desc(),
        )
        assert.equal(run.g.w.deaths, 0)
      }
})

test('Live wire withholds the full blueprint until requested and rejects diagonal shortcuts', () => {
  const p = start('carbon.interchange')
  p.go(workbench)
  p.press(K.b)
  p.press(K.up | K.right)
  assert.equal(p.g.w.power.length, 1)
  assert.ok(mapOnly(p.g))
  p.g.opt.assist = 1
  assert.ok(!mapOnly(p.g))
  p.g.opt.assist = 0
  p.g.hint()
  p.g.hint()
  assert.ok(mapOnly(p.g))
  p.g.hint()
  assert.ok(!mapOnly(p.g))
  for (const key of [K.right, K.right, K.right, K.down, K.right]) p.press(key)
  assert.match(p.g.notice, /gold contact/)
  assert.equal(p.g.w.power.circuit, false)
  p.press(K.ping)
  assert.match(p.g.w.pin, /Back up/)
})

test('Every continuous solution at the interchange survives a change of crew and powers the motor', () => {
  for (const v of [0, 1]) {
    const contacts = wiring(start('carbon.interchange', [0], undefined, v).g)
    let solutions = 0
    function visit(last, path) {
      if (last !== contacts.at(-1)) {
        for (const [dx, key] of [
          [-5, K.up],
          [5, K.down],
          [1, K.right],
          [-1, K.left],
        ]) {
          const next = last + dx
          if (Math.abs((last % 5) - (next % 5)) > 1 || !contacts.includes(next) || path.has(next)) continue
          visit(next, new Map(path).set(next, key))
        }
      } else if (path.size === contacts.length) {
        solutions++
        let p = start('carbon.interchange', [0], undefined, v)
        p.go(workbench)
        p.press(K.b)
        for (const key of path.values()) {
          if (!key) continue
          p.press(key)
          if (p.g.w.power.length === 6) {
            const save = freezeRoom(p.g.w)
            assert.ok(validMechanisms(p.g.def, save))
            p = start('carbon.interchange', [0, 1], save)
            p.press(K.ping)
            assert.match(p.g.w.pin, /Next contact/)
          }
        }
        assert.ok(p.g.w.power.circuit, String([...path.keys()]))
        p.select(1)
        p.go(motorX)
        p.press(K.b)
        assert.ok(p.g.w.solved)
      }
    }
    visit(contacts[0], new Map([[contacts[0], 0]]))
    assert.equal(solutions, v ? 2 : 1)
  }
})

function resume(g, crew) {
  const file = journey('Caverns')
  file.node = file.previous = g.def.id
  file.reached = [file.node]
  file.world = freezeRoom(g.w)
  const save = decode(JSON.stringify(file))
  assert.ok(save, g.def.id)
  return start(file.node, crew, save.world)
}

test('An old trace on either side of the interchange fork can still finish', () => {
  for (const prefix of [
    [10, 15, 16, 11, 6],
    [10, 15, 16, 11, 12],
  ]) {
    const { g } = start('carbon.interchange', [0], undefined, 1)
    g.w.power.length = prefix.length
    g.w.power.trace.splice(0, prefix.length, ...prefix)
    const p = resume(g, [1])
    p.select(0)
    p.go(workbench)
    p.press(K.b)
    p.press(K.ping)
    assert.match(p.g.w.pin, /Next contact/)
    const keys =
      prefix.at(-1) === 6
        ? [K.up, K.right, K.down, K.down, K.right, K.up, K.up, K.right]
        : [K.right, K.up, K.left, K.left, K.up, K.right, K.right, K.right]
    for (const key of keys) p.press(key)
    assert.ok(p.g.w.power.circuit, p.desc())
  }
})

test('Older print and chute saves keep office footholds and companion crossings', () => {
  const original = start('invoice.archive').g.ground(0)
  original.find((s) => s.end === 1256).end = 1290
  for (const id of ['carbon.print', 'carbon.offcut']) {
    const before = start(id, [0], roomState(findRoom(id)))
    leap(before, 276, 193)
    leap(before, 337)
    const p = resume(before.g, [0, 3])
    assert.deepEqual(p.g.ground(0), original)
    assert.deepEqual(p.g.w.crossings, before.g.w.crossings)
    assert.equal(p.r().y, 95)
    leap(p, 449)
    leap(p, 610, 477)
    leap(p, 718, 637)
    leap(p, 846, 743)
    leap(p, 956, 864)
    leap(p, 1014)
    leap(p, 1125)
    p.press(K.b)
    assert.ok(p.g.w.solved && p.g.w.bar)
  }
})

test('New workshop routes have distinct jumps and keep all rewards attainable with either hold mode', () => {
  const floors = new Set()
  for (const id of ['carbon.print', 'carbon.offcut']) {
    for (const assist of [0, 1, 2])
      for (const toggle of [true, false]) {
        const p = start(id, toggle ? [0, 1, 2, 3] : [0])
        floors.add(JSON.stringify(p.g.ground(0)))
        Object.assign(p.g.opt, { assist, toggle })
        archive(p)
        assert.ok(p.g.w.solved && p.g.w.bar, p.desc())
        assert.equal(p.g.w.coins.length, 4)
        assert.equal(p.g.w.deaths, 0)
      }
  }
  floors.add(JSON.stringify(start('invoice.archive').g.ground(0)))
  assert.equal(floors.size, 3)
})

test('The press blocks a jump, then stays raised for the crew after a save', () => {
  const p = start('carbon.print')
  p.go(299)
  p.jump(K.right)
  assert.ok(p.r().x < rollers[0][0])
  assert.ok(!p.g.w.on[0])
  p.tick(K.roll | K.right, 8)
  const q = resume(p.g, [0, 3])
  assert.ok(q.g.w.on[0])
  q.select(3)
  q.go(409)
  assert.ok(q.r().x > rollers[0][0])
  assert.ok(!q.g.w.on[1])
})
