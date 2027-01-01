import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { browserCheck } from './browser.mjs'
import { campaignKey, decode, wardrobeKey, prefKey } from '../src/saves.ts'
import { defaults, preset } from '../src/looks.ts'
const entry = process.argv[2] || 'site/index.html'
const files = ['Four Friends', 'Night Owls', 'Pogo!', 'Rock-N-Roll', 'Stone 5', 'WWWWWWWWWWWWWW']
for (const engine of ['chromium', 'webkit']) {
  const root = '.work/keyboard/' + engine + '/'
  await mkdir(root, { recursive: true })
  await browserCheck(
    engine,
    async ({ page, key, tick, shot, storage }) => {
      const { keyboard } = page
      const keys = async (...list) => {
        for (const k of list) await key(k)
      }
      const repeat = async (k, n) => {
        for (let i = 0; i < n; i++) await key(k)
      }
      const take = async (name) => {
        await tick(15)
        await shot(root + name)
      }
      const library = async (n) => decode((await storage())[campaignKey(n)])
      await keys('Enter', 'Enter')
      for (const [i, name] of files.entries()) {
        if (i === 3) await key('ArrowDown')
        if (i) await key('ArrowRight')
        await key('Enter')
        if (!i) {
          await take('suggested')
          await key('Backspace')
          await take('cleared')
          await keys('Backspace', 'Escape')
          assert.equal((await storage())[campaignKey(i)], undefined)
          await key('Enter')
        }
        // Typing after navigating the screen keyboard should put Enter
        // back on OK. A stale cursor would insert another character.
        if (i === 1) await key('ArrowUp')
        await keyboard.type(name)
        if (!i) {
          await keyboard.type('x')
          await key('Backspace')
        }
        if (i === 5) await take('name')
        await key('Enter')
        assert.equal((await library(i))?.name, name)
        await key('Backspace')
      }
      await take('six')
      // Rename only one campaign, back out of the permanent erase question.
      await keys('f', 'ArrowDown', 'ArrowDown', 'Enter')
      await keys('ArrowUp', 'Backspace')
      await take('rename-empty')
      await key('Enter')
      assert.equal((await library(5)).name, files[5])
      await keys('f', 'ArrowDown', 'ArrowDown', 'Enter')
      await keyboard.type("Pip's Parcel")
      await keys('Enter', 'f', 'ArrowUp', 'Enter', 'ArrowRight', 'Enter', 'Enter')
      for (const [i, name] of files.entries())
        assert.equal((await library(i))?.name, i === 5 ? "Pip's Parcel" : name)
      await keys('Enter', 'ArrowDown', 'Enter')
      await take('camp')
      await keys('h', 'ArrowDown', 'Enter')
      await take('closet')
      // Save a favorite, test undo and a locked silhouette, rename player one.
      await keys('ArrowRight', 'g', 'f', 'Shift', 'ArrowDown', 'Enter')
      await keys('ArrowUp', 'Backspace')
      await take('rock-empty')
      await keyboard.type('WWWWWWWWW')
      await key('Enter')
      await repeat('ArrowDown', 4)
      await keys('Enter', 'f')
      await take('locked')
      await key('Shift')
      // The second keyboard can fit another rock at the same time.
      await keys('l', 'l', 'l', 'l', 'l', 'l', 'l')
      await keys('k', 'h')
      await key('Backspace')
      await take('second-empty')
      await keyboard.type('Sundown')
      await key('Enter')
      await keys('k', 'h')
      await keyboard.down('l')
      await key('h', 15)
      await tick(32)
      await keyboard.up('l')
      await tick(3)
      await take('slope')
      await keys('y', 'Backspace')
      await take('ready')
      await key('y')
      await keys('ArrowDown', 'Enter', 'ArrowRight')
      await take('fitting-friend')
      await keys('ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter')
      await take('favorite-keep')
      await keys('ArrowRight', 'Enter')
      await take('favorite-load')
      await keys('Shift', 'Backspace', 'ArrowUp', 'Enter')
      const party = (await library(5)).party
      assert.equal(party[0].name, 'WWWWWWWWW')
      assert.equal(party[1].name, 'Sundown')
      assert.deepEqual(party[0].look, preset(1, 0))
      assert.deepEqual(party[1].look, preset(7, 1))
      assert.deepEqual(party[2].look, preset(1, 2))
      const saved = JSON.parse((await storage())[wardrobeKey])
      assert.deepEqual(saved.party[0].look, defaults[0])
      assert.deepEqual(saved.favorites, [party[0].look])
      await take('pair')
      await keys('ArrowUp', 'Enter')
      await tick(129)
      await keyboard.down('d')
      await keyboard.down('l')
      await tick(34)
      await keyboard.up('d')
      await keyboard.up('l')
      await tick(8)
      await key('Tab')
      await take('both')
      await key('Escape')
      await take('pause')
      await keys('f', 'ArrowDown')
      await tick(120)
      await take('guide')
      await keys('Shift', 'r', 'Backspace')
      const run = await library(5)
      assert.ok(run.world?.rocks[0].x > 80)
      assert.ok(run.world.rocks[1].x > 80)
      await keys('ArrowUp', 'Enter', 'ArrowLeft', 'Enter')
      await take('controls')
      await keys('r', 'ArrowDown')
      for (let i = 0; i < 3; i++) {
        await repeat('ArrowLeft', 10)
        await key('ArrowDown')
      }
      await key('Enter')
      await take('quiet')
      await keys('r', 'ArrowDown', 'Enter', 'ArrowDown', 'Enter', 'ArrowDown', 'Enter', 'ArrowDown', 'Enter')
      await take('access')
      await key('Backspace')
      const prefs = JSON.parse((await storage())[prefKey])
      for (const k of ['music', 'effects', 'ui', 'vibration']) assert.equal(prefs[k], 0, k)
      for (const k of ['large', 'outlines', 'reduceMotion', 'reduceFlashes']) assert.equal(prefs[k], true, k)
      await page.reload()
      await tick(6)
      await keys('Enter', 'Enter')
      await take('returns')
      assert.deepEqual((await library(5)).party, party)
      for (const [i, name] of files.entries())
        assert.equal((await library(i))?.name, i === 5 ? "Pip's Parcel" : name)
      // A lobby keeps the title wardrobe and can borrow the shared, saved
      // favorite. Round appearances themselves must never write to that rack.
      const campaigns = Object.fromEntries(
        Object.entries(await storage()).filter(([k]) => k.includes('campaign')),
      )
      await keys('Backspace', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowDown', 'Enter')
      await key('ArrowUp')
      await keyboard.type('Rafter')
      await keys('Enter', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'Backspace', 'ArrowUp', 'Enter')
      const home = (await storage())[wardrobeKey]
      assert.equal(JSON.parse(home).party[0].name, 'Rafter')
      await keys('ArrowLeft', 'Enter', 'h', 'q', 'm')
      await take('favorites')
      await keys('Enter', 'Enter')
      await tick(95)
      await take('borrowed')
      const after = await storage()
      assert.equal(after[wardrobeKey], home)
      assert.deepEqual(
        Object.fromEntries(Object.entries(after).filter(([k]) => k.includes('campaign'))),
        campaigns,
      )
      console.log(
        engine,
        'six names, clear and restore suggestions, rename and erase cancellation, two local keyboards, favorite, undo, slope, dual movement, muted audio and access settings, custom Arcade looks passed',
      )
    },
    { entry, random: true },
  )
}
