import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createConnection } from 'node:net'
import { readFile, readdir, mkdir } from 'node:fs/promises'
import { join, extname } from 'node:path'
import { spawnSync } from 'node:child_process'
import { campaignKey, decode } from '../src/saves.ts'
import { browserCheck } from './browser.mjs'

// Run only the compiled cartridge at a nested URL. Nothing outside these
// static files can be served, even if someone else finds the ephemeral port.
const root = process.argv[2] || 'site',
  loopback = '127.0.0.1'
const mime = { '.png': 'image/png', '.js': 'text/javascript', '.html': 'text/html; charset=utf-8' }
const scenes = (await readdir(join(root, 'scenes'))).filter((s) => /^[a-z0-9-]+\.png$/.test(s))
const resources = ['index.html', 'developer-log.html', 'splitstone.js', ...scenes.map((s) => 'scenes/' + s)]
const files = new Map()
for (const f of resources) files.set('/disk/games/' + f, await readFile(join(root, f)))
const misses = []
const server = createServer((req, res) => {
  const data = files.get(req.url)
  if (!data) {
    if (req.url !== '/favicon.ico') misses.push(req.url)
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, { 'Content-Type': mime[extname(req.url)], 'Cache-Control': 'no-store' })
  res.end(data)
})
// Inspect existing listeners before opening ours. Leave them alone.
const before = spawnSync('lsof', ['-nP', '-iTCP', '-sTCP:LISTEN'], { encoding: 'utf-8' })
if (!before.error) console.log('Existing listeners:', before.stdout.trim().split('\n').slice(1).length)
let port
try {
  await new Promise((ok, fail) => server.once('error', fail).listen(0, loopback, ok))
  port = server.address().port
  const entry = 'http://' + loopback + ':' + port + '/disk/games/index.html'
  console.log('Checking', entry)
  await mkdir('.work/static', { recursive: true })
  for (const engine of ['chromium', 'webkit'])
    await browserCheck(
      engine,
      async ({ page, key, storage, shot, tick }) => {
        const id = campaignKey(0)
        const keys = async (...names) => {
          for (const k of names) await key(k)
        }
        const file = async () => decode((await storage())[id])
        await keys('Enter', 'Enter', 'Enter')
        await page.keyboard.type('Mine')
        await keys('Enter', 'Enter')
        await key('ArrowRight', 30)
        await key('Escape')
        assert.equal((await file()).name, 'Mine')
        assert.ok((await file()).world.rocks[0].x > 75)
        // The second window uses the game's real rename UI while the first is paused.
        const guest = await page.context().newPage()
        await guest.goto(entry)
        await guest.bringToFront()
        const advance = () => guest.evaluate(() => window.fixture.tick(3))
        await advance()
        const type = async (k) => {
          await guest.keyboard.down(k)
          await advance()
          await guest.keyboard.up(k)
          await advance()
        }
        for (const k of ['Enter', 'Enter', 'f', 'ArrowDown', 'ArrowDown', 'Enter']) await type(k)
        await guest.keyboard.type('Yours')
        await type('Enter')
        assert.equal(await guest.evaluate((k) => JSON.parse(localStorage[k]).name, id), 'Yours')
        await page.bringToFront()
        await tick(4)
        const expected = await storage()
        assert.equal(decode(expected[id]).name, 'Yours')
        await keys('Enter', 'ArrowLeft', 'Escape', 'ArrowUp', 'Enter', 'Enter', 'f')
        await shot('.work/static/' + engine + '-conflict')
        const [download] = await Promise.all([
          page.waitForEvent('download', { timeout: 5000 }),
          page.locator('#write-file').click({ timeout: 4000 }),
        ])
        assert.equal(decode(await readFile(await download.path(), 'utf8')).name, 'Mine')
        assert.deepEqual(await storage(), expected)
        await page.reload()
        await tick(6)
        await keys('Enter', 'ArrowDown', 'Enter', 'Enter', 'Enter')
        await tick(305)
        await shot('.work/static/' + engine + '-arcade')
        for (const k of [id, id + '.good']) assert.equal((await storage())[k], expected[k])
        await guest.goto(new URL('developer-log.html', entry).href)
        assert.equal(await guest.locator('h1').textContent(), 'Splitstone')
        const images = await guest.evaluate(() =>
          [...document.images].map((i) => [i.getAttribute('src'), i.naturalWidth, i.naturalHeight]),
        )
        assert.equal(images.length, scenes.length)
        for (const [src, w, h] of images) {
          assert.ok(files.has('/disk/games/' + src))
          assert.ok(w >= 640 && h >= 360, src)
        }
        console.log(
          engine,
          'Campaign cross-window conflict, in-memory export, Arcade and',
          images.length,
          'log pictures OK',
        )
      },
      { entry },
    )
  assert.deepEqual(misses, [])
} finally {
  if (server.listening) {
    await new Promise((ok) => {
      server.close(ok)
      server.closeAllConnections()
    })
    const free = await new Promise((ok) => {
      const check = createConnection(port, loopback)
      check.once('error', (e) => ok(e.code === 'ECONNREFUSED'))
      check.once('connect', () => {
        check.destroy()
        ok(false)
      })
    })
    assert.ok(free, 'Temporary port is still listening')
    console.log('Closed and verified port', port)
  }
}
