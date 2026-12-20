import assert from 'node:assert/strict'
import test from 'node:test'
import { start } from './pilot.mjs'
import { journey, freezeRoom, decode } from '../src/saves.ts'
import { validMechanisms } from '../src/room-check.ts'
import { rooms } from '../src/play/levels.ts'
import { seeded, four } from '../src/util.ts'
import { K } from '../src/input.ts'
function snapshot(id) {
  const p = start(id),
    f = journey('Preview')
  f.node = f.previous = id
  f.reached = [id]
  f.world = freezeRoom(p.g.w)
  assert.ok(decode(JSON.stringify(f)))
  return f
}
const invalid = [
  ['night.run', (w) => w.coins.push(24)],
  ['night.run', (w) => (w.cart.cleared = 8)],
  ['carbon.descent', (w) => (w.cart.bumps = 1)],
  ['carbon.descent', (w) => w.coins.push(26)],
  ['river.catch', (w) => (w.river.pip = 1e8)],
  ['river.catch', (w) => (w.river.pod = -99)],
  [
    'river.catch',
    (w) => {
      w.step = 2
      w.river.call = 151
    },
  ],
  ['carbon.midnight', (w) => (w.track.time = 150)],
  [
    'carbon.midnight',
    (w) => {
      w.track.fault = 0
      w.track.time = 82
    },
  ],
  [
    'carbon.midnight',
    (w) => {
      w.track.fault = 2
      w.track.time = -67
    },
  ],
  ['invoice.convey', (w) => (w.parcel.x = 900)],
  ['invoice.convey', (w) => (w.parcel.t = 45)],
  ['invoice.scales', (w) => (w.balance.hold = -45)],
  ['gallery.sorter', (w) => (w.sorter.x = 1e7)],
  ['carbon.midnight', (w) => (w.slots[1] = 3)],
  ['carbon.midnight', (w) => (w.rocks[2].lane = 3)],
  ['carbon.midnight', (w) => (w.rocks[2].job = 'Reader')],
  ['carbon.midnight', (w) => (w.track.fault = 3.1)],
  ['river.mill', (w) => (w.rocks[1].job = 'Ratchet')],
  ['river.mill', (w) => (w.mill.level = -4)],
  ['river.mill', (w) => (w.rocks[3].hp = 7000)],
  ['invoice.double', (w) => (w.glass.ink = 3)],
  ['invoice.double', (w) => (w.glass.marked = 27)],
  ['invoice.scales', (w) => (w.balance.deck[5] = 2)],
  ['invoice.scales', (w) => (w.balance.moving = 4)],
  ['invoice.convey', (w) => (w.parcel.holder = 4)],
  ['carbon.soot', (w) => (w.power.length = 77)],
  ['carbon.soot', (w) => (w.power.trace[0] = 21)],
  ['night.first', (w) => (w.trains[1].index = 3)],
  ['night.relief', (w) => (w.trains[1].point = -1)],
  ['night.echo', (w) => (w.step = 5)],
  ['gallery.cases', (w) => (w.target[1] = 4)],
  ['gallery.sorter', (w) => (w.sorter.target = 7)],
  ['gallery.sorter', (w) => (w.step = 4)],
  ['gallery.sorter', (w) => (w.rocks[0].job = 'Resonator 3')],
  ['gallery.ride', (w) => (w.route = 'pearl')],
  ['river.encore', (w) => (w.step = 6)],
]
test('Reject impossible imported machine states and incompatible jobs', () => {
  for (const [id, fn] of invalid) {
    const f = snapshot(id)
    fn(f.world)
    assert.equal(decode(JSON.stringify(f)), null, id + ' ' + fn)
  }
})
test('Accept real interrupted rooms through falls, switches and unexpected input combinations', () => {
  const random = seeded(34978),
    buttons = [K.left, K.right, K.right, K.a, K.b, K.hit, K.roll, K.ping, K.next, K.up, K.down]
  const press = () => buttons[Math.floor(random(buttons.length))]
  for (const def of rooms)
    for (const variant of [0, 19]) {
      const p = start(def.id, variant ? [0, 2, 3] : [1], undefined, variant)
      p.g.opt.assist = variant ? 2 : 0
      for (let n = 0; n < 120 && p.g.next === null; n++) {
        const keys = four((i) => (p.g.crew.seats[i] < 0 ? 0 : press() | press()))
        p.tick(keys, 8)
        p.tick(0, 1)
        const w = freezeRoom(p.g.w)
        assert.ok(validMechanisms(def, w), def.id + ' at tick ' + w.t)
      }
    }
})
