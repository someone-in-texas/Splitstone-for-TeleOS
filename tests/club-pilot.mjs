import assert from 'node:assert/strict'
import { plans } from '../src/club/plans.ts'
import { solve, move } from '../src/club/machines.ts'
import { decode, campaignKey } from '../src/saves.ts'
import { K } from '../src/input.ts'

export function openClub(s, players) {
  const { app, press } = s
  if (app.mode === 'title') {
    for (let i = 0; i < 4; i++) press(K.a)
    for (const seat of players.slice(1)) press(K.a, seat)
  } else if (app.mode === 'credits') press(K.a)
  assert.equal(app.mode, 'camp')
  press(K.roll)
  assert.equal(app.mode, 'club')
  assert.equal(app.club.mode, 'book')
  s.menuMark('plan-book')
}
export function turn(s, seat, a) {
  const b = s.app.club,
    p = b.plan,
    expected = move(p, b.s, a)
  const key = (k) => s.press(k, seat)
  const at = () => b.cursor[seat]
  const seek = (pred, d = K.right) => {
    for (let i = 0; !pred(at()) && i < 16; i++) key(d)
    assert.ok(pred(at()), 'Could not reach command ' + a + ' in ' + p.name)
  }
  if (p.kind === 'locks') {
    seek((i) => i % 3 === a % 3)
    seek((i) => i === a, K.down)
  } else if (p.kind === 'copies') key([K.up, K.right, K.down, K.left][a])
  else if (p.kind === 'organ') {
    seek((i) => i === Math.floor(a / p.pegs))
    key(K.a)
    seek((i) => i === a % p.pegs)
  } else if (p.kind === 'cases') {
    if (b.hold[seat] !== -1) key(K.a)
    seek((i) => i === a >> 1)
    key(K.a)
    const [v] = p.blocks[a >> 1]
    key(v ? (a % 2 ? K.down : K.up) : a % 2 ? K.right : K.left)
    if (b.mode === 'play') key(K.a)
    assert.deepEqual(b.s, expected, p.name)
    return
  } else if (p.kind === 'loom') seek((i) => i === a, a >= p.wide ? K.down : K.right)
  else seek((i) => i === a)
  key(K.a)
  assert.deepEqual(b.s, expected, p.name)
}
export function tour(s, players) {
  openClub(s, players)
  let steps = 0
  const b = s.app.club
  for (const [i, p] of plans.entries()) {
    s.press(K.a)
    assert.equal(b.plan.name, p.name)
    assert.equal(b.mode, 'play')
    for (const [j, a] of solve(p).entries()) {
      if (i % 8 === 7 && j === Math.floor(p.par / 2)) {
        s.tick(0, 15)
        s.mark('table-' + p.kind)
      }
      turn(s, players[steps++ % players.length], a)
    }
    assert.equal(b.mode, 'won', p.name)
    assert.equal(b.result.moves, p.par)
    assert.ok(b.result.clean)
    assert.equal(b.stars, i + 1)
    const file = decode(s.data.get(campaignKey(0)))
    assert.equal(file.club.cards[b.stamp].clean, p.par)
  }
  s.menuMark('last-stamp')
  return steps
}
