import assert from 'node:assert/strict'
import { browserCheck } from './browser.mjs'
import { prefKey } from '../src/saves.ts'

// Observe real browser samples just before the speakers. A final silent
// gain lets this check run on an actual desktop without making noise.
for (const engine of ['chromium', 'webkit']) {
  await browserCheck(
    engine,
    async ({ page, key, pad, tick, storage }) => {
      await page.evaluate(() => {
        window.meters = []
        window.AudioContext = new Proxy(window.AudioContext, {
          construct(Base, args) {
            const ctx = Reflect.construct(Base, args)
            const sink = ctx.createGain()
            sink.gain.value = 0
            sink.connect(ctx.destination)
            const meter = ctx.createAnalyser()
            meter.fftSize = 2048
            meter.connect(sink)
            Object.defineProperty(ctx, 'destination', { value: meter })
            window.meters.push(meter)
            return ctx
          },
        })
      })
      const listen = async (ms = 610) =>
        page.evaluate(async (time) => {
          const m = window.meters[0],
            data = new Float32Array(m.fftSize)
          let peak = 0,
            energy = 0,
            n = 0
          const end = performance.now() + time
          do {
            window.fixture.tick(1)
            m.getFloatTimeDomainData(data)
            for (const sample of data) {
              peak = Math.max(peak, Math.abs(sample))
              energy += sample * sample
              n++
            }
            await new Promise((r) => setTimeout(r, 16))
          } while (performance.now() < end)
          return { peak, rms: Math.sqrt(energy / n) }
        }, ms)
      const commands = async (...names) => {
        for (const k of names) await key(k)
      }
      const volume = async (k, n) => {
        for (let i = 0; i < n; i++) await key(k)
      }
      await pad(0)
      await tick(4)
      await page.waitForTimeout(170)
      const before = await page.evaluate(() => window.meters[0].context.state)
      await page.mouse.click(14, 28)
      await page.waitForFunction(
        () => window.meters.length === 1 && window.meters[0].context.state === 'running',
        null,
        { polling: 15, timeout: 3000 },
      )
      const music = await listen(1180)
      assert.ok(music.rms > 0.004 && music.peak < 0.88)
      await commands('ArrowUp', 'Enter', 'r')
      for (let i = 0; i < 3; i++) {
        await volume('ArrowLeft', 10)
        if (i < 2) await key('ArrowDown')
      }
      const prefs = JSON.parse((await storage())[prefKey])
      assert.deepEqual([prefs.ui, prefs.music, prefs.effects], [0, 0, 0])
      await listen(610)
      await commands('ArrowDown', 'ArrowUp')
      const silence = await listen(380)
      assert.ok(silence.peak < 0.00001)
      await volume('ArrowRight', 7)
      const ui = await listen(285)
      assert.ok(ui.peak > 0.003)
      await volume('ArrowLeft', 8)
      await key('ArrowUp')
      await volume('ArrowRight', 7)
      await commands('Backspace', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter')
      await listen(700)
      const dressing = await listen(350)
      assert.ok(dressing.peak < 0.00001)
      await key('Space', 8)
      const effects = await listen(700)
      assert.ok(effects.peak > 0.005)
      assert.equal(await page.evaluate(() => window.meters.length), 1)
      const levels = { music, silence, ui, dressing, effects }
      console.log(
        engine,
        'audio with gamepad alone:',
        before,
        '• measured peaks',
        Object.fromEntries(Object.entries(levels).map(([k, s]) => [k, s.peak.toFixed(5)])),
      )
    },
    { entry: process.argv[2], pads: [0] },
  )
}
