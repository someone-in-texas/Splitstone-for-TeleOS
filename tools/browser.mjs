import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
// Real browser and unmodified cartridge. Only the host's clock and the public
// navigator snapshot are simulated. No embedded test route or state injection.
export async function browserCheck(
  engine,
  callback,
  {
    entry = 'site/index.html',
    width = 1280,
    fast = true,
    pads = [],
    layout = [],
    native = false,
    random = false,
    measure = false,
    restricted = false,
  } = {},
) {
  const b = await (engine === 'webkit' ? webkit : chromium).launch({ headless: true })
  const errors = []
  try {
    const server = /^http:\/\/127\.0\.0\.1:\d+\//.test(entry) ? new URL(entry).origin : null
    const context = await b.newContext({
      viewport: { width, height: Math.round((width * 9) / 16) },
      offline: !server,
      acceptDownloads: true,
      serviceWorkers: 'block',
    })
    context.on('page', (page) =>
      page.on('pageerror', (e) => {
        errors.push(e)
        console.error(e.message)
      }),
    )
    context.on('request', (r) => {
      if (/^http/.test(r.url()) && new URL(r.url()).origin !== server)
        errors.push(new Error('Network access ' + r.url()))
    })
    if (server)
      await context.route(/^https?:/, (r) =>
        new URL(r.request().url()).origin === server ? r.continue() : r.abort(),
      )
    const page = await context.newPage()
    await context.addInitScript(
      ({ fast, pads, layout, native, random, measure, restricted }) => {
        // A seeded source of entropy fixes only the Arcade layout draws.
        if (random) {
          let s = 491559
          Math.random = () => {
            s = (Math.imul(s, 1664525) + 1013904223) | 0
            return (s >>> 0) / 4294967296
          }
        }
        const test = (window.fixture = {
          pads,
          layout,
          count: 0,
          rumble: [],
          time: 0,
          buttons: [[], [], [], []],
          axes: Array.from({ length: 4 }, () => [0, 0, 0, 0]),
          frames: [],
          held: [0, 0, 0, 0],
        })
        if (native) {
          test.managers = 0
          test.audio = []
          test.caps = {}
          window.TeleOS = {
            suspended: false,
            fullscreen: false,
            showControllers: () => test.managers++,
            getRumbleCapabilities: (i) =>
              Object.hasOwn(test.caps, i)
                ? test.caps[i]
                : { magnitudeLevels: [0, 0.04, 0.08, 0.1, 0.12, 0.16, 0.21, 0.35, 0.6, 1] },
          }
          const Context = window.AudioContext
          // Keep the actual Web Audio graph and its native clock. Observe lifecycle only.
          window.AudioContext = new Proxy(Context, {
            construct(target, args) {
              const ctx = Reflect.construct(target, args)
              test.audio.push(ctx)
              return ctx
            },
          })
        }
        if (restricted) {
          Object.defineProperty(window, 'localStorage', {
            get: () => {
              throw new DOMException('Storage disabled', 'SecurityError')
            },
          })
          window.AudioContext = undefined
        }
        Object.defineProperty(navigator, 'getGamepads', {
          value: () => {
            test.count++
            if (restricted) throw new DOMException('Controller access disabled', 'SecurityError')
            return [0, 1, 2, 3].map((i) =>
              test.pads.includes(i)
                ? {
                    id: 'Local ' + i,
                    connected: true,
                    index: i,
                    switchLayout: test.layout.includes(i),
                    axes: test.axes[i],
                    buttons: Array.from({ length: 17 }, (_, j) => ({
                      pressed: test.buttons[i].includes(j),
                      value: Number(test.buttons[i].includes(j)),
                    })),
                    vibrationActuator: {
                      playEffect: (_, p) => {
                        test.rumble.push(p)
                        return Promise.resolve()
                      },
                    },
                  }
                : null,
            )
          },
        })
        if (measure && !fast) {
          test.raf = window.requestAnimationFrame.bind(window)
          test.measures = []
          // This wrapper observes callbacks on the browser's own refresh clock.
          window.requestAnimationFrame = (fn) =>
            test.raf((timestamp) => {
              const before = performance.now()
              fn(timestamp)
              test.measures.push([timestamp, before, performance.now() - before])
            })
        }
        if (fast) {
          window.requestAnimationFrame = (f) => test.frames.push(f)
          test.tick = (n, stride = 1) => {
            for (let t = 0; t < n; t++) {
              test.time += (stride * 1000) / 60
              for (const f of test.frames.splice(0)) f(test.time)
            }
          }
        }
      },
      { fast, pads, layout, native, random, measure, restricted },
    )
    await page.goto(/^(http|file)/.test(entry) ? entry : pathToFileURL(resolve(entry)).href)
    const tick = (n) => page.evaluate((n) => window.fixture.tick(n), n)
    const key = async (s, n = 2) => {
      await page.keyboard.down(s)
      await tick(n)
      await page.keyboard.up(s)
      await tick(2)
    }
    const pad = async (buttons, n = 2, i = pads[0] ?? 0) =>
      page.evaluate(
        ({ buttons, n, i }) => {
          const t = window.fixture
          t.buttons[i] = typeof buttons === 'number' ? [buttons] : buttons
          t.tick(n)
          t.buttons[i] = []
          t.tick(2)
        },
        { buttons, n, i },
      )
    const shot = (name) => page.screenshot({ path: name + '.png' })
    const storage = () => page.evaluate(() => ({ ...localStorage }))
    if (fast) await tick(3)
    await callback({ page, key, tick, pad, shot, storage })
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
}
