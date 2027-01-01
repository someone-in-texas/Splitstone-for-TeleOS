import test from 'node:test'
import assert from 'node:assert/strict'
import { bank, pitch, rate } from '../src/sound/bank.ts'
import { cues, score, call, tuneVoices, loop, beat } from '../src/sound/score.ts'
import { mixes } from '../src/sound/lofi.ts'
import { Mixer, align } from '../src/sound/mixer.ts'
import { initialOptions } from '../src/settings.ts'
import { renderLoop } from '../tools/mix.mjs'
import { session } from './session.mjs'
import { K } from '../src/input.ts'
const instruments = bank()
test('D A F E and Pip’s answering D. Every missing measure has its own instrument.', () => {
  assert.deepEqual(call, [62, 69, 65, 64, 74])
  assert.equal(new Set(tuneVoices).size, 6)
  for (let i = 0; i < 6; i++) {
    const solo = score('concert', i * 6, 0, [i + 1])
    const empty = score('concert', i * 6, 0, [])
    assert.equal(solo[0].instrument, tuneVoices[i])
    assert.deepEqual(solo.slice(1), empty)
  }
})
test('Sustain loops stay pitched and are smooth across the loop boundary', () => {
  for (const name of ['flute', 'strings', 'reed']) {
    const s = instruments[name],
      freq = ((rate * 100) / (s.end - s.start)) * pitch(s, 62)
    assert.ok(Math.abs(freq - 293.6648) < 0.001)
    assert.ok(Math.abs(s.data[s.end - 1] - s.data[s.start]) < 0.19)
  }
})
for (const cue of [...cues, ...Object.keys(mixes)])
  test('Stereo loop • ' + cue, () => {
    const { seconds, peak, dc, seam, rms } = renderLoop(cue, instruments, 4)
    assert.ok(seconds > (cue === 'concert' ? 12 : 60))
    assert.ok(peak < 0.64, 'headroom ' + peak)
    assert.ok(Math.abs(dc) < 0.0012)
    assert.ok(seam < 0.04)
    assert.ok(rms > 0.04 && rms < 0.095)
    if (cue in mixes) assert.ok(rms > 0.05 && rms < 0.06)
    assert.deepEqual(score(cue, 0), score(cue, loop(cue)))
  })
test('Camp Concert plays only found bars and reached tracks and still allows a return to the map', () => {
  const s = session()
  s.campaign('diamond', 'pipes.quarry')
  s.press(K.menu)
  for (let i = 0; i < s.app.pauseMenu().indexOf('Back to camp'); i++) s.press(K.down)
  s.press(K.a)
  s.press(K.hit)
  assert.equal(s.app.cue, 'concert')
  assert.deepEqual(s.app.musicBars, [1])
  assert.ok(!s.app.camp.playlist(s.app).includes('gallery'))
  s.press(K.a)
  assert.deepEqual(s.app.musicBars, [])
  s.press(K.a)
  assert.deepEqual(s.app.musicBars, [1])
  s.press(K.next)
  assert.equal(s.app.cue, 'camp')
  s.press(K.next)
  assert.equal(s.app.cue, 'title')
  s.press(K.b)
  s.press(K.a)
  assert.equal(s.app.run.w.id, 'pipes.quarry')
})

test('Both title arrangements open with the river call and stay off the 27-track album', () => {
  assert.equal(cues.length, 27)
  for (const [name, mix] of Object.entries(mixes)) {
    assert.ok(!cues.includes(name))
    assert.equal(mix.bars.length, 32)
    for (const [, tune] of mix.bars) {
      assert.equal(tune.length, mix.steps)
      assert.match(tune, /^[a-i.][a-i.\-]*$/)
      assert.ok(!tune.includes('.-'))
    }
    const notes = Array.from({ length: loop(name) }, (_, i) => score(name, i)).flat()
    for (const n of notes) {
      assert.ok(instruments[n.instrument] && n.key >= 22 && n.key < 100)
      assert.ok(n.length > 0 && n.volume > 0 && n.delay >= 0 && n.delay < beat(name))
    }
    const lead = name === 'windowSeat' ? 'felt' : 'marimba'
    assert.deepEqual(
      notes
        .filter((n) => n.instrument === lead)
        .slice(0, 5)
        .map((n) => Math.round(n.key)),
      call,
    )
    assert.ok(notes.some((n) => n.instrument === (name === 'windowSeat' ? 'tines' : 'flute')))
  }
})

// Run the actual scheduler on a silent clock and observe what would reach
// the speakers. Browser checks separately exercise the Web Audio nodes.
function monitor() {
  const gain = () => ({
    connect() {},
    disconnect() {},
    gain: { cancelScheduledValues() {}, setTargetAtTime() {} },
  })
  const mixer = new Mixer(),
    notes = []
  const clock = { currentTime: 0, state: 'running', createGain: gain }
  mixer.ctx = clock
  mixer.buses = { music: gain(), ui: gain(), effects: gain() }
  mixer.play = (instrument, key, length, volume, time, bus) => notes.push({ instrument, key, time, bus })
  return { mixer, clock, notes }
}

test('Idle arrangements switch on the downbeat after the full theme, only on the title screen', () => {
  const options = initialOptions()
  for (const idle of [true, false]) {
    const { mixer, clock, notes } = monitor()
    const tracks = ['title', ...Object.keys(mixes)]
    for (let i = 0; i < 6100; i++) {
      clock.currentTime = i / 20
      mixer.update(options, 'title', 0, [], 0, undefined, idle)
    }
    const order = []
    let index = 0,
      downbeat = notes[0].time
    for (let pass = 0; pass < 3; pass++) {
      const cue = tracks.find((s) =>
        score(s, 0).every(
          (n, i) => n.instrument === notes[index + i].instrument && n.key === notes[index + i].key,
        ),
      )
      assert.ok(cue)
      order.push(cue)
      for (let i = 0; i < loop(cue); i++) {
        for (const n of score(cue, i)) {
          const played = notes[index++]
          assert.equal(played.instrument, n.instrument)
          assert.equal(played.key, n.key)
          assert.ok(Math.abs(played.time - (downbeat + n.delay)) < 0.00001)
        }
        downbeat += beat(cue)
      }
    }
    assert.equal(order[0], 'title')
    assert.deepEqual(order.sort(), idle ? tracks.sort() : ['title', 'title', 'title'])
  }
})

test('Simultaneous votes harmonize on the menu bus and medals use the effects bus', () => {
  const { mixer, clock, notes } = monitor()
  for (const note of [0, 1, 2, 3, 2]) mixer.fx({ sound: 'vote', note, rock: -1 })
  assert.deepEqual(
    notes.map((n) => n.key),
    [62, 65, 69, 74],
  )
  assert.ok(notes.every((n) => n.bus === 'ui'))
  for (let tier = 0; tier <= 3; tier++) {
    notes.length = 0
    clock.currentTime++
    mixer.fx({ sound: 'medal', note: tier, rock: -1 })
    assert.equal(notes.filter((n) => n.instrument === 'glass').length, 2 + tier)
    assert.ok(notes.every((n) => n.bus === 'effects'))
  }
})

test('Pause or a late audio unlock seeks to the next eighth in the two timed songs', () => {
  for (const cue of ['moon', 'dash']) {
    const step = beat(cue)
    for (let frame = 0; frame <= loop(cue) * step * 60; frame++) {
      const start = align(cue, frame)
      assert.ok(start.delay >= 0 && start.delay < step)
      assert.ok(Math.abs(start.tick * step - frame / 60 - start.delay) < 1e-6)
    }
  }
})
import { records, boardCues, sides } from '../src/sound/records.ts'
test('Every new chart has three complete sections and clean stems across all streaks', () => {
  const seen = new Set()
  for (const name of sides) {
    const chart = records[name]
    assert.equal(chart.tune.length, 24)
    assert.equal(chart.roots.length, 8)
    assert.equal(chart.bridge.length, 8)
    for (const line of chart.tune) {
      assert.equal(line.length, chart.bars)
      assert.match(line, /^[a-j][a-j.\-]*$/)
      assert.ok(!line.includes('.-'))
    }
    seen.add(chart.tune.join(''))
    let harmony = 0
    for (let i = 0; i < loop(name); i++) {
      const base = score(name, i, 0)
      const live = score(name, i, 2)
      harmony += live.length - base.length
      for (const n of live) {
        assert.ok(instruments[n.instrument])
        assert.ok(n.key >= 22 && n.key <= 99 && n.volume > 0 && n.delay >= 0 && n.length > 0)
      }
    }
    assert.ok(harmony > 0)
    for (const n of [0, 1, 2]) {
      const mix = renderLoop(name, instruments, n)
      assert.ok(mix.rms > 0.059 && mix.rms < 0.068)
      assert.ok(mix.seam < 0.01 && mix.peak < 0.57)
    }
  }
  assert.equal(seen.size, 10)
})
test('Music changes with the board and a clean chain adds a layer to the same song', () => {
  const s = session()
  s.arcadeLobby()
  const { app } = s
  const starts = []
  const observed = app.tick.bind(app)
  let previous
  app.tick = (pads) => {
    observed(pads)
    const { run } = app
    if (!run) return
    if (previous !== run) {
      starts.push(app.cue)
      previous = run
    }
    if (run.arc.streak >= 8) assert.equal(app.musicLayer, 2)
    if (!run.arc.streak) assert.equal(app.musicLayer, 0)
    assert.equal(app.cue, boardCues[run.arc.id])
  }
  for (let i = 0; i < 9; i++) s.arcadeRound(i)
  assert.deepEqual(starts, boardCues)
  assert.equal(app.cue, 'arcade')
})
test('The fitting room waltz gives way to the original home or camp music on exit', () => {
  const s = session()
  const { press, app } = s
  for (const key of [K.a, K.down, K.down, K.a]) press(key)
  assert.equal(app.cue, 'tailor')
  press(K.menu)
  assert.equal(app.cue, 'title')
  assert.equal(app.index, 2)
  for (const key of [K.left, K.left, K.a, K.a, K.a, K.down, K.a]) press(key)
  assert.equal(app.cue, 'tailor')
  press(K.menu)
  assert.equal(app.cue, 'camp')
})

test('The second story opens with knocks, sorts the mail in seven and answers the river call', () => {
  const stone = (i) => score('karst', i).find((n) => n.instrument === 'stone')
  assert.ok(stone(0).pan < 0 && stone(2).pan < 0)
  assert.ok(stone(6).pan > 0 && stone(8).pan > 0)
  assert.equal(loop('post'), 40 * 7)
  const drums = Array.from({ length: 7 }, (_, i) => score('post', i).some((n) => n.instrument === 'kick'))
  assert.deepEqual(drums, [true, false, true, false, true, false, false])
  const notes = (start) => [0, 2, 4, 6, 8].map((offset) => score('parade', start + offset)[0].key)
  assert.deepEqual(notes(0), call)
  assert.deepEqual(notes(24 * 8), [62, 69, 66, 64, 74])
  for (const cue of ['karst', 'post', 'spring', 'parade']) {
    for (const layer of [0, 1, 2]) {
      const mix = renderLoop(cue, instruments, layer)
      assert.ok(mix.seam < 0.01 && mix.peak < 0.57, cue)
      assert.ok(mix.rms > 0.059 && mix.rms < 0.068, cue)
    }
  }
})

test('The concert keeps both endings and adds each new track only on arrival', () => {
  const s = session([1, 3])
  const { app } = s
  const list = () => app.camp.playlist(app)
  s.campaign('diamond')
  assert.equal(app.cue, 'home')
  assert.equal(list().length, 23)
  assert.equal(list().at(-1), 'home')
  const level = app.level.bind(app)
  const heard = new Set()
  app.level = (id, resume) => {
    level(id, resume)
    const cue = id === 'spring.parade' ? 'parade' : id.split('.')[0]
    heard.add(cue)
    assert.equal(app.cue, cue, id)
    assert.deepEqual(list().slice(23), [...heard])
  }
  s.chapter2()
  assert.equal(app.cue, 'parade')
  assert.deepEqual(list().slice(23), ['karst', 'post', 'spring', 'parade'])
  assert.deepEqual([...list()].sort(), [...cues].sort())
  s.press(K.a)
  s.press(K.hit)
  assert.equal(app.cue, 'concert')
  assert.deepEqual(app.musicBars, [1, 2, 3, 4, 5, 6])
  s.press(K.prev)
  assert.equal(app.cue, 'parade')
})
