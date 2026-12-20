import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
import { campaignKey, decode } from '../src/saves.ts'
import { browserCheck } from './browser.mjs'

export async function transfers(engine, entry) {
  const folder = '.work/' + engine + '-transfer'
  await mkdir(folder, { recursive: true })
  await browserCheck(
    engine,
    async ({ page, tick, key, shot, storage }) => {
      const next = (...keys) => keys.reduce((p, k) => p.then(() => key(k)), Promise.resolve())
      const click = async (id) => {
        const rect = await page.locator('#' + id).boundingBox()
        assert.ok(rect, id)
        await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2)
      }
      const choose = async () => {
        const [picker] = await Promise.all([
          page.waitForEvent('filechooser', { timeout: 5000 }),
          click('read-file'),
        ])
        return picker
      }
      const use = async (picker, value) => {
        await picker.setFiles({
          name: 'Party.json',
          mimeType: 'application/json',
          buffer: Buffer.from(value),
        })
        // Capture the result after the page's asynchronous File.text() settles.
        await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 30)))
        await tick(3)
      }
      const screen = async (on) => {
        await page.evaluate((b) => {
          window.TeleOS.fullscreen = b
          document.documentElement.toggleAttribute('data-teleos-fullscreen', b)
          window.dispatchEvent(new CustomEvent('teleos:fullscreenchange', { detail: { fullscreen: b } }))
        }, on)
        await tick(2)
        assert.equal(await page.locator('#read-file').isVisible(), !on)
      }
      await next('Enter', 'Enter', 'Enter')
      await page.keyboard.type('Mesa and Sons')
      await next('Enter', 'KeyE', 'Enter')
      const file = campaignKey(0),
        old = await storage()
      assert.equal(decode(old[file]).name, 'Mesa and Sons')
      await screen(true)
      await shot(folder + '/fullscreen')
      await screen(false)
      await shot(folder + '/manage')
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 5000 }),
        click('write-file'),
      ])
      assert.equal(download.suggestedFilename(), 'Splitstone-Mesa-and-Sons.json')
      const raw = await readFile(await download.path(), 'utf8')
      assert.equal(raw, old[file])
      await use(await choose(), '{not JSON')
      await shot(folder + '/rejected')
      assert.deepEqual(await storage(), old)
      await use(await choose(), raw)
      assert.equal(await page.locator('#read-file').isVisible(), false)
      await shot(folder + '/preview')
      await next('Enter', 'KeyF')
      assert.deepEqual(await storage(), old)
      const stale = await choose()
      await next('KeyE', 'ArrowRight', 'KeyF')
      await use(stale, raw)
      assert.equal(await page.locator('#read-file').isVisible(), true)
      assert.deepEqual(await storage(), old)
      await use(await choose(), raw)
      await screen(true)
      await next('Enter', 'Escape')
      assert.deepEqual(await storage(), old)
      await next('KeyF')
      await screen(false)
      await use(
        await choose(),
        JSON.stringify({
          ...JSON.parse(raw),
          version: 1,
          previous: undefined,
          reached: undefined,
          name: 'Reprise',
        }),
      )
      await shot(folder + '/migration')
      await next('ArrowRight', 'Enter')
      const after = await storage()
      assert.equal(decode(after[campaignKey(1)]).name, 'Reprise')
      assert.equal(after[file], old[file])
      assert.equal(after[file + '.good'], old[file + '.good'])
      await shot(folder + '/restored')
      console.log(
        engine,
        'Export, reject, preview, cancel, stale picker, fullscreen safety, v1 migration to file 2 OK',
      )
    },
    { entry, native: true },
  )
}
for (const engine of ['chromium', 'webkit']) await transfers(engine, process.argv[2])
