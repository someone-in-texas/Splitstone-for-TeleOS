import test from 'node:test'
import assert from 'node:assert/strict'
import { openCampaigns } from '../src/portable.ts'
import { Files, campaignKey, journey } from '../src/saves.ts'
import { App } from '../src/app.ts'
import { K, frame } from '../src/input.ts'
import { start } from './pilot.mjs'

function fixture() {
  const rows = Array.from({ length: 6 }, (_, i) => ({ slot: i + 1, token: String(i + 1), status: 'empty' }))
  const entries = new Map()
  const raw = new Map()
  const before = journey('Before')
  const current = journey('Mesa')
  current.world = start(current.node).g.w
  current.world.dialogue = [{ speaker: 'Pip', role: 2, text: 'A seedpod.' }]
  const originals = [
    [JSON.stringify(current), JSON.stringify(before)],
    ['{}', JSON.stringify(before)],
    ['bad', null],
    [null, null],
    [null, null],
    [null, null],
  ]
  let checkpoint,
    eraseCount = 0,
    version = 6
  const api = {
    version: 1,
    capacity: 6,
    schema: 1,
    model: 'independent',
    async list() {
      if (!entries.size) {
        for (const [i, copies] of originals.entries()) {
          if (!copies[0]) continue
          let proposal
          window.dispatchEvent(
            new CustomEvent('teleos:saves-legacy-v1', {
              detail: { slot: i + 1, copies, propose: (v) => (proposal = v) },
            }),
          )
          rows[i].status = proposal.status || 'ready'
          if (proposal.payload)
            entries.set(i + 1, { schema: 1, saveId: 'id' + (i + 1), payload: proposal.payload })
        }
      }
      return structuredClone(rows)
    },
    async read(slot) {
      return { token: rows[slot - 1].token, entry: structuredClone(entries.get(slot)) }
    },
    async write({ slot, token, payload }) {
      const row = rows[slot - 1]
      assert.equal(row.token, token)
      row.token = String(++version)
      row.status = 'ready'
      entries.set(slot, { schema: 1, saveId: 'id' + slot, payload })
      return { token: row.token, saveId: 'id' + slot }
    },
    async erase({ slot, token }) {
      assert.equal(rows[slot - 1].token, token)
      eraseCount++
      entries.delete(slot)
      return (rows[slot - 1] = { status: 'empty', slot, token: String(++version) })
    },
    setCheckpointProvider(fn) {
      checkpoint = fn
    },
  }
  globalThis.window = new EventTarget()
  window.TeleOS = globalThis.TeleOS = { saves: api }
  globalThis.document = { documentElement: { hasAttribute: () => false }, getElementById: () => ({}) }
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => raw.get(k) ?? null,
      setItem: (k, v) => raw.set(k, v),
      removeItem: (k) => raw.delete(k),
    },
  })
  return { api, rows, current, raw, entries, checkpoint: () => checkpoint(), erased: () => eraseCount }
}

test('A campaign keeps its party, room and speaker. Only preferences go to local storage', async () => {
  const t = fixture()
  const store = await openCampaigns()
  const files = new Files(store)
  assert.deepEqual(files.load(0).data, t.current)
  assert.equal(t.entries.get(1).payload.world.dialogue[0].role, '2')
  assert.equal(files.load(1).data.name, 'Before')
  assert(files.load(2).damaged)
  assert(!files.store(2, journey('Protected')))
  assert.equal(files.load(3).data, null)
  for (const xp of [200, 203, 210]) {
    t.current.xp = xp
    assert(files.store(0, t.current))
  }
  assert(await store.flush(0))
  assert.equal(t.entries.get(1).payload.xp, 210)
  store.checkpoint(() => {
    t.current.xp = 300
    files.store(0, t.current)
  })
  await t.api.write(t.checkpoint())
  window.dispatchEvent(new Event('teleos:resume'))
  while (store.waiting) await new Promise((r) => setImmediate(r))
  t.current.xp = 301
  assert(files.store(0, t.current))
  assert(await store.flush(0))
  assert.equal(t.entries.get(1).payload.xp, 301)
  files.write('splitstone.preferences.v1', '{}')
  assert.deepEqual([...t.raw.keys()], ['splitstone.preferences.v1'])
})

test('Removal needs desktop input, a window and host consent. JSON imports use empty slots', async () => {
  const t = fixture()
  const store = await openCampaigns()
  const app = new App(store)
  const lib = app.library
  lib.open(app)
  assert(!lib.inspect(JSON.stringify(journey('Other'))))
  lib.mode = 'manage'
  lib.choice = lib.options().indexOf('Erase file')
  const key = { ...frame(K.a), keyboardConfirm: true }
  lib.handle(app, frame(K.a))
  assert.equal(lib.mode, 'manage')
  window.TeleOS.fullscreen = true
  lib.handle(app, key)
  assert.equal(lib.mode, 'manage')
  window.TeleOS.fullscreen = false
  lib.handle(app, key)
  assert.equal(lib.choice, 0)
  lib.choice = 1
  lib.handle(app, frame(K.a))
  assert.equal(t.erased(), 0)
  lib.handle(app, key)
  while (app.saving) await new Promise((r) => setImmediate(r))
  assert.equal(t.erased(), 1)
  assert.equal(store.getItem(campaignKey(0)), null)
})

test('Only a missing capability or declined adoption can use the original files', async () => {
  const { api } = fixture()
  api.list = async () => {
    throw Object.assign(Error(), { code: 'IO' })
  }
  await assert.rejects(openCampaigns(), { code: 'IO' })
  api.list = async () => {
    throw Object.assign(Error(), { code: 'LEGACY' })
  }
  assert.equal(await openCampaigns(), null)
  api.version = 2
  await assert.rejects(openCampaigns())
  delete globalThis.TeleOS
  assert.equal(await openCampaigns(), null)
})

test('A failed write stays available for emergency export without overwriting the original', async () => {
  const t = fixture()
  const store = await openCampaigns()
  const files = new Files(store)
  const f = files.load(0).data
  t.api.write = async () => {
    throw Object.assign(Error(), { code: 'QUOTA' })
  }
  f.xp = 411
  files.store(0, f, true)
  assert.equal(await store.flush(0), false)
  assert.equal(files.load(0).data.xp, 411)
  assert.equal(t.entries.get(1).payload.xp, 0)
  assert.equal(t.raw.size, 0)
})
