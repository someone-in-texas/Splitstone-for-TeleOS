import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
import { browserCheck } from './browser.mjs'
import { decode } from '../src/saves.ts'

// Some browsers expose getGamepads, but throw SecurityError on every read.
// Also withhold storage and Web Audio. A named in-memory file must still
// accept both keyboards, save an actual move and export through the UI.
const entry = process.argv[2] || 'site/index.html'
await mkdir('.work/restricted', { recursive: true })
for (const engine of ['webkit', 'chromium']) {
  await browserCheck(
    engine,
    async ({ page, key, shot }) => {
      async function use(...keys) {
        for (const k of keys) await key(k)
      }
      await use('Enter', 'Enter', 'Enter')
      await page.keyboard.type('Echo')
      await use('Enter', 'h', 'Enter')
      await key('ArrowRight', 26)
      await key('l', 17)
      await use('Escape', 'ArrowUp', 'Enter', 'Enter', 'f')
      await shot('.work/restricted/' + engine)
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 5000 }),
        page.locator('#write-file').click({ timeout: 4000 }),
      ])
      const f = decode(await readFile(await download.path(), 'utf8'))
      assert.equal(f?.name, 'Echo')
      assert.equal(f.node, 'river.catch')
      assert.ok(f.world.rocks[0].x > 75)
      assert.ok(f.world.rocks[1].x > 87)
      console.log(
        engine,
        'keyboard play and export after denied controller and storage access with audio unavailable',
      )
    },
    { entry, restricted: true },
  )
}
