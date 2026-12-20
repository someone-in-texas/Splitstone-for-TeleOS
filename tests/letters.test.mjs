import { chapterRoom, encore } from './chapter-pilot.mjs'
import { amberRoom } from './amber-pilot.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { K, start } from './pilot.mjs'
import { session } from './session.mjs'
import { findPrint, findTour, letterRoom, pilotCurrent } from './letter-pilot.mjs'
import { souvenirs, collection, flecks } from '../src/collection.ts'
import { completeStory, chapterReady } from '../src/journey.ts'
import { letters, firstLetter, lastLetter } from '../src/play/letters.ts'
import { findRoom, rooms } from '../src/play/levels.ts'
import { waterway, traceBoat } from '../src/play/current.ts'
import { impression, pressX } from '../src/play/proof.ts'
import { pumpX, ferry } from '../src/play/spillway.ts'
import { shower, bells } from '../src/play/rain.ts'
import { decode, campaignKey, freezeRoom, journey } from '../src/saves.ts'

for (const [crew, route] of [
  [[3], 'graphite'],
  [[1, 3], 'diamond'],
  [[0, 1, 3], 'graphite'],
  [[0, 1, 2, 3], 'diamond'],
]) {
  test('Both stories, all discoveries, no perks • ' + route + ' • seats ' + crew, () => {
    const s = session(crew)
    s.campaign(route, '', true)
    const file = () => decode(s.data.get(campaignKey(0)))
    const old = file()
    assert.ok(chapterReady(old))
    assert.ok(!completeStory(old))
    assert.equal(old.node, 'river.encore')
    s.chapter2()
    const ending = file()
    assert.ok(completeStory(ending))
    assert.equal(ending.cleared.length, 53)
    assert.ok(ending.finished && !chapterReady(ending))
    assert.equal(ending.node, lastLetter)
    for (const k of ['party', 'route', 'club', 'lamps', 'bars']) assert.deepEqual(ending[k], old[k], k)
    for (const k of ['cleared', 'reached', 'flags'])
      assert.ok(
        old[k].every((id) => ending[k].includes(id)),
        k,
      )
    for (const [id, time] of Object.entries(old.best)) assert.equal(ending.best[id], time)
    for (let stage = 7; stage <= 9; stage++) {
      assert.ok(collection(ending, stage).complete)
      assert.equal(collection(ending, stage).hat, 20 + stage)
    }
    assert.equal(souvenirs(ending).length, 30)
    assert.equal(
      s.measure.reduce((n, r) => n + r.amber, 0),
      117,
    )
    s.press(K.a)
    assert.equal(s.app.mode, 'camp')
    s.press(K.a)
    assert.ok(s.app.journey.replay)
    assert.equal(s.app.run.def.id, lastLetter)
    letterRoom(s.pilot())
    assert.equal(s.app.mode, 'camp')
    assert.equal(file().xp, ending.xp)
  })
}

for (const [route, other] of [
  ['graphite', 'diamond'],
  ['diamond', 'graphite'],
]) {
  test('A return via ' + other + ' fills all 56 rooms without changing either ending', (t) => {
    const s = session()
    s.campaign(route, '', true)
    s.chapter2()
    const { app, press } = s
    const ending = decode(s.data.get(campaignKey(0)))
    // From the second credits, open the map and wrap from stage 9 to stage 4.
    for (const key of [K.a, K.down, K.down, K.a, K.right, K.right, K.right, K.right]) press(key)
    assert.equal(app.camp.stage, 4)
    t.mock.method(Math, 'random', () => 0.415)
    press(K.a)
    assert.equal(app.run.def.id, 'carbon.fork')
    for (let i = 0; i < 7; i++) {
      assert.ok(app.journey.replay)
      if (i > 0) assert.equal(app.journey.route, other)
      const p = s.pilot()
      if (p.g.def.amber) amberRoom(p)
      else chapterRoom(p, other)
      assert.ok(p.g.w.solved, p.desc())
    }
    assert.equal(app.mode, 'camp')
    const restored = session([3], s.data)
    for (let i = 0; i < 4; i++) restored.press(K.a)
    const { f } = restored.app.journey
    assert.equal(restored.app.camp.choices(restored.app)[0], 'Replay Lantern Run')
    assert.ok(restored.app.camp.otherRoute(restored.app))
    for (const key of ['node', 'route', 'finished', 'party', 'club', 'lamps', 'bars'])
      assert.deepEqual(f[key], ending[key])
    assert.equal(f.cleared.length, 56)
    assert.deepEqual(new Set(f.cleared), new Set(rooms.map((r) => r.id)))
    assert.equal(
      rooms.reduce((n, r) => n + flecks(f, r).length, 0),
      121,
    )
    assert.deepEqual(souvenirs(f), souvenirs(ending))
  })
}

test('A finished older file retains its encore until a deliberate departure. The map can start the new story.', () => {
  const old = session()
  old.campaign('diamond')
  const key = campaignKey(0),
    before = old.data.get(key)
  const s = session([0], old.data),
    { app, press } = s
  press(K.a)
  press(K.a)
  press(K.a)
  press(K.a)
  assert.equal(app.mode, 'camp')
  assert.equal(app.camp.choices(app)[0], 'Start Chapter 2')
  press(K.down)
  press(K.down)
  press(K.a)
  assert.equal(app.camp.stage, 6)
  assert.equal(app.camp.node, 4)
  press(K.right)
  assert.equal(app.camp.stage, 7)
  assert.equal(s.data.get(key), before)
  assert.ok(app.camp.canVisit(app, firstLetter))
  assert.ok(!app.camp.canVisit(app, 'karst.bends'))
  press(K.a)
  assert.equal(app.run.def.id, firstLetter)
  assert.equal(app.journey.f.previous, 'river.encore')
  assert.equal(app.journey.replay, false)
  assert.equal(app.journey.f.route, 'diamond')
  assert.equal(app.journey.f.finished, true)
  assert.ok(app.run.w.dialogue.length)
})

test('Replaying the first ending, visiting Puzzle Club and switching controllers preserve a braced ferry', () => {
  const s = session()
  s.campaign('graphite')
  s.chapter2('karst.rafts')
  const p = s.pilot()
  p.talk()
  const { from, sign, pump } = ferry(p.g)
  p.select(from)
  p.go(pumpX(pump, 7, sign))
  p.press(K.b)
  assert.equal(p.r().job, 'Pump')
  const app = s.app,
    press = s.press
  press(K.menu)
  press(K.up)
  press(K.up)
  press(K.a)
  assert.equal(app.mode, 'camp')
  const world = app.files.load(0).data.world
  press(K.roll)
  assert.equal(app.mode, 'club')
  press(K.b)
  assert.equal(app.mode, 'camp')
  press(K.down)
  press(K.down)
  press(K.a)
  assert.equal(app.camp.node, 1)
  press(K.left)
  press(K.up)
  press(K.a)
  assert.equal(app.run.def.id, 'river.encore')
  assert.ok(app.journey.replay)
  encore(s.pilot())
  assert.equal(app.mode, 'camp')
  assert.deepEqual(app.files.load(0).data.world, world)
  app.save()
  const resumed = session([3], s.data)
  for (let i = 0; i < 4; i++) resumed.press(K.a)
  assert.equal(resumed.app.mode, 'play')
  assert.equal(resumed.app.run.w.id, 'karst.rafts')
  assert.equal(resumed.app.run.w.rocks[from].job, 'Pump')
  assert.ok(ferry(resumed.app.run).actor)
})

test('A remix stops before a new story scene and keeps the original checkpoint', () => {
  const s = session()
  s.campaign('diamond')
  s.chapter2('spring.bells')
  const { app, press } = s
  s.pilot().talk()
  press(K.menu)
  press(K.up)
  press(K.up)
  press(K.a)
  const snapshot = app.files.load(0).data.world
  assert.equal(snapshot.id, 'spring.bells')
  press(K.down)
  press(K.down)
  press(K.a)
  press(K.up)
  press(K.a)
  assert.equal(app.run.def.id, 'spring.crown')
  assert.ok(app.journey.replay)
  letterRoom(s.pilot())
  assert.equal(app.mode, 'camp')
  assert.deepEqual(app.files.load(0).data.world, snapshot)
  assert.ok(!completeStory(app.journey.f))
  press(K.a)
  assert.equal(app.run.def.id, 'spring.bells')
  assert.equal(app.run.w.variant, 0)
})
test('A deliberately wrong chart can be repaired, and a saved boat finishes the same voyage', () => {
  const p = start('spring.crossing')
  const c = waterway(p.g.def, 0)
  assert.equal(traceBoat(c, p.g.w).arrived, false)
  p.press(K.hit)
  p.until(() => !p.g.w.step)
  assert.ok(!p.g.w.solved && p.g.w.delay)
  pilotCurrent(p)
  assert.ok(p.g.w.solved)
  const q = start('spring.crossing', [1], undefined, 19)
  q.press(K.hit)
  const f = save(q)
  const r = start(f.node, [3], f.world)
  assert.equal(q.g.w.step, r.g.w.step)
  r.until(() => !r.g.w.step)
  pilotCurrent(r)
  assert.ok(r.g.w.solved)
})
test('Holding one press cannot print a whole invitation', () => {
  const p = start('post.seal')
  p.go(pressX)
  p.press(K.b)
  p.press(K.a)
  assert.equal(p.g.w.delay, 0)
  assert.equal(p.g.w.solved, false)
  assert.ok(save(p))
  p.press(K.b)
  assert.equal(p.r().job, '')
})
test('Letting go of a pump clears its ferry signal and closes the gap', () => {
  const p = start('karst.rafts')
  const { from, to, sign, pump } = ferry(p.g)
  p.select(from)
  p.go(pumpX(pump, 7, sign))
  p.press(K.b)
  assert.ok(p.g.w.pin)
  assert.ok(p.g.ground(to).some((s) => s.kind === 'bridge'))
  p.press(K.b)
  assert.equal(p.g.w.pin, '')
  assert.equal(p.g.w.ping.time, 0)
  assert.ok(!p.g.ground(to).some((s) => s.kind === 'bridge'))
})
test('A missed drop widens the next window, and both duets wait for their players', () => {
  const p = start('spring.bells')
  const current = () => shower(p.g, 0)
  p.select(current().from)
  p.go(bells[current().mark])
  p.until(() => !current().ready)
  const width = current().reach
  p.press(K.hit)
  assert.ok(current().reach > width)
  assert.equal(current().count, 0)
  p.tick(0, 720)
  assert.equal(shower(p.g, 1).count, 0)
  p.until(() => current().ready)
  p.press(K.hit)
  assert.equal(current().count, 1)
  assert.equal(current().reach, width)
  assert.ok(save(p))
  assert.ok(p.g.w.pin)
  p.until(() => !current().flight)
  assert.equal(p.g.w.pin, '')
  assert.equal(p.g.w.ping.time, 0)
})
function save(p, mutate = () => {}) {
  const f = journey('Downstream')
  f.node = f.previous = p.g.def.id
  f.reached = [f.node]
  f.finished = true
  f.world = freezeRoom(p.g.w)
  mutate(f.world)
  return decode(JSON.stringify(f))
}
test('Bad imported routes, stamp layers, pressures and jobs are rejected before drawing', () => {
  for (const [id, corrupt] of [
    ['karst.bends', (w) => (w.slots[0] = 255)],
    ['post.returns', (w) => (w.step = 9)],
    ['post.address', (w) => (w.step = 2)],
    ['post.seal', (w) => (w.delay = 3)],
    ['karst.door', (w) => (w.slots[0] = 4)],
    ['karst.steps', (w) => (w.on[1] = true)],
    ['karst.rafts', (w) => (w.rocks[1].job = 'Pump')],
    ['spring.pipes', (w) => (w.step = 8)],
    ['post.ink', (w) => (w.slots[1] = 3)],
    ['spring.bells', (w) => (w.slots[2] = 18)],
    ['spring.parade', (w) => (w.marked[0] = 1)],
    ['spring.parade', (w) => (w.step = 1)],
  ]) {
    const p = start(id)
    assert.ok(save(p), id)
    assert.equal(save(p, corrupt), null, id)
  }
})
test('Each new room has a single onward link. No save or branch has to replay the first story.', () => {
  assert.equal(letters.length, 18)
  assert.equal(findRoom('river.encore').next, '')
  for (const [i, r] of letters.entries()) {
    assert.equal(findRoom(r.id), r)
    assert.equal(r.stage, Math.floor(i / 6) + 7)
    assert.equal(r.next, letters[i + 1]?.id ?? '')
    assert.equal(r.hints.length, 3)
  }
})
for (const d of letters) {
  test('The Knock Below • ' + d.id + ' • assisted, unassisted and replay', () => {
    for (const [variant, assist] of [
      [0, 0],
      [1, 1],
      [2, 2],
      [47, 0],
      [8485, 2],
    ]) {
      const p = start(d.id, [2], undefined, variant)
      p.g.opt.assist = assist
      p.g.opt.toggle = !!variant
      letterRoom(p)
      assert.equal(p.g.next, d.next)
      assert.equal(p.g.w.deaths, 0, p.desc())
      assert.ok(save(p), p.desc())
    }
  })
}
test('A paper route and an exact woodcut exist even for shuffled presses and river charts', () => {
  for (let variant = 0; variant < 48; variant++) {
    for (const d of letters.filter((d) => d.kind === 'current' || d.kind === 'proof')) {
      if (d.kind === 'current') {
        const chart = waterway(d, variant)
        assert.ok(findTour(chart))
        assert.ok(!traceBoat(chart, start(d.id, [3], undefined, variant).g.w).arrived)
      } else {
        const { g } = start(d.id, [3], undefined, variant)
        assert.ok(findPrint(g))
        assert.ok(!impression(g).exact)
      }
    }
  }
})
