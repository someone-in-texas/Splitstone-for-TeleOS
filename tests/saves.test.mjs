import test from 'node:test'
import assert from 'node:assert/strict'
import { App } from '../src/app.ts'
import { Files, journey, campaignKey, decode, freezeRoom } from '../src/saves.ts'
import { arcadeKey } from '../src/arcade/hub.ts'
import { K, start } from './pilot.mjs'
import { streams } from '../src/input.ts'
function memory() {
  const rows = new Map()
  return {
    rows,
    getItem: (k) => rows.get(k) ?? null,
    setItem: (k, v) => rows.set(k, v),
    removeItem: (k) => rows.delete(k),
  }
}
function driver(app) {
  let last = []
  const tick = (k = 0, n = 1) => {
    const held = Array.isArray(k) ? k : [k]
    for (let i = 0; i < n; i++) {
      app.tick(streams(held, last))
      last = held
    }
  }
  const press = (k) => {
    tick(k)
    tick()
  }
  return { tick, press }
}
test('Exactly six named files, no campaign writes from arcade or wardrobe', () => {
  const io = memory(),
    a = new App(io),
    { press, tick } = driver(a)
  press(K.a)
  press(K.a)
  for (let i = 0; i < 6; i++) {
    if (i) press(i === 3 ? K.down : K.right)
    if (i === 3) press(K.right)
    press(K.a)
    for (const k of 'Ridge ' + (i + 1)) assert.equal(a.type(k), true)
    press(K.a)
    assert.equal(a.mode, 'camp')
    press(K.b)
    assert.equal(a.mode, 'files')
    assert.equal(a.files.load(i).data.name, 'Ridge ' + (i + 1))
  }
  assert.equal(a.files.store(6, journey('Seven')), false)
  assert.equal(io.rows.size, 12)
  const before = new Map(io.rows)
  press(K.b)
  press(K.right)
  press(K.a)
  assert.equal(a.mode, 'arcade')
  press(K.a)
  press(K.a)
  assert.equal(a.mode, 'play')
  tick(K.right, 130)
  press(K.menu)
  a.save()
  press(K.down)
  press(K.down)
  press(K.a)
  assert.equal(a.mode, 'play')
  tick(0, 6800)
  assert.equal(a.hub.mode, 'results')
  a.save()
  assert.ok(io.getItem(arcadeKey))
  press(K.b)
  press(K.b)
  assert.equal(a.index, 1)
  press(K.right)
  press(K.a)
  assert.equal(a.mode, 'closet')
  press(K.right)
  press(K.hit)
  press(K.b)
  press(K.menu)
  assert.equal(a.mode, 'home')
  for (const [k, v] of before) assert.equal(io.getItem(k), v)
})
test('Corrupt data, backup recovery, bad imports, migration and failed saves', () => {
  const io = memory(),
    a = new App(io),
    f = journey('West')
  assert.equal(a.files.store(0, f), true)
  f.name = 'East'
  a.files.store(0, f)
  const key = campaignKey(0)
  io.setItem(key, 'broken')
  assert.equal(a.files.load(0).data.name, 'West')
  assert.equal(a.files.load(0).recovered, true)
  assert.equal(a.library.inspect('junk'), false)
  assert.equal(a.library.inspect(JSON.stringify({ ...f, name: '  ' })), false)
  assert.equal(a.library.inspect(JSON.stringify({ ...f, version: 100 })), false)
  const old = JSON.stringify({ ...f, version: 1, previous: undefined, reached: undefined })
  assert.equal(a.library.inspect(old), true)
  assert.equal(a.library.incoming.name, 'East')
  assert.equal(a.library.incoming.version, 2)
  assert.equal(io.getItem(key), 'broken')
  io.setItem = () => {
    throw new Error('Quota')
  }
  assert.equal(a.files.store(0, f), false)
  assert.match(a.files.message, /failed/)
  assert.equal(a.files.load(0).data.name, 'West')
  assert.equal(a.files.erase(0), true)
  assert.equal(a.files.load(0).data, null)
})
test('Reload with a different controller count preserves the job and no ownership', () => {
  const p = start('carbon.midnight', [0, 1, 2, 3])
  p.go(202)
  p.press(K.b)
  p.press(K.up)
  const f = journey('Test')
  f.node = f.previous = p.g.def.id
  f.reached.push(f.node)
  f.world = freezeRoom(p.g.w)
  const io = memory(),
    files = new Files(io)
  assert.equal(files.store(2, f), true)
  const loaded = files.load(2).data
  const a = new App(io)
  a.crew.join(3, 0)
  a.choose(2, loaded)
  assert.deepEqual(a.crew.seats, [-1, -1, -1, 0])
  assert.equal(a.run.w.rocks[0].job, 'Selector')
  assert.equal(a.run.w.slots[0], 2)
  a.disconnect([3])
  assert.equal(a.mode, 'lost')
  driver(a).press(K.b)
  assert.equal(a.crew.count, 1)
  assert.equal(a.run.w.rocks[0].job, 'Selector')
  assert.equal(a.mode, 'pause')
  const v = JSON.parse(io.getItem(campaignKey(2)))
  v.world.rocks[0].x = -250
  assert.equal(decode(JSON.stringify(v)), null)
})
test('Overwrite preview and two-stage deletion default to keeping the file', () => {
  const io = memory(),
    a = new App(io),
    { press } = driver(a)
  a.files.store(0, journey('Sal'))
  press(K.a)
  press(K.a)
  const f = journey('Perry')
  assert.ok(a.library.inspect(JSON.stringify(f)))
  press(K.a)
  assert.equal(a.files.load(0).data.name, 'Sal')
  a.library.inspect(JSON.stringify(f))
  press(K.down)
  press(K.a)
  assert.equal(a.files.load(0).data.name, 'Perry')
  press(K.hit)
  press(K.up)
  press(K.a)
  press(K.right)
  press(K.a)
  assert.equal(a.library.mode, 'eraseAgain')
  press(K.a)
  assert.ok(a.files.load(0).data)
})
test('The clothes of a save never become the template for other files', () => {
  const io = memory(),
    a = new App(io),
    { press } = driver(a)
  press(K.a)
  press(K.a)
  press(K.a)
  press(K.a)
  const before = JSON.stringify(a.party)
  press(K.down)
  press(K.a)
  press(K.right)
  press(K.menu)
  assert.equal(a.mode, 'camp')
  assert.notEqual(JSON.stringify(a.party), before)
  press(K.b)
  press(K.right)
  press(K.a)
  press(K.a)
  assert.equal(JSON.stringify(a.party), before)
})

test('An interrupted campaign remains exportable in memory after a quota failure', () => {
  const io = memory(),
    a = new App(io),
    { press, tick } = driver(a)
  press(K.a)
  press(K.a)
  press(K.a)
  press(K.a)
  press(K.a)
  const previous = io.getItem(campaignKey(0))
  const setter = io.setItem
  io.setItem = () => {
    throw new Error('Quota exceeded')
  }
  tick(K.right, 53)
  press(K.menu)
  press(K.up)
  press(K.a)
  assert.equal(a.mode, 'home')
  assert.equal(io.getItem(campaignKey(0)), previous)
  assert.match(a.files.message, /memory only/)
  press(K.a)
  const slot = a.library.rows[0]
  assert.ok(slot.volatile)
  assert.ok(slot.data.world.rocks[0].x > 140)
  assert.ok(decode(JSON.stringify(slot.data)))
  io.setItem = setter
  press(K.a)
  press(K.a)
  assert.equal(a.mode, 'play')
  assert.equal(a.files.message, '')
  assert.equal(a.files.load(0).data.world.rocks[0].x, slot.data.world.rocks[0].x)
  assert.equal(io.getItem(campaignKey(0) + '.good'), previous)
})
test('A session started without storage cannot silently overwrite a file when storage returns', () => {
  const io = memory(),
    files = new Files(io),
    key = campaignKey(2),
    old = journey('Mesa')
  files.store(2, old)
  const get = io.getItem
  io.getItem = () => {
    throw new Error('Blocked')
  }
  assert.equal(files.store(2, journey('Guest'), true), false)
  assert.equal(files.load(2).volatile, true)
  io.getItem = get
  assert.equal(files.store(2, journey('Guest'), true), false)
  assert.equal(decode(get(key)).name, 'Mesa')
  assert.equal(files.load(2).data.name, 'Guest')
  assert.equal(files.erase(2), false)
  assert.equal(decode(get(key)).name, 'Mesa')
})

test('Moving and confirming together always reads the visible card. A dangerous choice needs a separate tap.', () => {
  const io = memory(),
    app = new App(io),
    { press } = driver(app)
  app.files.store(1, journey('Full'))
  press(K.a)
  press(K.a)
  press(K.right | K.a)
  assert.equal(app.library.mode, 'manage')
  assert.equal(app.library.slot, 1)
  press(K.up)
  press(K.a)
  press(K.right | K.a)
  assert.equal(app.library.mode, 'erase')
  press(K.a)
  press(K.left | K.a)
  assert.equal(app.library.mode, 'eraseAgain')
  press(K.b)
  assert.equal(app.files.load(1).data.name, 'Full')
  press(K.left | K.a)
  assert.equal(app.library.mode, 'name')
  assert.equal(app.library.slot, 0)
})
test('A stale import or erase is blocked after another window writes that slot', () => {
  const io = memory(),
    app = new App(io),
    other = new Files(io),
    { press } = driver(app)
  app.files.store(0, journey('Before'))
  press(K.a)
  press(K.a)
  app.library.inspect(JSON.stringify(journey('Proposal')))
  other.store(0, journey('After'))
  press(K.right)
  press(K.a)
  assert.equal(app.library.mode, 'preview')
  assert.equal(app.library.choice, 0)
  assert.equal(app.library.rows[0].data.name, 'After')
  assert.equal(other.load(0).data.name, 'After')
  assert.match(app.library.problem, /changed/)
  press(K.b)
  press(K.hit)
  press(K.up)
  press(K.a)
  press(K.right)
  press(K.a)
  other.store(0, journey('Even newer'))
  press(K.right)
  press(K.a)
  assert.equal(other.load(0).data.name, 'Even newer')
  assert.equal(app.library.rows[0].data.name, 'Even newer')
})
test('Two live windows never clobber the newer party, including on repeated saves or close', () => {
  const io = memory(),
    first = new Files(io),
    second = new Files(io)
  first.store(2, journey('First'))
  second.load(2)
  second.store(2, journey('Second'))
  const primary = io.getItem(campaignKey(2)),
    copy = io.getItem(campaignKey(2) + '.good')
  for (const name of ['Mine', 'Still mine', 'Last save']) {
    assert.equal(first.store(2, journey(name), true), false)
    assert.equal(first.load(2).data.name, name)
    assert.equal(first.erase(2), false)
  }
  assert.match(first.message, /changed/)
  assert.equal(io.getItem(campaignKey(2)), primary)
  assert.equal(io.getItem(campaignKey(2) + '.good'), copy)
})
test('A new file and rename both refresh their card if the destination changed while typing', () => {
  const io = memory(),
    app = new App(io),
    other = new Files(io),
    { press } = driver(app)
  press(K.a)
  press(K.a)
  press(K.a)
  other.store(0, journey('First'))
  press(K.a)
  assert.equal(app.library.mode, 'grid')
  assert.equal(app.library.rows[0].data.name, 'First')
  assert.equal(app.library.rows[0].volatile, undefined)
  assert.match(app.library.problem, /changed/)
  press(K.a)
  press(K.down)
  press(K.down)
  press(K.a)
  assert.equal(app.library.mode, 'name')
  other.store(0, journey('Next'))
  press(K.a)
  assert.equal(app.library.rows[0].data.name, 'Next')
  assert.match(app.library.problem, /changed/)
})
