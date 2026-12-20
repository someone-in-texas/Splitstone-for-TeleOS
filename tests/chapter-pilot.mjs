import { letterRoom } from './letter-pilot.mjs'
import { K } from './pilot.mjs'
import {
  columns,
  sequence,
  activeBed,
  order,
  deliveryTarget,
  nests,
  workshopRoute,
} from '../src/play/terrain.ts'

export function leap(p, x, from) {
  const { r, go, tick, until } = p
  if (from !== undefined) go(from)
  function steer() {
    const delta = x - r().x - r().vx * 4
    return K.a | (Math.abs(delta) < 3 ? 0 : delta > 0 ? K.right : K.left)
  }
  tick(steer())
  until(() => r().ground, steer, 85)
  tick(0, 6)
}
export function stomp(p) {
  p.tick(K.a, 9)
  p.press(K.a | K.hit)
  p.until(() => p.r().ground)
  p.tick(0, 5)
}
export function playTrail(p) {
  const { g, r, go, press, tick, until } = p
  switch (g.def.id) {
    case 'river.skips':
      until(() => r().x >= 373, K.roll | K.right)
      tick(0, 12)
      leap(p, 517)
      go(641)
      leap(p, 705)
      leap(p, 788)
      until(() => r().x >= 907, K.roll | K.right)
      tick(0, 12)
      break
    case 'river.wagon':
      leap(p, 542, 415)
      leap(p, 725, 615)
      go(866)
      press(K.b)
      break
    case 'pipes.quarry':
      for (const [from, to] of [
        [173, 271],
        [305, 391],
        [420, 510],
        [550, 650],
        [676, 763],
        [795, 899],
        [936, 1024],
      ])
        leap(p, to, from)
      leap(p, 1050)
      leap(p, 1147)
      press(K.b)
      break
  }
}
export function playPipes(p) {
  const { g, r, go, select, press } = p
  const notes = sequence(g)
  for (const i of notes) {
    select(activeBed(g))
    go(columns[i])
    stomp(p)
  }
  if (!g.w.solved) {
    select(1)
    leap(p, 161, 98)
    leap(p, 240)
    leap(p, 321)
    leap(p, 408)
    go(437)
    press(K.b)
  }
}
export function feed(p) {
  const { g, select, go, press, tick, until, r } = p
  const q = g.w.parcel
  for (let j = 0; j < order(g).length; j++) {
    const to = deliveryTarget(g)
    select(0)
    go(221)
    if (!r().job) press(K.b)
    for (let i = 0; i < 3 && g.w.slots[0] !== to; i++) press(K.right)
    press(K.a)
    select(1)
    go(92)
    until(() => q.holder >= 0)
    select(q.holder)
    go(nests[to])
    press(K.b)
  }
}
export function combat(p) {
  const { g, go, tick, press, until, r, select } = p,
    e = g.w.enemy
  if (g.def.id === 'pipes.gantry') {
    select(0)
    go(214)
    press(K.b)
    select(1)
    until(() => r().launch, K.right | K.roll)
    until(
      () => g.w.solved,
      () => (r().x > e.x ? K.left : K.right),
      160,
    )
  } else if (g.def.id === 'carbon.dies') {
    const rollPast = (side) => {
      until(() => side * (r().x - e.x) >= 39, (side > 0 ? K.right : K.left) | K.roll)
      if (g.opt.toggle) {
        tick()
        press(K.roll)
      }
      tick(0, 10)
    }
    for (const side of [1, -1]) {
      rollPast(1)
      if (side === -1) rollPast(-1)
      go(e.x + side * 54)
      stomp(p)
      until(() => g.w.solved || e.phase !== 4)
    }
  } else if (g.def.stage === 3) {
    while (!g.w.solved) {
      const x = e.x
      until(() => r().x >= x + 31, K.right | K.roll)
      tick(0, 9)
      press(K.hit)
      tick(0, 58)
    }
  } else {
    go(239)
    for (let i = 0; i < 3 && !g.w.solved; i++) {
      until(() => e.phase === 2 && e.x - r().x < 46)
      press(K.hit)
      until(() => g.w.solved || e.phase === 0)
    }
  }
}

import {
  bins,
  trueBin,
  desk,
  parcelX,
  weights,
  wiring,
  workbench,
  motorX,
  doors,
} from '../src/play/sorting.ts'
import { imageDot, candidates, lensX } from '../src/play/junction.ts'
export function playLedger(p) {
  const { g, go, press, select, talk } = p
  for (let j = 0; j < 2; j++) {
    select(0)
    if (!j) {
      go(desk)
      press(K.b)
    }
    press(K.right)
    press(K.roll)
    select(1)
    go(bins[trueBin(g)])
    press(K.b)
  }
  talk()
}
export function weigh(p) {
  const { g, go, select, press, tick } = p,
    q = g.w.balance,
    W = weights(g)
  let answer
  for (let i = 1; i < 63; i++) {
    if (W.reduce((s, v, j) => s + (i & (1 << j) ? v : -v), 0) === 0) {
      answer = i
      break
    }
  }
  for (let i = 0; i < 6 && !g.w.solved; i++) {
    if (Number(!!(answer & (1 << i))) === q.deck[i]) continue
    select(q.deck[i])
    go(parcelX(i))
    press(K.b)
    tick(0, 51)
  }
}
export function playCircuit(p) {
  const { g, go, press, select, talk } = p,
    q = g.w.power
  select(0)
  go(workbench)
  press(K.b)
  if (!q.ink) {
    press(K.a)
    press(K.right)
    press(K.a)
    talk()
  }
  const path = wiring(g)
  for (let j = 1; j < path.length; j++) {
    const dx = path[j] - path[j - 1]
    press(dx === 1 ? K.right : dx === 5 ? K.down : dx === -1 ? K.left : K.up)
  }
  select(1)
  go(motorX)
  press(K.b)
}
export function playLens(p) {
  const { g, go, select, press, talk } = p,
    q = g.w.glass
  select(0)
  go(lensX)
  press(K.b)
  press(K.right)
  select(1)
  go(lensX)
  press(K.b)
  if (candidates(g.w)[q.stamp] !== q.ink) press(K.right)
  press(K.a)
  talk()
  select(0)
  for (let i = 0; i < 4 && imageDot(g.w) !== q.star; i++) press(K.right)
  press(K.a)
  talk()
}
export function split(p, branch = 0) {
  p.go(doors[branch])
  p.press(K.b)
  p.press(K.a)
}
export function archive(p) {
  if (workshopRoute(p.g)) return p.g.def.id === 'carbon.print' ? printRun(p) : returnChute(p)
  const { go, press } = p
  leap(p, 276, 193)
  leap(p, 337)
  leap(p, 449)
  go(477)
  leap(p, 610)
  leap(p, 718, 637)
  leap(p, 846, 743)
  leap(p, 956, 864)
  leap(p, 1014)
  leap(p, 1125)
  press(K.b)
  p.talk()
}

function printRun(p) {
  const { g, until, press, tick } = p
  function ink(i) {
    until(() => g.w.on[i], K.right | K.roll)
    if (g.opt.toggle) {
      tick()
      press(K.roll)
    }
    tick(0, 11)
  }
  ink(0)
  leap(p, 515, 455)
  leap(p, 450)
  p.go(434)
  leap(p, 530)
  leap(p, 624, 539)
  leap(p, 728, 635)
  leap(p, 864, 748)
  ink(1)
  leap(p, 1066, 956)
  leap(p, 1158, 1112)
  leap(p, 1119)
  press(K.b)
}

function returnChute(p) {
  leap(p, 277, 175)
  leap(p, 437, 311)
  leap(p, 549, 469)
  leap(p, 454, 536)
  p.go(434)
  leap(p, 562, 464)
  leap(p, 709, 579)
  leap(p, 847, 711)
  leap(p, 969, 861)
  leap(p, 1090, 983)
  p.go(1120)
  p.press(K.b)
}

import { leverX, token, echoTarget, stones, echoLane, obstacles, lanterns } from '../src/play/night.ts'
export function departures(p) {
  const { g, select, press, go, until, talk } = p
  for (let i = 0; i < 4; i++) {
    select(i)
    go(leverX)
    press(K.b)
  }
  for (let shift = 0; shift < 2 && !g.w.solved; shift++) {
    for (let pair = 0; pair < 2; pair++) {
      const q = g.w.trains[pair],
        id = pair * 2
      for (let i = 0; i < 4 && !q.arrived && !g.w.solved && q.swapped === !!shift; i++) {
        select(id + shift)
        for (let j = 0; j < 3 && q.point !== token(g, id); j++) press(K.up)
        if (q.brake) {
          select(id + 1 - shift)
          press(K.a)
        }
        until(() => q.arrived || q.index > i || q.swapped !== !!shift)
      }
    }
    talk()
  }
}
export function downTrack(p) {
  rideAt(p, 0, 0)
}
export function rideAt(p, tilt, delay) {
  const { g, tick } = p,
    q = g.w.cart,
    gates = obstacles(g)
  const peaks = gates.length ? [] : lanterns(g).filter((l) => l.y > 100)
  for (let i = 0; i < 4000 && g.next === null && !(g.outing?.time && !g.w.celebrate); i++) {
    const gate = gates[q.cleared + 1] || peaks[0]
    const ready = gate && gate.x - q.distance <= q.speed * (26 - delay)
    if (ready && peaks.length) peaks.shift()
    const duck = ready && gate.over
    const tuck = g.opt.toggle ? !!duck !== q.duck : duck
    tick(tilt | (tuck ? K.roll : 0) | (ready && !duck ? K.a : 0))
  }
}
export function platform(p) {
  const { go, press, talk } = p
  leap(p, 294, 197)
  leap(p, 475, 391)
  leap(p, 654, 573)
  leap(p, 926, 849)
  leap(p, 805, 903)
  go(804)
  go(1044)
  leap(p, 1138)
  leap(p, 1289, 1193)
  go(1440)
  press(K.b)
  talk()
}
export function echo(p) {
  for (let turn = 0; turn < 3; turn++) {
    p.select(echoLane(p.g))
    for (const n of echoTarget(p.g)) {
      p.go(stones[n])
      p.until(() => !p.r().hit)
      p.press(K.hit)
    }
  }
}

import { panels, switches, pathHome, rings } from '../src/play/gallery.ts'
export function inspect(p) {
  const { g, press, select, go } = p
  for (let i = 0; i < 4; i++) {
    select(i)
    press(K.b)
    press(K.ping)
    const to = (i + 1) % 4
    select(to)
    go(panels[g.w.marked[i]])
    press(K.hit)
  }
}
export function connect(p) {
  const { g, press, go, select } = p
  for (const n of pathHome(g.w)) {
    select(n < 3 ? 0 : 1)
    go(switches[n % 3])
    press(K.b)
  }
  select(1)
  leap(p, 564, 491)
  leap(p, 493, 552)
  go(494)
}
export function tuneRing(p, i) {
  const { g, select, go, press, until, tick } = p
  const q = g.w.sorter
  select(i)
  go(rings[i])
  if (!g.w.on[i]) {
    until(() => q.slot === i && q.clock > 0 && !q.after)
    go(rings[i] + (i === 3 ? -48 : 48))
    until(() => g.w.on[i])
    go(rings[i])
  }
  press(K.b)
}
export function rescue(p) {
  const { g, select, press, until, talk, tick } = p
  for (let i = 0; i < 4; i++) tuneRing(p, i)
  for (const key of [K.left, K.up, K.down, K.right]) {
    tick(0, 9)
    press(key)
  }
  until(() => g.w.solved)
  talk()
  until(() => g.next !== null)
}
export function encore(p) {
  const { g, select, press, until, talk } = p
  for (let i = 0; i < 4; i++) {
    select(i)
    press(K.b)
  }
  until(() => g.w.dialogue.length)
  talk()
  until(() => g.w.solved)
  talk()
  press(K.b)
}
export function homeward(p) {
  p.until(() => p.g.next !== null, 0, 900)
}

import { selector } from '../src/play/junction.ts'
export function playCatch(p) {
  const { g, r, go, until, tick, press, talk } = p
  go(250)
  until(
    () => g.w.step === 1,
    () => (Math.abs(g.w.river.pod - r().x) < 28 ? K.hit : g.w.river.pod > r().x ? K.right : K.left),
  )
  go(g.w.river.pip)
  press(K.b)
  until(() => g.w.dialogue.length)
  talk()
  until(() => g.w.dialogue.length)
  talk()
  until(() => g.w.step === 4)
  go(g.w.river.pip)
  press(K.b)
  talk()
}
import { piston, lockPin, ratcheted } from '../src/play/river.ts'
export function water(p) {
  const { g, go, press, jump, tick, select } = p
  select(0)
  go(piston(g))
  jump()
  if (!ratcheted(g)) {
    tick(0, 5)
    jump()
  }
  tick(0, 24)
  press(K.b)
  select(1)
  go(lockPin(g))
  press(K.b)
}
export function midnight(p, mark = () => {}) {
  const { g, select, go, press, until } = p
  for (let i = 0; i < 4; i++) {
    select(i)
    go(selector(g.w, i))
    press(K.b)
    if (g.w.slots[i] !== g.w.target[i]) press(g.w.target[i] === 2 ? K.up : K.down)
    if (!i) press(K.ping)
  }
  press(K.a)
  until(() => g.w.track.time >= 73)
  mark('junction')
  until(() => g.w.solved)
}
export function chapterRoom(p, route = 'graphite', mark = () => {}) {
  if (p.g.def.stage > 6) return letterRoom(p)
  const { g, select, go, press, tick, talk } = p
  const { def } = g
  talk()
  if (!g.logic.drive) select(0)
  const routines = {
    catch: playCatch,
    water,
    ride: playTrail,
    send: feed,
    pipes: playPipes,
    fight: combat,
    trail: def.stage < 3 ? playTrail : def.stage === 5 ? platform : archive,
    fork: (p) => split(p, route === 'diamond' ? 1 : 0),
    ledger: playLedger,
    lens: playLens,
    balance: weigh,
    circuit: playCircuit,
    rail: midnight,
    signals: departures,
    cart: downTrack,
    echo,
    cases: inspect,
    shutters: connect,
    sorter: rescue,
    homeward,
    encore,
  }
  routines[def.kind](p, mark)
  talk()
  if (g.next === null && g.w.solved) {
    go(def.length - 38)
    press(K.b)
  }
}
