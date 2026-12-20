import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { session } from '../tests/session.mjs'
import { playNight } from '../tests/night-pilot.mjs'
import { browserCheck } from './browser.mjs'
import { replay } from './trace.mjs'
import { readBook, arcadeKey } from '../src/arcade/hub.ts'

const seats = [0, 1, 2, 3],
  s = session(seats, new Map(), { menuTicks: 40 }),
  entry = process.argv[2] || 'site/index.html'
const report = playNight(s)
for (const engine of ['webkit', 'chromium']) {
  const dir = '.work/' + engine + '-party'
  await mkdir(dir, { recursive: true })
  await browserCheck(
    engine,
    async ({ page, storage, shot }) => {
      let last = 0,
        files
      for (const { name, tick } of s.marks) {
        await replay(page, s.trace, last, tick)
        last = tick
        if (!['arcade', 'library'].includes(name)) await shot(dir + '/' + name)
        const data = await storage()
        const now = Object.fromEntries(
          Object.entries(data).filter(([k]) => k.startsWith('splitstone.campaign.')),
        )
        if (!files) {
          files = now
          assert.equal(Object.keys(files).length, 12)
        }
        assert.deepEqual(now, files)
      }
      assert.deepEqual(readBook((await storage())[arcadeKey]), s.app.hub.book)
      console.log(engine, report, 'Six original files and backups preserved')
    },
    {
      entry,
      pads: seats,
      layout: engine === 'webkit' ? [0, 2] : [],
      random: true,
      native: true,
      width: engine === 'webkit' ? 1920 : 1280,
    },
  )
}
