import { replay } from './trace.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { browserCheck } from './browser.mjs'
import { session, fillLibrary } from '../tests/session.mjs'
import { campaignKey, decode } from '../src/saves.ts'
import { arcadeKey } from '../src/arcade/hub.ts'
import { seeded } from '../src/util.ts'

const args = process.argv.slice(2)
const opt = (name, fallback = '') =>
  args.find((v) => v.startsWith('--' + name + '='))?.split('=')[1] || fallback
const engine = opt('engine', 'chromium'),
  entry = opt('entry', 'site/index.html')
const players = opt('crew', '0').split('').map(Number),
  route = opt('route', 'graphite'),
  arcade = args.includes('--arcade')
const chapter2 = args.includes('--chapter2')
const layout = args.includes('--switch') ? players : []
const dir = opt('out', '.work/' + engine + '-' + players.join('') + '-' + (arcade ? 'arcade' : route))
await mkdir(dir, { recursive: true })

const menuTicks = 40
const s = session(players, new Map(), { menuTicks })
if (arcade) {
  const random = Math.random
  try {
    Math.random = seeded(491559)
    if (args.includes('--six')) fillLibrary(s)
    s.arcadeLobby()
    for (let i = 0; i < 9; i++) s.arcadeRound(i)
    s.tick(0, menuTicks)
  } finally {
    Math.random = random
  }
} else {
  s.campaign(route, '', args.includes('--collect'))
  if (chapter2) s.chapter2()
}
const offsets = {
  'river.catch': 74,
  'river.skips': 121,
  'river.mill': 197,
  'river.sluice': 220,
  'river.wagon': 210,
  'pipes.quarry': 203,
  'pipes.lift': 205,
  'pipes.beetle': 138,
  'pipes.hollow': 240,
  'pipes.reeds': 180,
  'pipes.gantry': 118,
  'invoice.press': 118,
  'invoice.convey': 555,
  'invoice.double': 87,
  'invoice.copies': 243,
  'invoice.scales': 44,
  'invoice.archive': 421,
  'carbon.fork': 32,
  'carbon.soot': 156,
  'carbon.dies': 284,
  'carbon.print': 610,
  'carbon.prism': 136,
  'carbon.facets': 158,
  'carbon.offcut': 616,
  'carbon.interchange': 143,
  'carbon.midnight': 220,
  'carbon.descent': 241,
  'night.first': 330,
  'night.run': 135,
  'night.platform': 401,
  'night.rooftops': 551,
  'night.relief': 1450,
  'night.echo': 155,
  'gallery.cases': 119,
  'gallery.shutters': 123,
  'gallery.sorter': 110,
  'gallery.ride': 395,
  'river.encore': 157,
  'karst.steps': 381,
  'karst.rafts': 226,
  'karst.bends': 274,
  'karst.glass': 538,
  'karst.rain': 220,
  'karst.door': 142,
  'post.returns': 532,
  'post.shelves': 619,
  'post.address': 149,
  'post.rafts': 378,
  'post.ink': 477,
  'post.seal': 221,
  'spring.moss': 405,
  'spring.pipes': 756,
  'spring.crossing': 518,
  'spring.crown': 641,
  'spring.bells': 362,
  'spring.parade': 267,
}
const goals = s.marks.map(({ name, tick }) => ({
  name,
  tick: tick + (offsets[name] || (/^round/.test(name) ? 391 : 0)),
}))
goals.push({ name: 'end', tick: s.trace.length })
await browserCheck(
  engine,
  async ({ page, shot, storage }) => {
    let last = 0,
      calls = 0,
      preArcade
    const start = performance.now()
    await shot(dir + '/title')
    for (const goal of goals) {
      const { name, tick } = goal
      if (tick < last) throw new Error('Unexpected mark order ' + name)
      calls += await replay(page, s.trace, last, tick)
      last = tick
      if (!args.includes('--quick') || ['junction', 'credits', 'curtain', 'results.8', 'end'].includes(name))
        await shot(dir + '/' + name)
      const data = await storage(),
        f = decode(data[campaignKey(0)])
      if (arcade) {
        const protectedData = Object.fromEntries(
          Object.entries(data).filter(([k]) => k.startsWith('splitstone.campaign.')),
        )
        if (!preArcade) {
          preArcade = protectedData
          assert.equal(Object.keys(preArcade).length, args.includes('--six') ? 12 : 0)
        }
        assert.deepEqual(protectedData, preArcade)
        if (name.startsWith('results.')) {
          assert.ok(JSON.parse(data[arcadeKey]).medals[Number(name.split('.')[1])] >= 1)
        }
      } else if (name.includes('.') && !['camp', 'end'].includes(name))
        assert.equal(f?.node, name, name + ' • campaign checkpoint')
      if (!args.includes('--quick')) console.log(name, tick)
    }
    const actual = await storage()
    if (arcade) assert.deepEqual(JSON.parse(actual[arcadeKey]), s.app.hub.book)
    else {
      const done = decode(actual[campaignKey(0)])
      assert.ok(done.finished)
      assert.equal(
        Object.values(done.lamps).reduce((a, b) => a + b, 0),
        89,
      )
      if (args.includes('--collect'))
        assert.equal(
          s.measure.reduce((n, r) => n + r.amber, 0),
          chapter2 ? 117 : 58,
        )
      assert.deepEqual(done, s.app.journey.f)
    }
    const motors = await page.evaluate(() => window.fixture.rumble)
    assert.ok(motors.length > 0)
    for (const f of motors) {
      assert.ok(f.strongMagnitude <= 0.08 && f.weakMagnitude <= 0.16 && f.duration <= 48)
    }
    const result = {
      engine,
      players,
      layout,
      session: arcade ? 'Arcade' : route,
      frames: calls,
      steps: s.trace.length,
      seconds: ((performance.now() - start) / 1000).toFixed(2),
      pulses: motors.length,
      ...(!arcade && {
        amber: s.measure.reduce((n, r) => n + r.amber, 0),
        lanterns: s.measure.reduce((n, r) => n + r.lanterns, 0),
        bars: s.app.journey.f.bars.length,
        xp: s.app.journey.f.xp,
      }),
    }
    await writeFile(dir + '/report.json', JSON.stringify({ ...result, rooms: s.measure }, null, 2))
    console.log(result)
  },
  { entry, pads: players, layout, random: arcade, native: true, width: Number(opt('width', 1280)) },
)
