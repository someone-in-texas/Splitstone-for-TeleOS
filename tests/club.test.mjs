import test from 'node:test'
import assert from 'node:assert/strict'
import { sets, planId, plans } from '../src/club/plans.ts'
import { move, solve, match, blockCells } from '../src/club/machines.ts'
function valid(p, s) {
  if (p.kind === 'locks') assert.ok(s.every((n, i) => n >= 0 && n <= p.volume[i]))
  if (p.kind === 'organ') assert.ok(s.every((n) => n >= 0 && n < p.pegs))
  if (p.kind === 'copies') {
    for (const i of [0, 1]) {
      assert.equal(p.floors[i].length, 5)
      assert.ok(p.floors[i].every((row) => row.length === 7))
      assert.equal(p.floors[i][Math.floor(s[i] / 7)][s[i] % 7], '.')
    }
  }
  if (p.kind === 'loom') assert.deepEqual(s.slice().sort(), p.goal.slice().sort())
  if (p.kind === 'train') {
    assert.ok(p.stops[s[0]])
    assert.equal(new Set(p.track.map((t) => t.slice().sort().join(','))).size, p.track.length)
  }
  if (p.kind === 'cases') {
    const filled = new Set()
    for (const [i, b] of p.blocks.entries()) {
      assert.ok(s[i] >= 0 && s[i] + b[2] <= 6)
      for (const cell of blockCells(b, s[i])) {
        assert.ok(!filled.has(cell))
        filled.add(cell)
      }
    }
  }
}
test('Six workbenches, each with eight distinct plans of increasing difficulty', () => {
  assert.equal(sets.length, 6)
  assert.equal(new Set(plans.map(planId)).size, 48)
  assert.equal(new Set(plans.map((p) => p.name)).size, 48)
  for (const set of sets) {
    assert.equal(set.length, 8)
    for (let i = 1; i < 8; i++) assert.ok(set[i].par > set[i - 1].par)
  }
})
for (const p of plans)
  test('Shortest solution • ' + p.name, () => {
    const solution = solve(p)
    assert.equal(solution.length, p.par)
    let s = p.start
    valid(p, s)
    for (const a of solution) {
      assert.ok(!match(s, p.goal))
      const before = s.slice()
      const next = move(p, s, a)
      assert.deepEqual(s, before)
      assert.ok(next)
      valid(p, next)
      s = next
    }
    assert.ok(match(s, p.goal))
  })

import { explore } from '../src/club/machines.ts'
import { card, compact, album, validAlbum, playHistory } from '../src/club/album.ts'
import { session } from './session.mjs'
import { openClub, tour } from './club-pilot.mjs'
import { decode, journey } from '../src/saves.ts'
import { K } from '../src/input.ts'

test('All reachable states fit the search and rewind budgets, even with the goal excluded', () => {
  for (const p of plans) {
    const q = explore(p, p.start, undefined, 160000, p.goal)
    assert.ok(q.length < 160000, p.name)
    assert.ok(q.at(-1).depth < 128, p.name)
  }
})
let complete
function party(players = [0]) {
  if (!complete) {
    const s = session()
    s.campaign()
    complete = s.data
  }
  return session(players, new Map(complete))
}
for (const seats of [[0], [0, 1, 2, 3]])
  test('From a completed adventure through all 48 plans at par on ' + seats.length + ' controllers', () => {
    const s = party(seats)
    const n = tour(s, seats)
    assert.equal(
      n,
      plans.reduce((n, p) => n + p.par, 0),
    )
    s.press(K.b)
    s.press(K.b)
    assert.equal(s.app.mode, 'camp')
    const loaded = session([2], s.data)
    openClub(loaded, [2])
    assert.equal(loaded.app.club.done, 48)
    assert.equal(loaded.app.club.stars, 48)
  })
test('Hints offer a legal move from the current position. They never claim clean stars', () => {
  const s = party(),
    b = s.app.club
  openClub(s, [0])
  s.press(K.a)
  s.press(K.right)
  s.press(K.a)
  assert.deepEqual(b.s, [0, 3, 0])
  const guide = solve(b.plan, b.s)
  for (const a of guide) {
    s.press(K.ping)
    assert.equal(b.hint, a)
    s.press(K.a)
  }
  assert.equal(b.mode, 'won')
  assert.equal(b.stars, 0)
  assert.equal(b.done, 1)
  assert.ok(!b.result.clean)
  s.press(K.hit)
  s.press(K.a)
  s.press(K.down)
  s.press(K.a)
  assert.equal(b.stars, 1)
  assert.equal(b.active.best, 2)
})
test('A shared move is atomic. The crew can suspend, undo, reload with one player and redo', () => {
  const s = party([1, 3]),
    b = s.app.club
  openClub(s, [1, 3])
  s.press(K.a)
  s.press(K.right, 3)
  s.press([0, K.a, 0, K.a])
  assert.equal(b.n, 1)
  s.press(K.hit, 3)
  assert.equal(b.n, 0)
  assert.equal(b.active.redo.length, 1)
  s.app.disconnect([3])
  assert.equal(b.mode, 'pause')
  s.press(K.b)
  assert.equal(s.app.mode, 'club')
  s.press(K.b)
  s.press(K.b)
  assert.equal(b.mode, 'book')
  const loaded = session([2], s.data)
  openClub(loaded, [2])
  loaded.press(K.a)
  loaded.press(K.roll)
  const q = loaded.app.club
  assert.equal(q.n, 1)
  assert.deepEqual(q.s, [2, 0, 0])
  loaded.press(K.menu)
  loaded.press(K.down)
  loaded.press(K.down)
  loaded.press(K.a)
  assert.equal(q.mode, 'restart')
  loaded.press(K.a)
  assert.equal(q.n, 1)
  loaded.press(K.menu)
  loaded.press(K.down)
  loaded.press(K.down)
  loaded.press(K.a)
  loaded.press(K.down)
  loaded.press(K.a)
  assert.equal(q.n, 0)
  assert.equal(q.mode, 'play')
})
test('Board imports are replayed exactly. Invalid moves, bad redos, oversized histories and junk are rejected', () => {
  const f = journey('Pritchard')
  const c = (f.club.cards['locks.1'] = card())
  c.history.push(0)
  const check = () => decode(JSON.stringify(f))
  assert.ok(check())
  for (const history of [[0, 0], [0, 3], [2.1], ['0'], [-1], [999], [null], Array(257).fill(0)]) {
    c.history = history
    assert.equal(check(), null)
  }
  c.history = [0]
  c.redo = [0]
  assert.equal(check(), null)
  c.redo = []
  c.clean = 1
  assert.equal(check(), null)
  c.clean = 0
  c.best = 2
  assert.ok(check())
  f.club.cards['unknown.0'] = card()
  assert.equal(check(), null)
  delete f.club
  assert.deepEqual(check().club, album())
})
test('A thousand experimental moves preserve the true count, the current position and recent undo', () => {
  const b = album(),
    p = plans[0],
    c = (b.cards[b.selected] = card())
  for (let i = 0; i < 1001; i++) {
    compact(p, c)
    c.history.push(i % 2 ? 6 : 0)
    assert.ok(c.history.length <= 256)
    assert.equal(c.history.length + c.older, i + 1)
  }
  assert.deepEqual(playHistory(p, c.history), [2, 0, 0])
  assert.ok(c.history.length >= 128)
  assert.ok(validAlbum(b))
})
