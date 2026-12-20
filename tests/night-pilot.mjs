import assert from 'node:assert/strict'
import { sortLoads, climbSteps, tune } from './arc-pilot.mjs'
import { dashInput } from './dash-pilot.mjs'
import { moonPilot } from './moon-pilot.mjs'
import { K } from '../src/input.ts'
import { fillLibrary } from './session.mjs'
import { readBook, arcadeKey } from '../src/arcade/hub.ts'
import { award } from '../src/arcade/rules.ts'
import { four, seeded } from '../src/util.ts'

export function playNight(s, rounds = 8, keep = true) {
  const random = Math.random
  try {
    Math.random = seeded(491559)
    fillLibrary(s)
    const original = new Map(s.data)
    const { app: a, tick, press, mark } = s,
      h = a.hub
    mark('library')
    s.arcadeLobby()
    press(K.down)
    press(K.down)
    press(K.a)
    let sum = 0,
      time = 0,
      n = 0,
      guests = 0,
      gold = 0
    const draws = new Map(),
      specials = new Set()
    for (let i = 0; i < rounds; i++) {
      assert.equal(h.mode, 'demo')
      assert.equal(h.turn, i + 1)
      const game = h.night.guest?.game || 'board'
      s.menuMark(game + '-demo-' + i)
      if (i === 1) {
        press(K.hit)
        assert.equal(a.guide.page, 9)
        press(K.b)
      }
      press(K.a)
      if (game === 'board') {
        assert.equal(a.mode, 'play')
        const board = a.run.arc
        const prev = draws.get(board.id) || new Set()
        if (prev.size === 9) prev.clear()
        assert.ok(!prev.has(board.twist), 'Repeating ' + board.id + ' / ' + board.twist)
        prev.add(board.twist)
        draws.set(board.id, prev)
        const p = s.pilot()
        ;[sortLoads, climbSteps, tune][board.family](p)
        time += p.g.w.t
        if (award(board) === 3) gold++
        n++
        assert.ok(board.finish)
      } else {
        assert.equal(a.mode, game)
        const m = a.series().court
        const key = game + '/' + m.id
        if (specials.size === 12) specials.clear()
        assert.ok(!specials.has(key), 'Repeating ' + key)
        specials.add(key)
        const input = game === 'dash' ? () => dashInput(m, a.crew, 9) : moonPilot(m, a.crew, 7)
        while (!m.finish) tick(input())
        time += m.ticks || m.frames
        guests++
      }
      tick(0, 22)
      assert.equal(a.mode, 'arcade')
      assert.equal(h.mode, 'results')
      assert.equal(h.night.history.length, i + 1)
      assert.ok(h.night.latest.score > 0, JSON.stringify(h.night.latest))
      sum += h.night.latest.score
      assert.equal(sum, h.total)
      if (i < 2 || (i > 1 && i % 5 === 4)) {
        const ballots = four((seat) => (a.crew.seats[seat] < 0 ? 0 : K.up))
        if (a.crew.count >= 3) ballots[a.crew.first] = K.left
        press(ballots)
        assert.equal(h.winner(a), 2)
      } else if (i % 4 === 3) press(K.right)
      else if (i % 4 === 2) press(K.left)
      mark('vote-' + i)
      if (i === rounds - 1) {
        press(K.view)
        assert.equal(h.mode, 'recap')
        assert.equal(h.night.page, h.night.pages - 1)
        s.menuMark('recap')
        press(K.right)
        assert.equal(h.night.page, 0)
        s.menuMark('page-one')
        press(K.a)
        assert.equal(h.mode, 'results')
        press(K.b)
        press(K.b)
        assert.equal(h.mode, 'lobby')
      } else press(K.a)
      if (!keep) s.trace.length = 0
    }
    for (const [k, v] of original) assert.equal(s.data.get(k), v)
    assert.deepEqual(readBook(s.data.get(arcadeKey)), h.book)
    return {
      seconds: Math.round(time / 60),
      rounds,
      main: n,
      guests,
      gold,
      sum,
      combinations: Object.values(h.book.marks).filter(Boolean).length,
      boards: draws.size,
    }
  } finally {
    Math.random = random
  }
}
