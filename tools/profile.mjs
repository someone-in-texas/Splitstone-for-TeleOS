import { browserCheck } from './browser.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { cpus } from 'node:os'
import assert from 'node:assert/strict'
import { session } from '../tests/session.mjs'
import { campaignKey, decode } from '../src/saves.ts'
const output = '.work/timing'
await mkdir(output, { recursive: true })
const engines = process.argv[2] ? [process.argv[2]] : ['webkit', 'chromium']
// Start the four-way duet from an ordinary, input-generated checkpoint.
// Only the disposable Playwright context gets a copy of this save.
const fixture = session([0, 1, 2, 3])
fixture.campaign('diamond')
fixture.chapter2('spring.bells')
const slot = campaignKey(0)
const checkpoint = fixture.data.get(slot)
const lines = decode(checkpoint).world.dialogue.length
for (const engine of engines) {
  const width = Number(process.argv[3] || 1920)
  const report = {}
  for (const mode of ['junction', 'radio', 'lobby', 'bells']) {
    await browserCheck(
      engine,
      async ({ page, shot, storage }) => {
        if (mode === 'bells')
          await page.evaluate(([key, raw]) => localStorage.setItem(key, raw), [slot, checkpoint])
        await page.mouse.click(17, 103)
        const count = await page.evaluate(
          async ({ mode, lines }) => {
            const t = window.fixture
            const raf = () => new Promise((resolve) => t.raf(resolve))
            const set = (buttons) => (t.buttons = buttons)
            const clear = () => set([[], [], [], []])
            const wait = async (ms) => {
              const start = await raf()
              while ((await raf()) - start < ms - 2) {}
            }
            const tap = async (b, seat = 0) => {
              t.buttons[seat] = [b]
              await wait(42)
              clear()
              await wait(42)
            }
            await wait(185)
            for (const b of mode === 'bells' ? [0, 0, 0, 0] : [0, 13, 0]) await tap(b)
            for (const i of [1, 2, 3]) await tap(0, i)
            if (mode === 'bells') {
              for (let i = 0; i < lines; i++) await tap(0)
              await wait(240)
            }
            if (mode === 'junction') {
              for (const b of [12, 0, 0]) await tap(b)
              set([[15], [15], [15], [15]])
              await wait(1110)
              clear()
              await wait(156)
              set([[1], [1], [1], [1]])
              await wait(80)
              clear()
              await wait(90)
              set([[], [12], [13], [13]])
              await wait(80)
              clear()
              await wait(90)
              await tap(6)
              await tap(0)
            }
            if (mode === 'radio') {
              // Start the most crowded layout in untimed practice.
              for (const b of [13, 0, 2, 14, 12, 0, 0]) await tap(b)
              set([[1], [1], [1], [1]])
              await wait(85)
              clear()
              await wait(90)
              await tap(0)
              await wait(200)
            }
            t.measures.length = 0
            return t.count
          },
          { mode, lines },
        )
        await page.waitForTimeout(1220)
        await shot(output + '/' + engine + '-' + mode)
        const { data, polls } = await page.evaluate(
          async ({ mode, count }) => {
            const t = window.fixture,
              until = t.measures[0][1] + 4270
            let k = 0
            let at = performance.now() + 100
            while (performance.now() < until) {
              await new Promise((resolve) => t.raf(resolve))
              if (mode === 'radio' && performance.now() > at) {
                t.buttons = Array.from({ length: 4 }, (_, i) =>
                  k % 2 === 1 ? [] : [(k / 2 + i) % 2 ? 12 : 15],
                )
                at += 126
                k++
              }
            }
            return { data: t.measures, polls: t.count - count }
          },
          { mode, count },
        )
        assert.ok(Math.abs(data.length - polls) <= 1)
        if (mode === 'bells') {
          await page.evaluate(() => {
            window.fixture.buttons[0] = [9]
          })
          await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).world?.t > 0, slot)
          const file = decode((await storage())[slot])
          assert.equal(file.node, 'spring.bells')
          assert.equal(file.world.dialogue.length, 0)
        }
        const samples = data.slice(1)
        const gaps = samples.map((d, i) => d[1] - data[i][1]),
          cost = samples.map((d) => d[2])
        const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length
        const percentile = (arr, f) => arr.slice().sort((a, b) => a - b)[Math.floor(f * arr.length)]
        const fixed = (x) => Math.round(100 * x) / 100
        const summary = {
          frames: samples.length,
          fps: fixed(1000 / mean(gaps)),
          gapMedian: fixed(percentile(gaps, 0.5)),
          gapP95: fixed(percentile(gaps, 0.95)),
          meanMs: fixed(mean(cost)),
          p95Ms: fixed(percentile(cost, 0.95)),
          p99Ms: fixed(percentile(cost, 0.99)),
          gapsOver25: gaps.filter((n) => n > 25).length,
          costOver16: cost.filter((n) => n > 16.67).length,
        }
        console.log(engine, width, mode, summary)
        report[mode] = { summary, data }
      },
      {
        width,
        pads: [0, 1, 2, 3],
        fast: false,
        measure: true,
        native: true,
        entry: process.argv[4] || 'site/index.html',
      },
    )
  }
  await writeFile(
    output + '/' + engine + '-' + width + '.json',
    JSON.stringify({ engine, width, cpu: cpus()[0].model, report }, null, 2),
  )
}
