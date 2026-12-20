import test from 'node:test'
import assert from 'node:assert/strict'
import { dialogue, script, validBubble, cast } from '../src/play/story.ts'
import { speakerRole } from '../src/art/cast.ts'
import { lines, width } from '../src/art/type.ts'
import { roster, start, K } from './pilot.mjs'
import { freezeRoom } from '../src/saves.ts'

test('Every line has a stable ID, a portrait and room for the largest type', () => {
  const party = roster()
  const lineIds = new Set(),
    seen = new Set()
  for (const id of Object.keys(script)) {
    for (const b of JSON.parse(JSON.stringify(dialogue(id, party, 2)))) {
      assert.ok(validBubble(b))
      assert.ok(!lineIds.has(b.line))
      lineIds.add(b.line)
      const role = speakerRole(b, party)
      assert.equal(role, b.role)
      seen.add(role)
      assert.equal(b.speaker, typeof role === 'number' ? party[role].name : cast[role])
      for (const size of [1.5, 2]) {
        const rows = lines(b.text, 462, size)
        assert.ok(rows.length <= 3, b.line)
        assert.ok(
          rows.every((r) => width(r, size) <= 462),
          b.line,
        )
      }
    }
  }
  assert.deepEqual(seen, new Set([...Object.keys(cast), 0, 1, 2, 3]))
})
test('Duplicate names never steal a part and the lead stays cast across switches', () => {
  const p = start('river.catch', [0, 2])
  const { g } = p
  for (const h of g.party) h.name = 'Pip'
  g.w.dialogue = []
  g.chat('river.island')
  const roles = [g.lead().id, 'pip', g.lead().id, 'pip']
  assert.deepEqual(
    g.w.dialogue.map((b) => speakerRole(b, g.party)),
    roles,
  )
  const saved = JSON.parse(JSON.stringify(freezeRoom(g.w)))
  const q = start('river.catch', [3], saved)
  q.g.party[0].name = 'Pipsqueak'
  assert.deepEqual(
    q.g.w.dialogue.map((b) => speakerRole(b, q.g.party)),
    roles,
  )
  q.press(K.a)
  assert.equal(speakerRole(q.g.w.dialogue[0], q.g.party), 'pip')
})
test('Old text-only saves resolve by name, malformed cast IDs stay outside the renderer', () => {
  const party = roster()
  const old = { speaker: 'Mica', text: 'Where did everybody go?' }
  assert.ok(validBubble(old))
  assert.equal(speakerRole(old, party), 3)
  assert.equal(speakerRole({ ...old, speaker: 'Vera Venn' }, party), 'venn')
  assert.equal(speakerRole({ ...old, speaker: 'Nobody' }, party), undefined)
  for (const role of [null, true, -1, 4, 2.5, 'constructor', 'toString', '2', '__proto__', {}, []])
    assert.equal(validBubble({ ...old, role }), false)
  for (const line of [null, 2, 'abc---', 'a'.repeat(81)]) assert.equal(validBubble({ ...old, line }), false)
})
