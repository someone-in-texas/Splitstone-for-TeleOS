import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { browserCheck } from './browser.mjs'
import { replay } from './trace.mjs'
import { session, fillLibrary } from '../tests/session.mjs'
import { K } from '../src/input.ts'
import { campaignKey, decode, prefKey } from '../src/saves.ts'

const entry = process.argv[2]
const stage = session([1, 3])
stage.campaign('graphite', 'carbon.midnight')
const p = stage.pilot()
p.talk()
p.go(202)
p.press(K.b)
p.press(K.up)
assert.equal(p.r().job, 'Selector')
assert.equal(p.g.w.slots[0], 2)
const party = session()
fillLibrary(party)
party.arcadeLobby()
party.press(K.a)
party.press(K.a)
for (const engine of ['webkit', 'chromium']) {
  const dir = '.work/' + engine + '-controls'
  await mkdir(dir, { recursive: true })
  await browserCheck(
    engine,
    async ({ page, tick, storage, pad, key, shot }) => {
      const checkpoint = async () => decode((await storage())[campaignKey(0)])
      for (let i = 0; i < 4; i++) await pad(0)
      await tick(24)
      // Observe the gold button in the shipped canvas. A slight wobble
      // should not repeat Up. Two diagonals and D-pad Left bring us home.
      const focus = await page.evaluate(() => {
        const f = window.fixture
        const c = document.querySelector('canvas').getContext('2d')
        const move = (x, y, buttons = []) => {
          f.axes[0] = [x, y, 0, 0]
          f.buttons[0] = buttons
          f.tick(1)
          const selected = []
          for (let i = 0; i < 6; i++) {
            const u = 66 + 262 * Math.floor(i / 3),
              v = 217 + 37 * (i % 3)
            const [r, g, b] = c.getImageData(2 * u, 2 * v, 1, 1).data
            if (r === 255 && g === 198 && b === 93) selected.push(i)
          }
          return selected
        }
        return [
          move(0, 0),
          move(0, -0.45),
          move(0, -0.39),
          move(0, -0.47),
          move(0, 0),
          move(0.82, -0.51),
          move(0.82, -0.51),
          move(0, 0),
          move(-0.51, 0.82),
          move(0, 0),
          move(0, 0, [14]),
          move(0, 0),
        ]
      })
      assert.deepEqual(
        focus,
        [0, 2, 2, 2, 2, 5, 5, 5, 3, 3, 0, 0].map((index) => [index]),
      )
      console.log(engine, 'Camp highlight followed stick thresholds, diagonals and D-pad Left')
      await pad(0)
      const start = await checkpoint()
      // A whole roll tap can land between physics updates on a 120 Hz TV.
      await page.evaluate(() => {
        const f = window.fixture
        f.buttons[0] = [15, 3]
        f.tick(1, 0.5)
        f.buttons[0] = []
        f.tick(1, 0.5)
      })
      await pad(9)
      const tapped = await checkpoint()
      assert.ok(tapped.world.rocks[0].x > start.world.rocks[0].x)
      await pad(0)
      await pad(5)
      await page.evaluate(() => (window.fixture.pads = []))
      await tick(15)
      await shot(dir + '/keyboard-takeover')
      const saved = await checkpoint()
      await key('Enter')
      await tick(20)
      assert.deepEqual(await checkpoint(), saved)
      await key('Enter')
      await key('ArrowRight', 31)
      await key('Escape')
      const after = await checkpoint()
      assert.ok(after.ticks > saved.ticks)
      assert.ok(after.world.rocks[1].x > saved.world.rocks[1].x + 50)
      console.log(engine, 'Sub-frame roll tap and keyboard takeover of the same rock passed')
    },
    { entry, pads: [0], native: true },
  )
  await browserCheck(
    engine,
    async ({ page, tick, storage, pad, key, shot }) => {
      const checkpoint = async () => decode((await storage())[campaignKey(0)])
      const plug = async (pads, layout = []) =>
        page.evaluate(
          ({ pads, layout }) => {
            window.fixture.pads = pads
            window.fixture.layout = layout
            window.fixture.tick(3)
          },
          { pads, layout },
        )
      const signal = async (type) =>
        page.evaluate((type) => {
          window.dispatchEvent(
            type === 'pagehide' ? new PageTransitionEvent(type, { persisted: false }) : new Event(type),
          )
        }, type)
      const audio = async (state) =>
        page.waitForFunction(
          (s) => window.fixture.audio.length === 1 && window.fixture.audio[0].state === s,
          state,
          { timeout: 3000, polling: 12 },
        )
      await page.mouse.click(31, 18)
      await replay(page, stage.trace)
      await audio('running')
      const armed = await checkpoint()
      assert.equal(armed.world.rocks[0].job, 'Selector')
      assert.equal(armed.world.slots[0], 2)
      await shot(dir + '/braced')
      const stopped = await page.evaluate(() => {
        const f = window.fixture
        window.TeleOS.suspended = true
        window.dispatchEvent(new Event('blur'))
        window.dispatchEvent(new Event('teleos:suspend'))
        f.buttons[1] = [0, 1, 5, 9, 15]
        const n = f.count
        f.tick(322)
        return f.count - n
      })
      assert.equal(stopped, 0)
      await audio('suspended')
      const asleep = await checkpoint()
      await page.evaluate(() => {
        const f = window.fixture
        window.TeleOS.suspended = false
        f.layout = [1]
        window.dispatchEvent(new Event('focus'))
        window.dispatchEvent(new Event('teleos:resume'))
        f.tick(73)
        f.buttons[1] = []
        f.tick(3)
      })
      await audio('running')
      await signal('teleos:close')
      assert.deepEqual(
        await checkpoint(),
        asleep,
        'held input or elapsed time changed the suspended checkpoint',
      )
      await shot(dir + '/resume')
      await pad(1, 2, 1) // Switch A returns from pause
      await plug([1, 2, 3], [1])
      await pad(0, 2, 2) // drop in on seat 3
      await tick(11)
      await shot(dir + '/drop-in')
      await plug([2, 3])
      await audio('suspended')
      const lost = await checkpoint()
      assert.ok(lost.ticks > asleep.ticks)
      assert.equal(lost.world.rocks[0].job, 'Selector')
      await tick(45)
      await signal('teleos:close')
      assert.deepEqual(await checkpoint(), lost)
      await shot(dir + '/lost')
      await plug([1, 2, 3], [1])
      await pad(1, 2, 1)
      await audio('running')
      await pad(1, 2, 1)
      await plug([2, 3])
      await audio('suspended')
      await pad(1, 2, 3) // Standard B continues without the missing seat
      await pad(0, 2, 3) // a guest cannot resume the shared pause menu
      await pad(0, 2, 2) // the lowest remaining seat now leads
      await pad(4, 2, 3) // previous rock takes over the job
      await pad(13, 2, 3)
      await pad(9, 2, 3)
      const recovered = await checkpoint()
      assert.equal(recovered.world.slots[0], 1, 'another player could not adjust the latched selector')
      assert.equal(recovered.world.rocks[0].job, 'Selector')
      await signal('teleos:suspend')
      await plug([0, 2], [0])
      await signal('teleos:resume')
      await tick(4)
      await audio('suspended')
      await pad(1, 2, 0) // new Switch controller takes the job
      await pad(1, 2, 0)
      await pad(13, 2, 0)
      await signal('pagehide')
      const swapped = await checkpoint()
      assert.equal(swapped.world.slots[0], 0)
      assert.equal(swapped.world.rocks[0].job, 'Selector')
      await page.reload()
      await plug([3])
      const press = async (...keys) => {
        for (const k of keys) await pad(k, 2, 3)
      }
      await press(0, 0, 0, 0)
      await shot(dir + '/solo')
      await press([8, 9], 12, 9)
      const solo = await checkpoint()
      assert.equal(solo.world.slots[0], 1)
      assert.equal(solo.world.rocks[0].job, 'Selector')
      assert.ok(solo.ticks > swapped.ticks)
      await press(13, 13, 13, 13, 0, 14, 0)
      assert.equal(await page.evaluate(() => window.fixture.managers), 1)
      await shot(dir + '/players')
      await press(1, 13, 13, 0) // reset
      assert.equal((await checkpoint()).world.rocks[0].job, '')
      await press(9, 13, 13, 13, 13, 13, 0, 4, 4)
      await shot(dir + '/remap')
      await press(13, 0, 13)
      await pad(0, 56, 3)
      assert.deepEqual(JSON.parse((await storage())[prefKey]).mapping, [1, 0, 2, 3, 4, 5, 6])
      await shot(dir + '/changed')
      await press(13, 13, 13, 13, 13, 13, 1, 15, 1)
      assert.deepEqual(JSON.parse((await storage())[prefKey]).mapping, [0, 1, 2, 3, 4, 5, 6])
      console.log(
        engine,
        'Disconnect, reconnect, fewer seats, reassignment, 1P reload, reset, remap, native controller request and Web Audio OK',
      )
    },
    { entry, pads: [1, 3], native: true },
  )
  await browserCheck(
    engine,
    async ({ page, pad, storage, tick, shot }) => {
      await replay(page, party.trace)
      const files = () =>
        storage().then((values) =>
          Object.fromEntries(Object.entries(values).filter(([k]) => k.startsWith('splitstone.campaign.'))),
        )
      const before = await files()
      assert.equal(Object.keys(before).length, 12)
      await pad(15, 48)
      await page.evaluate(() => {
        window.dispatchEvent(new Event('blur'))
        window.dispatchEvent(new Event('teleos:suspend'))
        window.fixture.tick(200)
        window.dispatchEvent(new Event('focus'))
        window.dispatchEvent(new Event('teleos:resume'))
        window.fixture.tick(4)
      })
      await pad(13)
      await pad(13)
      await pad(0) // restart round
      await tick(47)
      await shot(dir + '/round-reset')
      await page.evaluate(() => {
        window.dispatchEvent(new Event('teleos:close'))
        window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))
      })
      assert.deepEqual(await files(), before)
      await pad(9)
      await pad(12)
      await pad(0)
      await pad(1)
      assert.deepEqual(await files(), before)
      console.log(engine, 'All six files and six backups untouched by Arcade suspend, reset, close and quit')
    },
    { entry, pads: [0], native: true },
  )
}
