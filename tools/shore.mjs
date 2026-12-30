import { trainsTour } from '../tests/dash-pilot.mjs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { browserCheck } from './browser.mjs'
import { replay } from './trace.mjs'
import { session, fillLibrary } from '../tests/session.mjs'
import { courtsTour } from '../tests/moon-pilot.mjs'
import {
  midnight,
  water,
  playLens,
  playPipes,
  weigh,
  departures,
  downTrack,
} from '../tests/chapter-pilot.mjs'
import { K } from '../src/input.ts'
import { readBook, arcadeKey } from '../src/arcade/hub.ts'
import { seeded } from '../src/util.ts'

const seats = [0, 1, 2, 3],
  s = session(seats, new Map(), { menuTicks: 40 })
const random = Math.random
try {
  Math.random = seeded(491559)
  fillLibrary(s)
  s.mark('six-files')
  s.arcadeLobby()
  trainsTour(s)
  s.press(K.b)
  assert.equal(s.app.mode, 'home')
  assert.equal(s.app.index, 1, 'Returning from Trestle Dash should leave Arcade selected')
  s.press(K.a)
  assert.equal(s.app.mode, 'arcade')
  for (const seat of seats.slice(1)) s.press(K.a, seat)
  courtsTour(s)
  s.press(K.down)
  s.press(K.a)
  for (const [i, play] of [midnight, water, playLens, playPipes, weigh, departures, downTrack].entries()) {
    assert.equal(s.app.hub.mode, 'trips')
    s.menuMark('trip-' + i)
    s.press(K.a)
    const p = s.pilot()
    play(p)
    s.tick(0, 93)
    assert.ok(p.g.w.solved)
    assert.equal(s.app.hub.mode, 'postcard')
    s.mark('postcard-' + i)
    s.press(K.b)
    s.press(K.down)
  }
  s.press(K.b)
  s.press(K.b)
  assert.equal(s.app.mode, 'home')
  s.mark('home')
} finally {
  Math.random = random
}
const entry = process.argv[2] || 'site/index.html'
for (const engine of ['webkit', 'chromium']) {
  const dir = '.work/' + engine + '-shore'
  await mkdir(dir, { recursive: true })
  await browserCheck(
    engine,
    async ({ page, storage, shot }) => {
      let last = 0,
        files,
        polls = 0
      for (const { name, tick } of s.marks) {
        polls += await replay(page, s.trace, last, tick)
        last = tick
        if (/^(train-|moon-|court-|score-5|postcard-|trip-0)/.test(name)) await shot(dir + '/' + name)
        const data = await storage()
        const now = Object.fromEntries(
          Object.entries(data).filter(([k]) => k.startsWith('splitstone.campaign.')),
        )
        if (!files) {
          files = now
          assert.ok(Object.keys(files).length >= 6)
        }
        assert.deepEqual(now, files)
        if (name === 'score-5' || name === 'home') console.log(engine, name, tick, polls)
      }
      const book = readBook((await storage())[arcadeKey])
      assert.deepEqual(book, s.app.hub.book)
      console.log(
        engine,
        Object.keys(book.dash).length,
        'trains,',
        Object.keys(book.moon).length,
        'courts and',
        Object.keys(book.times).length,
        'Day Trips. Six campaign files untouched.',
      )
    },
    {
      entry,
      pads: seats,
      layout: engine === 'webkit' ? seats : [],
      random: true,
      native: true,
      width: engine === 'webkit' ? 1920 : 1280,
    },
  )
}
