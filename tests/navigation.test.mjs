import test from 'node:test'
import assert from 'node:assert/strict'
import '../tools/canvas.mjs'
import { Ink } from '../src/art/ink.ts'
import { K, defaultMap, frame, sample } from '../src/input.ts'
import { initialOptions } from '../src/settings.ts'
import { prefKey } from '../src/saves.ts'
import { session } from './session.mjs'
import { rooms } from '../src/play/levels.ts'
import { start } from './pilot.mjs'

const arrows = [
  [K.left, -1, 0],
  [K.right, 1, 0],
  [K.up, 0, -1],
  [K.down, 0, 1],
]

// These are the rows on screen, independent of how each menu numbers its cells.
function checkGrid(s, owner, prop, rows, corner) {
  const d = new Ink(640, 360)
  for (const [y, row] of rows.entries()) {
    for (const [x, start] of row.entries()) {
      for (const [key, dx, dy] of arrows) {
        owner[prop] = start
        s.press(key)
        const col = (x + dx + row.length) % row.length,
          line = (y + dy + rows.length) % rows.length
        assert.equal(owner[prop], rows[line][col], prop + ' from ' + start + ' toward ' + key)
        if (corner) {
          s.app.render(d)
          const [px, py] = corner(col, line)
          const rgb = [...d.c.getImageData(px, py, 1, 1).data].slice(0, 3)
          assert.deepEqual(rgb, [255, 198, 93], prop + ' highlight at ' + col + ',' + line)
        }
      }
    }
  }
}

function openCamp() {
  const s = session([1, 3])
  for (let i = 0; i < 4; i++) s.press(K.a)
  assert.equal(s.app.mode, 'camp')
  return s
}

test('The file grid and all forty name keys keep the other coordinate on every edge', () => {
  const s = session()
  s.press(K.a)
  s.press(K.a)
  const lib = s.app.library
  checkGrid(
    s,
    lib,
    'slot',
    [
      [0, 1, 2],
      [3, 4, 5],
    ],
    (x, y) => [38 + x * 198, 65 + y * 126],
  )
  s.press(K.a)
  const keys = Array.from({ length: 4 }, (_, y) => Array.from({ length: 10 }, (_, x) => 10 * y + x))
  checkGrid(s, lib.name, 'cursor', keys)
  assert.equal(lib.name.overwrite, true)
  s.press(K.b)
  s.press(K.hit)
  s.press(K.up)
  assert.equal(lib.options()[lib.choice], 'Import here')
  s.press(K.down)
  assert.equal(lib.choice, 0)
})

test('Camp and perks wrap in place, with shoulders reserved for choosing a rock', () => {
  const s = openCamp(),
    { app, press } = s,
    { camp } = app
  checkGrid(
    s,
    camp,
    'selection',
    [
      [0, 3],
      [1, 4],
      [2, 5],
    ],
    (x, y) => [66 + x * 262, 217 + y * 37],
  )
  camp.selection = 4
  press(K.a)
  assert.equal(camp.page, 'perks')
  checkGrid(
    s,
    camp,
    'perk',
    [
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ],
    (x, y) => [74 + x * 265, 157 + y * 33],
  )
  assert.equal(camp.hero, 0)
  const perk = camp.perk
  press(K.prev)
  assert.equal(camp.hero, 3)
  press(K.next)
  assert.equal(camp.hero, 0)
  assert.equal(camp.perk, perk)
  press(K.b)
  assert.equal(camp.selection, 4)
  press(K.hit)
  press(K.left)
  assert.equal(camp.bar, 6)
  press(K.down)
  assert.equal(app.cue, 'camp')
  press(K.up)
  assert.equal(app.cue, 'concert')
  assert.equal(camp.bar, 6)
})

test('The board picker follows the visible family columns including locked previews', () => {
  const s = session()
  s.arcadeLobby()
  s.press(K.down)
  s.press(K.a)
  const h = s.app.hub
  checkGrid(
    s,
    h,
    'board',
    [
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
    ],
    (x, y) => [46 + x * 192, 85 + y * 48],
  )
  assert.equal(h.mode, 'picker')
  assert.equal(h.twist, 0)
})

test('D-pad and stick choose one destination, without editing settings on a down-right tilt', () => {
  const s = session(),
    { app, press } = s
  const tilt = (axes, buttons = []) => {
    const p = sample(
      { axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: buttons.includes(i) })) },
      defaultMap,
    )
    app.tick([{ ...frame(p.held), ...p }, frame(), frame(), frame()])
    s.tick()
  }
  press(K.a)
  tilt([0, 0], [14])
  assert.equal(app.index, 3)
  press(K.a)
  const { settings, opt } = app
  tilt([0.85, 0])
  assert.equal(settings.tab, 1)
  const before = structuredClone(opt)
  tilt([0.91, 0.23])
  assert.equal(settings.tab, 2)
  assert.equal(settings.row, -1)
  tilt([-0.91, 0.23])
  assert.equal(settings.tab, 1)
  assert.deepEqual(opt, before)
  tilt([0.52, 0.83])
  assert.equal(settings.row, 0)
  tilt([0, 0], [13, 15])
  assert.equal(settings.row, 1)
  tilt([0, 0], [13, 15])
  assert.equal(settings.row, 2)
  assert.deepEqual(opt, before)
  tilt([-0.81, -0.51])
  assert.equal(settings.row, 2)
  assert.equal(opt.ui, before.ui - 1)
  press(K.next)
  press(K.next)
  assert.equal(settings.row, -1)
  press(K.down)
  press(K.down | K.right)
  assert.equal(settings.row, 1)
  press(K.left | K.right)
  press(K.up | K.down)
  assert.equal(settings.row, 1)
  press(K.b)
  assert.equal(app.index, 3)
  press(K.left)
  press(K.a)
  press(K.menu)
  assert.equal(app.index, 2)
  press(K.left)
  press(K.a)
  press(K.b)
  assert.equal(app.index, 1)
})

test('Options keeps focus on the strip through repeated taps, holds, shoulders and wraparound', () => {
  const { app, press, tick, data } = session()
  const d = new Ink(640, 360)
  for (const k of [K.a, K.left, K.a]) press(k)
  const { settings } = app
  for (const [i, tab] of [1, 2, 3, 4, 0, 4, 3, 2, 1].entries()) {
    tick(i < 5 ? K.right : K.left, 65)
    tick()
    press(K.up)
    press(K.a)
    assert.equal(settings.tab, tab)
    assert.equal(settings.row, -1)
    assert.equal(settings.selected, -1)
    assert.equal(app.mode, 'options')
    app.render(d)
    const pixel = (x) => [...d.c.getImageData(x, 62, 1, 1).data].slice(0, 3)
    for (let j = 0; j < 5; j++)
      assert.equal(pixel(62 + 108 * j).join(), j === tab ? '255,198,93' : '28,34,67')
  }
  assert.equal(data.has(prefKey), false)
  assert.deepEqual(app.opt, initialOptions())
  press(K.down | K.a)
  assert.equal(settings.row, 0)
  assert.equal(data.has(prefKey), false)
  press(K.right)
  assert.equal(app.opt.music, 7)
  press(K.up)
  press(K.right)
  assert.equal(settings.tab, 2)
  press(K.down)
  press(K.next)
  assert.equal(settings.row, -1)
  press(K.down)
  press(K.a)
  press(K.next)
  assert.equal(settings.selected, -1)
  press(K.down)
  assert.equal(settings.row, 0)
  press(K.up)
  press(K.right)
  assert.equal(settings.tab, 0)
  assert.deepEqual(app.opt, { ...initialOptions(), music: 7 })
})

test('Page defaults require confirmation and persist only the selected settings, including during pause', () => {
  const s = session([0, 1])
  s.newParty()
  const { app, press, data } = s
  press(K.menu)
  for (let i = 0; i < app.pauseMenu().indexOf('Controls and options'); i++) press(K.down)
  press(K.a)
  const defaults = initialOptions()
  const custom = {
    music: 0,
    effects: 2,
    ui: 9,
    vibration: 0,
    large: true,
    toggle: true,
    outlines: true,
    split: true,
    reduceMotion: true,
    reduceFlashes: true,
    dialogue: false,
    hints: 0,
    assist: 2,
    mapping: [1, 0, 2, 3, 4, 5, 6],
  }
  Object.assign(app.opt, structuredClone(custom))
  const expected = structuredClone(custom)
  const files = [...data]
  const d = new Ink(640, 360)
  for (const group of [
    ['music', 'effects', 'ui', 'vibration'],
    ['outlines', 'large', 'reduceMotion', 'reduceFlashes', 'dialogue', 'assist', 'hints', 'split', 'toggle'],
    ['mapping'],
  ]) {
    press(K.right)
    const end = group[0] === 'mapping' ? defaultMap.length : group.length
    for (let i = 0; i <= end; i++) press(K.down)
    assert.equal(app.settings.row, end)
    const saved = data.get(prefKey)
    press(K.right)
    press(K.a)
    app.render(d)
    press(K.a) // Cancel is first.
    press(K.a)
    press(K.right | K.a)
    press(K.a, 1)
    press(K.b)
    assert.deepEqual(app.opt, expected)
    assert.equal(data.get(prefKey), saved)
    press(K.a)
    press(K.right)
    press(K.a)
    for (const k of group) expected[k] = defaults[k]
    assert.equal(app.settings.row, -1)
    assert.deepEqual(app.opt, expected)
    assert.deepEqual(app.files.options(), expected)
    assert.equal(app.opt, app.run.opt)
  }
  assert.deepEqual(app.opt, defaults)
  press(K.b)
  assert.equal(app.mode, 'pause')
  assert.deepEqual(
    [...data].filter(([k]) => k !== prefKey),
    files,
  )
})

test('Players skips unavailable actions and handles a guest leaving the selected row', () => {
  const s = session([1, 3])
  s.newParty()
  const { app, press } = s
  press(K.menu)
  for (let i = 0; i < app.pauseMenu().indexOf('Players'); i++) press(K.down)
  press(K.a)
  const { settings } = app
  assert.equal(settings.tab, 4)
  press(K.right)
  assert.equal(settings.row, 1)
  press(K.menu, 3)
  assert.equal(settings.row, 0)
  press(K.right)
  assert.equal(settings.row, 2)
  press(K.a)
  assert.equal(app.crew.overview, true)
  press(K.right)
  assert.equal(settings.row, 0)
  press(K.left)
  assert.equal(settings.row, 2)
})

test('Left from Return at camp reaches TeleOS controllers with one or four players', () => {
  const original = globalThis.window
  let requests = 0
  globalThis.window = { TeleOS: { showControllers: () => requests++ } }
  try {
    for (const seats of [[0], [0, 1, 2, 3]]) {
      const { app, press } = session(seats)
      for (let i = 0; i < 4; i++) press(K.a)
      for (const seat of seats.slice(1)) press(K.a, seat)
      press(K.menu)
      assert.equal(app.settings.tab, 4)
      assert.equal(app.crew.count, seats.length)
      press(K.left)
      assert.equal(app.settings.row, 2)
      const before = requests
      press(K.a)
      assert.equal(requests, before + 1)
      press(K.right)
      assert.equal(app.settings.row, 0)
      press(K.a)
      assert.equal(app.mode, 'camp')
    }
  } finally {
    if (original === undefined) delete globalThis.window
    else globalThis.window = original
  }
})

test('An Arcade selection must be visible before the host can start it, even if another player joins', () => {
  for (const [i, destination] of [
    [1, 'picker'],
    [3, 'shelf'],
    [4, 'dash'],
    [5, 'moon'],
    [6, 'trips'],
  ]) {
    const s = session([0, 1]),
      { app, press } = s
    s.arcadeLobby()
    app.connected[2] = true
    for (let j = 0; j < i; j++) press([K.down | K.a | K.hit, 0, K.a])
    assert.equal(app.hub.choice, i)
    assert.equal(app.hub.mode, 'lobby')
    assert.equal(app.crew.count, 3)
    assert.equal(app.hub.practice, false)
    press(K.a)
    const page = () =>
      app.series()?.mode === 'choose' ? app.mode : app.mode === 'arcade' ? app.hub.mode : 'playing'
    for (const key of [K.right, K.left, K.down, K.up, K.hit]) {
      press(key | K.a)
      assert.equal(page(), destination)
    }
    press(K.a)
    assert.ok(['playing', 'demo'].includes(page()))
  }
})

test('Campaign, trip, and Arcade pauses never restart, exit or finish on the same press that moves focus', () => {
  for (const mode of ['campaign', 'board', 'trip', 'dash', 'moon']) {
    const s = session(),
      { app, press } = s
    if (mode === 'campaign') s.newParty()
    else {
      s.arcadeLobby()
      const choice = { board: 1, trip: 6, dash: 4, moon: 5 }[mode]
      for (let i = 0; i < choice; i++) press(K.down)
      press(K.a)
      press(K.a)
      if (mode === 'board') press(K.a)
    }
    press(K.menu)
    const series = app.series()
    assert.equal(series?.mode ?? app.mode, 'pause', mode)
    const list = series?.choices ?? app.pauseMenu()
    if (mode === 'campaign') assert.ok(!list.includes('Earlier checkpoint'))
    const state = series?.court ?? app.run
    const index = () => series?.row ?? app.index
    for (const [key, dx, dy] of arrows) {
      for (let n = 0; n < list.length; n++) {
        const expected = (index() + dx + dy + list.length) % list.length
        press(key | K.a)
        assert.equal(series?.mode ?? app.mode, 'pause', mode)
        assert.equal(index(), expected, mode + ' ' + list[expected])
        assert.equal(series?.court ?? app.run, state)
      }
    }
    press(K.b)
    assert.equal(series?.mode ?? app.mode, series ? 'rally' : 'play')
  }
})

test('Route map, Day Trips and sports menus separate horizontal choices from vertical lists', () => {
  const s = openCamp(),
    { camp } = s.app
  s.press(K.up)
  s.press(K.a)
  assert.equal(camp.page, 'map')
  for (let stage = 1; stage <= 9; stage++) {
    const count = rooms.filter((r) => r.stage === stage).length
    assert.equal(camp.stage, stage)
    s.press(K.up | K.right)
    assert.equal(camp.node, count - 1)
    s.press(K.down)
    assert.equal(camp.node, 0)
    s.press(K.right)
  }
  assert.equal(camp.stage, 1)
  const l = session(),
    { app, press } = l
  l.arcadeLobby()
  press(K.up)
  press(K.a)
  assert.equal(app.hub.mode, 'trips')
  press(K.up | K.left)
  assert.equal(app.hub.trip, 6)
  assert.equal(app.hub.remix, false)
  press(K.right)
  assert.equal(app.hub.remix, true)
  press(K.b)
  for (const game of [app.lake, app.dash]) {
    press(K.up)
    press(K.a)
    assert.equal(game.mode, 'choose')
    press(K.up | K.right)
    assert.equal(game.index, game.count - 1)
    assert.equal(game.page, 0)
    press(K.left)
    assert.equal(game.page, 2)
    press(K.down)
    assert.equal(game.page, 0)
    assert.equal(game.index, 0)
    press(K.b)
  }
})

test('A diagonal in the signal wheel or portrait strip chooses one direction in either hold mode', () => {
  for (const toggle of [false, true]) {
    const p = start('river.catch')
    p.g.opt.toggle = toggle
    if (toggle) p.press(K.ping | K.down)
    else p.tick(K.ping, 19)
    p.tick((toggle ? 0 : K.ping) | K.up | K.right)
    assert.equal(p.g.crew.symbol[0], 2)
    if (toggle) p.press(K.a)
    else p.tick()
    assert.equal(p.g.w.ping.symbol, 2)
    if (toggle) p.press(K.prev | K.up)
    else p.tick(K.prev, 19)
    p.tick((toggle ? 0 : K.prev) | K.down | K.left)
    assert.equal(p.g.crew.picker[0], 1)
    if (toggle) p.press(K.a)
    else p.tick()
    assert.equal(p.r().id, 1)
  }
})

test('Club grid moves one valve at a time. Restart requires a fresh confirmation and Back wins', () => {
  const s = openCamp(),
    { app, press } = s
  app.journey.f.finished = true
  press(K.roll)
  press(K.a)
  const b = app.club
  checkGrid(s, b.cursor, 1, [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
  ])
  b.cursor[1] = 1
  press(K.a)
  assert.equal(b.n, 1)
  for (const k of [K.menu, K.down, K.down, K.a, K.down | K.a]) press(k)
  assert.equal(b.mode, 'restart')
  assert.equal(b.row, 1)
  press(K.b | K.a)
  assert.equal(b.mode, 'play')
  assert.equal(b.n, 1)
})
