import test from 'node:test'
import assert from 'node:assert/strict'
import { session, fillLibrary } from './session.mjs'
import { K } from '../src/input.ts'
import { seeded } from '../src/util.ts'
import { arcadeKey, readBook } from '../src/arcade/hub.ts'
import { trips, outingKey } from '../src/arcade/trips.ts'
import { midnight, water, playLens, playPipes, weigh, departures, downTrack } from './chapter-pilot.mjs'
const play = [midnight, water, playLens, playPipes, weigh, departures, downTrack]
for (const remix of [false, true])
  for (const seats of [[0], [0, 2], [0, 1, 3], [0, 1, 2, 3]])
    test('Day Trips • ' + seats.length + 'P ' + (remix ? 'remix' : 'classic'), () => {
      const random = Math.random
      try {
        Math.random = seeded(597)
        const s = session(seats),
          { app, tick, press } = s
        fillLibrary(s)
        const original = new Map(s.data)
        s.arcadeLobby()
        press(K.up)
        press(K.a)
        if (remix) press(K.right)
        for (let i = 0; i < trips.length; i++) {
          assert.equal(app.hub.mode, 'trips')
          assert.equal(app.hub.trip, i)
          press(K.a)
          const p = s.pilot(),
            o = p.g.outing
          assert.equal(o.players, seats.length)
          assert.equal(!!o.seed, remix)
          assert.equal(p.g.w.dialogue.length, 0)
          play[i](p)
          tick(0, 91)
          assert.ok(p.g.w.solved, p.desc())
          assert.equal(app.hub.mode, 'postcard')
          assert.ok(app.hub.book.times[outingKey(o)] > 0)
          press(K.a)
          assert.equal(app.run.outing.seed, o.seed)
          press(K.menu)
          const idx = app.pauseMenu().indexOf('Day Trips')
          for (let j = 0; j < idx; j++) press(K.down)
          press(K.a)
          press(K.down)
        }
        for (const [k, v] of original) assert.equal(s.data.get(k), v)
        assert.deepEqual(readBook(s.data.get(arcadeKey)), app.hub.book)
        assert.equal(Object.keys(app.hub.book.times).length, 7)
      } finally {
        Math.random = random
      }
    })
