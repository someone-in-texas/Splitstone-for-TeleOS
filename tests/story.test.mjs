import test from 'node:test'
import assert from 'node:assert/strict'
import { dialogue, script, validBubble, cast, readings } from '../src/play/story.ts'
import { speakerRole } from '../src/art/cast.ts'
import { lines, width } from '../src/art/type.ts'
import { roster, start, K } from './pilot.mjs'
import { campaignKey, decode, freezeRoom } from '../src/saves.ts'
import { session } from './session.mjs'
import { rooms } from '../src/play/levels.ts'
import { spillways } from '../src/play/spillway.ts'
import { chuteX } from '../src/play/terrain.ts'
import { replaceKeys } from '../src/input.ts'

test('Every line has a stable ID, a portrait and room for the largest type', () => {
  const party = roster()
  const lineIds = new Set(),
    seen = new Set()
  for (const id of Object.keys(script)) {
    const versions = [script[id], ...readings[id]].map((_, i) => dialogue(id, party, 2, i))
    assert.deepEqual(dialogue(id, party, 2, versions.length), versions[0])
    for (const [index, original] of versions[0].entries()) {
      assert.equal(original.line, id + '.' + index)
      assert.equal(original.text, script[id][index][1])
      assert.equal(new Set(versions.map((lines) => lines[index].text)).size, versions.length, original.line)
      assert.ok(
        versions.every((lines) => lines[index].role === original.role),
        original.line,
      )
    }
    for (const b of JSON.parse(JSON.stringify(versions.flat()))) {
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
test('Resetting a room varies its intro, and a mid-scene save resumes the same reading', () => {
  const s = session()
  s.campaign('graphite', 'river.sluice')
  const { app } = s
  const original = structuredClone(app.run.w.dialogue)
  assert.equal(original[0].line, 'intro.river.sluice.0')
  s.pilot().talk()
  s.press(K.menu)
  const reset = app.pauseMenu().indexOf('Reset room')
  assert.ok(reset > 0)
  for (let i = 0; i < reset; i++) s.press(K.down)
  s.press(K.a)
  const second = structuredClone(app.run.w.dialogue)
  assert.notEqual(second[0].text, original[0].text)
  s.press(K.a)
  s.press(K.menu)
  const file = decode(s.data.get(campaignKey(0)))
  const resumed = session([3], s.data)
  resumed.app.crew.join(3)
  resumed.app.choose(0, file)
  assert.deepEqual(resumed.app.run.w.dialogue, second.slice(1))
  const other = session()
  other.campaign('graphite', 'river.sluice')
  assert.deepEqual(other.app.run.w.dialogue, original)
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
test('Each amber trail has its own reward line with the same completion bonus', () => {
  const messages = new Set()
  for (const room of rooms.filter((r) => r.amber)) {
    const { g } = start(room.id)
    for (const [x, y, lane = 0] of room.amber) g.pickups({ ...g.lead(), x, y: y + 17, lane })
    assert.equal(g.w.coins.length, room.amber.length)
    assert.match(g.notice, /\+15 XP$/)
    assert.ok(!messages.has(g.notice), room.id)
    messages.add(g.notice)
    assert.ok(lines(g.notice, 342, 1.5).length <= 2)
  }
})
test('Repeated cap reminders rotate across rooms and keep their controller binding', () => {
  const { g } = start('karst.steps')
  const messages = []
  for (const id of ['karst.steps', 'karst.glass', 'post.shelves', 'spring.crown', 'spring.moss']) {
    const p = start(id)
    p.g.story = g.story
    const [x, y] = spillways[id].caps[0]
    p.g.logic.act(p.g, { ...p.r(), x, y }, { press: 0 }, { landed: true })
    const text = p.g.notice
    assert.match(text, /\{hit\}/)
    for (const layout of ['keys', 'second', 'ps', 'switch', 'standard']) {
      const message = replaceKeys(text, layout)
      assert.doesNotMatch(message, /[{}]/)
      assert.ok(lines(message, 342, 1.5).length <= 2)
    }
    messages.push(text)
  }
  assert.equal(new Set(messages).size, 4)
  assert.equal(messages[0], messages[4])
})
test('The chute only asks for a switch when nobody is playing the receiving deck', () => {
  for (const seats of [[0], [0, 1], [0, 1, 2, 3]]) {
    const p = start('river.sluice', seats)
    p.go(chuteX)
    p.press(K.b)
    p.press(K.a)
    assert.match(p.g.notice, /seed/)
    assert.equal(p.g.notice.includes('{next}'), seats.length === 1)
    assert.equal(p.g.notice.includes('Catch below'), seats.length > 1)
  }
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
