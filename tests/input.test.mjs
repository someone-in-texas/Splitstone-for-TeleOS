import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Devices, defaultMap, K, keyName, sample, padActions } from '../src/input.ts'
import { Files, prefKey } from '../src/saves.ts'
function pad(keys = [], layout = false, stick = [0, 0]) {
  return {
    id: 'Test pad',
    connected: true,
    switchLayout: layout,
    axes: stick,
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: keys.includes(i) })),
  }
}
test('Physical, Switch, stick and keyboard bindings leave Home and the system chord alone', () => {
  const keys = [0, 1, 2, 3, 4, 5, 6]
  for (const layout of [false, true]) {
    for (const map of [defaultMap, [6, 4, 5, 0, 1, 3, 2]])
      for (const [i, physical] of map.entries()) {
        const actual = layout && physical < 2 ? 1 - physical : physical
        assert.equal(sample(pad([actual], layout), map).held, K[padActions[i]])
        assert.equal(
          keyName(padActions[i], layout ? 'switch' : 'standard', map),
          (layout ? ['A', 'B', 'Y', 'X', 'L', 'R', 'ZL'] : ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT'])[physical],
        )
      }
    for (const buttons of [[8, 9], [16], [8, 9, 16]]) assert.equal(sample(pad(buttons, layout), keys).held, 0)
  }
  assert.equal(sample(pad([], true, [0.25, -0.25]), keys).held, 0)
  assert.equal(sample(pad([], true, [-0.75, 0.8]), keys).held, K.left | K.down)
  assert.equal(keyName('prev', 'keys', [0, 1, 2, 4, 6, 5, 3]), 'Q')
})
test('Preferences load a four-face mapping and extend it to shoulders and ping', () => {
  const files = new Files({
    getItem: (k) => (k === prefKey ? JSON.stringify({ version: 1, mapping: [1, 0, 2, 3] }) : null),
  })
  assert.deepEqual(files.options().mapping, [1, 0, 2, 3, 4, 5, 6])
})
test('A stick grazing its threshold moves a menu or selector once until it recentres', () => {
  for (const [axis, sign, direction] of [
    [0, -1, K.left],
    [0, 1, K.right],
    [1, -1, K.up],
    [1, 1, K.down],
  ]) {
    let held = 0
    const move = (value) => {
      const stick = [0, 0]
      stick[axis] = value * sign
      return (held = sample(pad([], false, stick), defaultMap, held).held)
    }
    assert.equal(move(0.41), 0)
    for (const v of [0.45, 0.41, 0.46, 0.39, 0.44]) assert.equal(move(v), direction)
    assert.equal(move(0.32), 0)
    assert.equal(move(0.41), 0)
    assert.equal(move(0.45), direction)
  }
})
test('A tap between ticks carries one tick of analog movement and releases once, even on catch-up', () => {
  let active = pad()
  globalThis.window = { addEventListener() {}, TeleOS: { pollGamepads: () => [active] } }
  try {
    const d = new Devices()
    d.poll(defaultMap)
    d.take()
    active = pad([3, 5], false, [0.62, -0.53])
    const { held, x, y } = sample(active, defaultMap)
    d.poll(defaultMap)
    active = pad()
    d.poll(defaultMap)
    assert.equal(held, K.right | K.up | K.roll | K.next)
    assert.deepEqual(d.take()[0], { held, press: held, lift: 0, x, y })
    assert.deepEqual(d.take()[0], { held: 0, press: 0, lift: held, x: 0, y: 0 })
    assert.deepEqual(d.take()[0], { held: 0, press: 0, lift: 0, x: 0, y: 0 })
    active = pad([14, 4])
    d.poll(defaultMap)
    active = pad()
    d.poll(defaultMap)
    assert.equal(d.take()[0].x, -1)
    d.gate()
    assert.deepEqual(d.take()[0], { held: 0, press: 0, lift: 0, x: 0, y: 0 })
  } finally {
    delete globalThis.window
  }
})
test('Limit one gentle haptic cue at a time and discard old snapshots, held swaps and unsupported motors', () => {
  const pads = [pad(), pad(), pad(), pad()],
    requests = []
  let polls = 0
  globalThis.window = {
    addEventListener() {},
    TeleOS: {
      getRumbleCapabilities: (i) =>
        [
          null,
          { magnitudeLevels: [0, 0.33, 1] },
          { magnitudeLevels: [0, 0.03, 0.06, 0.09, 0.13, 0.17, 1] },
          { magnitudeLevels: null },
        ][i],
    },
  }
  Object.defineProperty(navigator, 'getGamepads', {
    value: () => {
      polls++
      return pads.map(
        (p, i) =>
          p && {
            ...p,
            vibrationActuator: {
              playEffect: (kind, q) => {
                requests.push([polls, i, kind, q])
                return Promise.resolve()
              },
            },
          },
      )
    },
    configurable: true,
  })
  try {
    const d = new Devices()
    d.poll(defaultMap)
    d.take()
    for (let i = 0; i < 4; i++) {
      d.pulse(i, 3)
      d.pulse(i, 1)
    }
    assert.deepEqual(requests, [
      [1, 2, 'dual-rumble', { duration: 48, weakMagnitude: 0.13, strongMagnitude: 0.06 }],
      [1, 3, 'dual-rumble', { duration: 48, weakMagnitude: 0.16, strongMagnitude: 0.08 }],
    ])
    pads[0] = pad([0])
    d.poll(defaultMap)
    assert.equal(d.take()[0].press, K.a)
    const changed = [1, 0, 2, 3, 4, 5, 6]
    d.poll(changed)
    assert.equal(d.take()[0].press, 0)
    pads[0] = pad()
    d.poll(changed)
    d.take()
    pads[0] = pad([0])
    d.poll(changed)
    assert.equal(d.take()[0].press, K.b)
    pads[3] = null
    d.poll(changed)
    d.pulse(3, 1)
    assert.deepEqual(d.lost, [3])
    assert.equal(requests.length, 2)
    pads[3] = pad([0])
    d.poll(changed)
    assert.equal(d.take()[3].held, 0)
    d.pulse(3, 1)
    assert.equal(requests[2][0], 7)
    assert.equal(requests[2][3].duration, 32)
  } finally {
    delete globalThis.window
    delete navigator.getGamepads
  }
})

test('Revoking pad access clears ownership inputs, retries after a grant and waits for button release', () => {
  const active = pad()
  let denied = false
  globalThis.window = { addEventListener() {} }
  Object.defineProperty(navigator, 'getGamepads', {
    configurable: true,
    value() {
      if (denied) throw new DOMException('Unavailable', 'SecurityError')
      return [null, null, null, active]
    },
  })
  try {
    const d = new Devices()
    d.poll(defaultMap)
    active.buttons[0].pressed = true
    d.poll(defaultMap)
    assert.equal(d.take()[3].press, K.a)
    denied = true
    d.poll(defaultMap)
    assert.deepEqual(d.lost, [3])
    assert.equal(d.take()[3].held, 0)
    d.poll(defaultMap)
    assert.deepEqual(d.lost, [])
    denied = false
    d.poll(defaultMap)
    assert.equal(d.connected[3], true)
    assert.equal(d.take()[3].held, 0)
    active.buttons[0].pressed = false
    d.poll(defaultMap)
    d.take()
    active.buttons[0].pressed = true
    d.poll(defaultMap)
    assert.equal(d.take()[3].press, K.a)
  } finally {
    delete globalThis.window
    delete navigator.getGamepads
  }
})
