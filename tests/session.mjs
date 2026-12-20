import { letterRoom } from './letter-pilot.mjs'
import assert from 'node:assert/strict'
import { App } from '../src/app.ts'
import { K, streams } from '../src/input.ts'
import { four } from '../src/util.ts'
import { decode, campaignKey } from '../src/saves.ts'
import { drive } from './pilot.mjs'
import { amberRoom } from './amber-pilot.mjs'
import { chapterRoom } from './chapter-pilot.mjs'
import { sortLoads, climbSteps, tune } from './arc-pilot.mjs'

export function session(players = [0], data = new Map(), { menuTicks = 0 } = {}) {
  const store = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  }
  const app = new App(store),
    trace = [],
    marks = [],
    measure = []
  const first = players[0]
  app.connected = four((i) => players.includes(i))
  app.layouts = four(() => 'standard')
  let before = four(() => 0),
    ignore = four(() => 0),
    ticks = 0
  function mark(name) {
    marks.push({ name, tick: ticks })
  }
  // Browser captures need a little time on the menu for the dissolve to
  // finish. Leave the fast simulation and immediate-confirm tests unchanged.
  function menuMark(name) {
    tick(0, menuTicks)
    mark(name)
  }
  function tick(input = 0, n = 1, seat = first) {
    const raw = Array.isArray(input) ? input : four((i) => (i === seat ? input : 0))
    for (let j = 0; j < n; j++) {
      trace.push(raw)
      ticks++
      const live = raw.map((mask, i) => {
        ignore[i] &= mask
        return mask & ~ignore[i]
      })
      app.tick(streams(live, before))
      before = live
      if (app.gated) {
        app.gated = false
        ignore = raw.slice()
        before = four(() => 0)
      }
      if (app.files.message) assert.fail(app.files.message + ' in ' + (app.run?.w.id || app.mode))
      app.audio.length = 0
    }
  }
  function press(input, seat = first) {
    tick(input, 1, seat)
    tick()
  }
  function pilot() {
    return drive(app.run, (held) => tick(held))
  }
  function newParty() {
    press(K.a)
    press(K.a)
    press(K.a)
    assert.equal(app.library.mode, 'name')
    // Controller-only file name. The keyboard starts at OK and L selects A.
    for (const key of [K.prev, K.a, K.right, K.a, K.next, K.a]) press(key)
    assert.equal(app.mode, 'camp')
    assert.equal(app.journey.f.name, 'Ab')
    for (const i of players.slice(1)) press(K.a, i)
    assert.equal(app.crew.count, players.length)
    menuMark('camp')
    press(K.a)
  }
  function campaign(route = 'graphite', stop = '', collect = false) {
    newParty()
    for (let step = 0; step < 48 && app.mode !== 'credits'; step++) {
      if (app.mode === 'camp') press(K.a)
      assert.equal(app.mode, 'play')
      const p = pilot(),
        { g } = p,
        at = ticks
      mark(g.def.id)
      if (g.def.id === stop) return
      if (collect && g.def.amber) amberRoom(p)
      else chapterRoom(p, route, mark)
      assert.ok(g.w.solved, p.desc())
      assert.notEqual(g.next, null, p.desc())
      assert.notEqual(g, app.run)
      if (g.def.bar) assert.ok(g.w.bar, p.desc())
      const saved = decode(data.get(campaignKey(0)))
      assert.ok(saved.cleared.includes(g.def.id))
      measure.push({
        id: g.def.id,
        frames: ticks - at,
        xp: g.w.xp,
        amber: g.def.amber ? g.w.coins.length : 0,
        lanterns: g.def.kind === 'cart' ? g.w.coins.length : 0,
        deaths: g.w.deaths,
      })
    }
    assert.equal(app.mode, 'credits')
    menuMark('credits')
    const f = decode(data.get(campaignKey(0)))
    assert.ok(f.finished)
    assert.equal(f.cleared.length, 35)
    assert.equal(f.route, route)
    assert.ok(f.flags.includes('found.pip'))
    assert.deepEqual(f.bars, [1, 2, 3, 4, 5, 6])
  }
  function chapter2(stop = '') {
    if (app.mode === 'credits') press(K.a)
    for (let i = 0; i < 18; i++) {
      if (app.mode === 'camp') press(K.a)
      assert.equal(app.mode, 'play')
      const p = pilot(),
        { g } = p,
        at = ticks
      mark(g.def.id)
      if (g.def.id === stop) return
      letterRoom(p)
      assert.notEqual(g.next, null, p.desc())
      assert.equal(g.w.deaths, 0, p.desc())
      assert.notEqual(g, app.run)
      const saved = decode(data.get(campaignKey(0)))
      assert.ok(saved.cleared.includes(g.def.id))
      assert.equal(g.w.coins.length, g.def.amber?.length ?? 0, p.desc())
      measure.push({
        id: g.def.id,
        frames: ticks - at,
        xp: g.w.xp,
        amber: g.w.coins.length,
        lanterns: 0,
        deaths: g.w.deaths,
      })
      if (app.mode === 'credits') break
    }
    assert.equal(app.mode, 'credits')
    menuMark('curtain')
    const saved = decode(data.get(campaignKey(0)))
    assert.ok(saved.finished)
    assert.ok(saved.cleared.includes('spring.parade'))
  }
  function arcadeLobby() {
    if (app.mode === 'title') press(K.a)
    assert.equal(app.mode, 'home')
    press(K.down)
    press(K.a)
    for (const i of players.slice(1)) press(K.a, i)
    assert.equal(app.hub.mode, 'lobby')
    menuMark('arcade')
  }
  function arcadeRound(id) {
    assert.equal(app.hub.mode, 'lobby')
    if (app.hub.choice !== 1) press(K.down)
    press(K.a)
    assert.equal(app.hub.mode, 'picker')
    while (Math.floor(app.hub.board / 3) !== Math.floor(id / 3)) press(K.right)
    while (app.hub.board % 3 !== id % 3) press(K.down)
    press(K.a)
    assert.equal(app.hub.mode, 'demo')
    menuMark('demo.' + id)
    press(K.a)
    const p = pilot(),
      a = p.g.arc
    assert.equal(a.id, id)
    mark('round.' + id)
    ;[sortLoads, climbSteps, tune][a.family](p)
    assert.equal(app.mode, 'arcade')
    assert.equal(app.hub.mode, 'results')
    assert.ok(app.hub.book.medals[id] > 0, JSON.stringify(a))
    menuMark('results.' + id)
    measure.push({ id, points: a.score, medal: app.hub.book.medals[id], progress: a.progress })
    press(K.b)
  }
  return {
    app,
    store,
    data,
    trace,
    mark,
    menuMark,
    marks,
    measure,
    tick,
    press,
    pilot,
    newParty,
    campaign,
    chapter2,
    arcadeLobby,
    arcadeRound,
  }
}

export function fillLibrary(s) {
  const { app, press } = s
  press(K.a)
  press(K.a)
  for (let i = 0; i < 6; i++) {
    assert.equal(app.library.slot, i)
    press(K.a)
    press(K.a)
    assert.equal(app.mode, 'camp')
    press(K.b)
    if (i === 2) {
      press(K.down)
      press(K.right)
    } else if (i < 5) press(K.right)
  }
  press(K.b)
  assert.equal(app.mode, 'home')
}
