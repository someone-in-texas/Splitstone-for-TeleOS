import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { browserCheck } from './browser.mjs'
import { replay } from './trace.mjs'
import { session } from '../tests/session.mjs'
import { tour } from '../tests/club-pilot.mjs'
import { K } from '../src/input.ts'
import { decode, campaignKey } from '../src/saves.ts'

const seats = [0, 1, 2, 3],
  s = session(seats, new Map(), { menuTicks: 40 })
s.campaign('graphite')
const turns = tour(s, seats)
s.press(K.b)
s.menuMark('full-book')
const entry = process.argv[2] || 'site/index.html'
for (const engine of ['webkit', 'chromium']) {
  const dir = '.work/' + engine + '-club'
  await mkdir(dir, { recursive: true })
  await browserCheck(
    engine,
    async ({ page, storage, shot }) => {
      let last = 0,
        polls = 0
      for (const { name, tick } of s.marks) {
        if (!/^(table-|plan-book|last-stamp|full-book|credits)/.test(name)) continue
        polls += await replay(page, s.trace, last, tick)
        last = tick
        await shot(dir + '/' + name)
        console.log(engine, name, tick)
      }
      const saved = decode((await storage())[campaignKey(0)])
      assert.deepEqual(saved, s.app.journey.f)
      assert.equal(Object.keys(saved.club.cards).length, 48)
      console.log(
        engine,
        turns,
        'club moves after the full campaign,',
        polls,
        'pad polls. Save matches on disk.',
      )
    },
    { entry, pads: seats, layout: engine === 'webkit' ? seats : [] },
  )
}
