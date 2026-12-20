import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { session } from '../tests/session.mjs'
import { decode, campaignKey } from '../src/saves.ts'

const folder = process.argv[2]
const s = session([0, 1, 2, 3], new Map(), { menuTicks: 40 })
s.campaign('diamond', '', true)
const originalEnding = structuredClone(s.app.journey.f)
s.chapter2()
if (process.argv.includes('--verify')) {
  const first = decode(await readFile(folder + '/encore.json', 'utf8'))
  assert.deepEqual(first, originalEnding)
  assert.equal(first.cleared.length, 35)
  const save = decode(await readFile(folder + '/ending.json', 'utf8'))
  assert.ok(save)
  assert.equal(save.cleared.length, 53)
  assert.equal(save.cleared.at(-1), 'spring.parade')
  assert.equal(
    s.measure.reduce((n, r) => n + r.amber, 0),
    117,
  )
  assert.equal(
    s.measure.reduce((n, r) => n + r.lanterns, 0),
    89,
  )
  assert.deepEqual(save, s.app.journey.f)
  const interim = decode(await readFile(folder + '/braced.json', 'utf8'))
  assert.equal(interim.world.rocks.filter((r) => r.job === 'Selector').length, 4)
  assert.ok(interim.world.track.time >= 73)
  console.log(
    'Native controller run matched through',
    save.cleared.length,
    'rooms,',
    save.bars.length,
    'bars, 117 flecks, 89 lamps,',
    save.xp,
    'XP and both endings.',
  )
} else {
  let j = 0
  const chunks = s.marks
    .filter((m) =>
      [
        'camp',
        'river.mill',
        'junction',
        'night.relief',
        'gallery.cases',
        'credits',
        'karst.rafts',
        'post.returns',
        'spring.crown',
        'spring.parade',
        'curtain',
      ].includes(m.name),
    )
    .map(({ name, tick }) => {
      const steps = []
      while (j < tick) {
        const masks = s.trace[j++]
        const r = steps.at(-1)
        if (r && r.n < 108 && r.masks.every((k, i) => k === masks[i])) r.n++
        else steps.push({ n: 1, masks })
      }
      return { name, steps }
    })
  assert.equal(j, s.trace.length)
  await writeFile(folder + '/inputs.json', JSON.stringify({ slot: campaignKey(0), chunks }))
}
