// Test the same offline log that TeleOS opens, including narrow browser windows.
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { browserCheck } from './browser.mjs'
const entry = process.argv[2] || 'site/developer-log.html'
await mkdir('.work/verified', { recursive: true })
for (const engine of ['webkit', 'chromium']) {
  await browserCheck(
    engine,
    async ({ page, shot }) => {
      const reports = []
      const spoilers = page.locator('details')
      assert.ok((await spoilers.count()) >= 5)
      assert.equal(await page.locator('details[open]').count(), 0)
      for (const width of [320, 412, 760, 768, 1024, 1280, 1920]) {
        await page.setViewportSize({ width, height: width < 800 ? 820 : Math.round((width * 9) / 16) })
        const report = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          images: [...document.images]
            .filter((i) => !i.complete || !i.naturalWidth || !i.alt)
            .map((i) => i.src),
          count: document.images.length,
          clipped: [...document.querySelectorAll('h1,h2,td,th,figure,summary,p,li')]
            .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
            .map((n) => n.textContent.slice(0, 40)),
        }))
        assert.equal(report.width, width, JSON.stringify({ engine, width, report }))
        assert.deepEqual(report.images, [])
        assert.deepEqual(report.clipped, [], JSON.stringify({ engine, width, report }))
        reports.push(report.width)
        if ([412, 768, 1280].includes(width)) await shot('.work/verified/log-' + engine + '-' + width)
      }
      for (const item of await spoilers.all()) {
        const button = item.locator('summary').first()
        await button.focus()
        await page.keyboard.press('Enter')
        assert.equal(await item.evaluate((el) => el.open), true)
        await page.keyboard.press('Space')
        assert.equal(await item.evaluate((el) => el.open), false)
      }
      console.log(engine, 'log widths', reports.join(', '), await spoilers.count(), 'keyboard reveals')
    },
    { entry, fast: false },
  )
}
