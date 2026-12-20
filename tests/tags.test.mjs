import test from 'node:test'
import assert from 'node:assert/strict'
import { positions } from '../src/ui/tags.ts'
import { seeded, four } from '../src/util.ts'

test('Underfoot badges clear both players when a second rock lands on the same switch', () => {
  const pair = [
    { id: 0, seat: 0, x: 140, y: 127 },
    { id: 1, seat: 1, x: 147, y: 139 },
  ]
  assert.deepEqual(
    positions(pair, 0, 320, true).map((a) => a.y),
    [139, 139],
  )
  assert.deepEqual(
    positions(pair, 0, 320).map((a) => a.y),
    [127, 127],
  )
})

test('Co-located players keep four numbered badges, even against either wall', () => {
  for (const x of [0, 10, 73, 152, 294, 319])
    for (const n of [2, 3, 4]) {
      const items = four((i) => ({ id: 3 - i, seat: i, x, y: 64 })).slice(0, n)
      const out = positions(items, 0, 320)
      assert.equal(out.length, n)
      assert.ok(out[0].x >= 12 && out.at(-1).x <= 308)
      assert.ok(out.slice(1).every((v, i) => v.x >= out[i].x + 23))
      assert.deepEqual(positions(items.reverse(), 0, 320), out)
    }
})
test('Moving camera and crowded platforms leave space for every player marker', () => {
  const rnd = seeded(32)
  for (let k = 0; k < 12000; k++) {
    const x = Math.floor(rnd(240)),
      w = 192 + Math.floor(rnd(264))
    const items = four((id) => ({
      id,
      seat: id,
      x: Math.floor(x + rnd(w + 28) - 14),
      y: Math.floor(rnd(75)),
    }))
    const tags = positions(items, x, x + w)
    for (const t of tags) {
      assert.ok(t.x >= x + 12 && t.x <= x + w - 12)
      for (const u of tags) if (t !== u) assert.ok(Math.abs(t.x - u.x) >= 23 || Math.abs(t.y - u.y) >= 17)
    }
  }
})
