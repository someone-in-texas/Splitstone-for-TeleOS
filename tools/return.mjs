// Reopen two real saves in the same disposable profile. Visit the new
// experiments and tracks, then take the souvenirs out of the wardrobe.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { K } from '../src/input.ts'
import { categories, parts } from '../src/looks.ts'
import { campaignKey, decode } from '../src/saves.ts'
import { session } from '../tests/session.mjs'
import { browserCheck } from './browser.mjs'
import { replay } from './trace.mjs'

const entry = process.argv[2] || 'site/index.html'
const pilot = session()
pilot.campaign('graphite', '', true)
const first = campaignKey(0),
  second = campaignKey(1)
const encore = pilot.data.get(first)
pilot.chapter2()
const fleet = pilot.data.get(first)
const initial = { [first]: encore, [second]: fleet }
const seats = [0, 1, 2, 3]
const s = session(seats, new Map(Object.entries(initial)), { menuTicks: 30 })
const { app, press, menuMark } = s
for (let i = 0; i < 4; i++) press(K.a)
assert.equal(app.camp.choices(app)[0], 'Start Chapter 2')
menuMark('invitation')
press(K.roll)
assert.equal(app.mode, 'club')
menuMark('club')
press(K.b)
press(K.b)
assert.equal(app.mode, 'files')
press(K.right)
menuMark('adventures')
press(K.a)
press(K.a)
assert.equal(app.mode, 'camp')
assert.equal(app.camp.choices(app)[0], 'Replay Lantern Run')
for (const seat of seats.slice(1)) press(K.a, seat)
menuMark('finished')
press(K.hit)
for (const cue of ['parade', 'spring', 'post', 'karst']) {
  press(K.prev)
  assert.equal(app.cue, cue)
  menuMark('listen-' + cue)
}
press(K.b)
press(K.right)
press(K.a)
for (const n of [9, 8, 7]) {
  press(K.left)
  assert.equal(app.camp.journal.page + 1, n)
  if (n === 8) press(K.hit)
  press(K.a)
  s.tick(0, 60)
  assert.equal(app.camp.journal.step, 1)
  menuMark('page-' + n)
}
press(K.b)
press(K.left)
press(K.up)
press(K.a)
assert.equal(app.camp.page, 'map')
for (const n of [9, 8, 7]) {
  assert.equal(app.camp.stage, n)
  menuMark('stage-' + n)
  press(K.left)
}
press(K.b)
press(K.up)
press(K.a)
assert.equal(app.mode, 'closet')
for (const seat of seats) {
  for (let i = 0; i < categories.length - categories.indexOf('hat'); i++) press(K.up, seat)
  const hat = parts.hat.length - 1 - seat
  for (let i = 0; i < parts.hat.length && app.party[seat].look.hat !== hat; i++) press(K.left, seat)
  assert.equal(app.party[seat].look.hat, hat)
}
menuMark('hats')
press(K.menu)
assert.equal(app.mode, 'camp')
menuMark('party')
const dressed = decode(s.data.get(second))
for (const k of ['route', 'lamps', 'bars', 'cleared', 'club', 'xp', 'best', 'finished'])
  assert.deepEqual(dressed[k], decode(fleet)[k])
assert.equal(s.data.get(first), encore)
for (const engine of ['webkit', 'chromium']) {
  const dir = '.work/verified/' + engine + '-return'
  await mkdir(dir, { recursive: true })
  await browserCheck(
    engine,
    async ({ page, storage, shot, tick }) => {
      await page.evaluate((data) => {
        for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v)
      }, initial)
      let last = 0
      for (const { name, tick: to } of s.marks) {
        await replay(page, s.trace, last, to)
        last = to
        await shot(dir + '/' + name)
      }
      assert.deepEqual(decode((await storage())[second]), dressed)
      assert.equal((await storage())[first], encore)
      await page.reload()
      await tick(4)
      const saved = await storage()
      assert.deepEqual(decode(saved[second]), dressed)
      assert.equal(saved[first], encore)
      console.log(
        engine,
        'reopened both endings, visited Puzzle Club, three sketches, maps and four tracks, then reloaded all four hats',
      )
    },
    { entry, pads: seats, layout: engine === 'webkit' ? [0, 3] : [] },
  )
}
