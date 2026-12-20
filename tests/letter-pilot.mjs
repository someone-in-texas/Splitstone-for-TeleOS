import assert from 'node:assert/strict'
import { K } from './pilot.mjs'
import { spillways, ferry, spacing, floodOrder, pumpX } from '../src/play/spillway.ts'

const paths = {
  'karst.steps': [
    160,
    [192, 267],
    [300, 367],
    [416, 522],
    594,
    [671],
    [717, 812],
    [863, 948],
    965,
    [1006, 1098],
    [1160, 1250],
    1320,
  ],
  'karst.glass': [
    [178, 256],
    295,
    [376],
    [425, 508],
    537,
    [573, 673],
    [726, 726],
    881,
    [941],
    [848],
    847,
    [928],
    [971, 1054],
    [1092, 1175],
    [1222, 1310],
    [1377, 1472],
    1517,
  ],
  'post.shelves': [
    [178, 260],
    [289, 359],
    365,
    [455],
    [477, 569],
    [590, 590],
    622,
    [711],
    [779, 863],
    892,
    [921, 995],
    [1036, 1135],
    1372,
    [1434],
    [1345],
    1345,
    [1427],
    [1458, 1558],
    [1604, 1681],
  ],
  'spring.moss': [
    [172, 247],
    [281, 356],
    [387, 482],
    510,
    [544, 645],
    674,
    [761],
    [804, 895],
    959,
    [1058],
    1085,
    [1115, 1214],
    1312,
    [1387, 1472],
    [1516, 1516],
    [1540, 1645],
    1735,
  ],
  'spring.crown': [
    [164, 240],
    282,
    [354],
    359,
    [395, 489],
    [537, 643],
    [666, 666],
    810,
    [851],
    838,
    [759],
    759,
    [845],
    [868, 963],
    1014,
    [1101],
    1118,
    [1154, 1250],
    [1291, 1388],
    1414,
    [1500],
    1512,
    [1550, 1642],
    1686,
    [1779],
    [1825, 1922],
    1945,
  ],
}

function land(p, x) {
  const steer = () => {
    const dx = x - p.r().x - p.r().vx * 4
    return K.a | (Math.abs(dx) < 3 ? 0 : dx > 0 ? K.right : K.left)
  }
  p.tick(steer())
  p.until(() => p.r().ground, steer, 85)
  p.tick(0, 6)
}
export function pilotSpillway(p) {
  const { g, r, tick, go, press, until } = p
  const plan = spillways[g.w.id]
  p.select(0)
  for (const move of paths[g.w.id]) {
    if (Array.isArray(move)) {
      if (move.length === 2) go(move[0])
      land(p, move.at(-1))
    } else go(move)
    if (plan.caps.some(([x, y], i) => !g.w.on[i] && Math.abs(x - r().x) < 20 && y === r().y)) {
      tick(K.a, 9)
      press(K.a | K.hit)
      until(() => r().ground)
      tick(0, 6)
    }
    assert.ok(!g.w.deaths, p.desc())
  }
  press(K.b)
}
export function pilotFerry(p) {
  const { g, go, press, select } = p
  for (const [i] of floodOrder(g.def.stage).entries()) {
    const { from, to, pump, bankX, sign } = ferry(g)
    assert.equal(i, g.w.step, p.desc())
    select(from)
    go(pumpX(pump, g.def.stage, sign))
    press(K.b)
    select(to)
    go(bankX + 142)
    land(p, bankX + 207)
    land(p, bankX + spacing + 29)
    for (const [x, y, lane = 0] of g.def.amber) {
      if (lane !== to || x < bankX + spacing || x >= bankX + spacing + 154) continue
      go(x)
      if (y < 100) p.jump()
    }
  }
}
import { waterway, bearing, pierX } from '../src/play/current.ts'
import { pressX, impression, transform, sheets } from '../src/play/proof.ts'
import { shower, bells } from '../src/play/rain.ts'
import { stands } from '../src/play/parade.ts'

// Plan from the choices on the dials. The voyage still plays out in the
// simulation and must reach every pier with the real wheel settings.
export function findTour(chart, path = [0]) {
  const i = path.at(-1)
  if (i === chart.star) return path.length === chart.size ? path : undefined
  for (const j of chart.options[i]) {
    if (path.includes(j)) continue
    const answer = findTour(chart, [...path, j])
    if (answer) return answer
  }
}
export function pilotCurrent(p) {
  const { g, select, go, press, until } = p
  const chart = waterway(g.def, g.w.variant)
  const plan = findTour(chart)
  assert.ok(plan, p.desc())
  for (let i = 0; i < chart.size; i++) {
    if (i === chart.star) continue
    const next = plan[plan.indexOf(i) + 1]
    const target = chart.options[i].indexOf(next)
    if (target === bearing(chart, g.w, i)) continue
    select(Math.floor(i / chart.cols))
    go(pierX(chart, i))
    for (let k = 0; k < 3 && bearing(chart, g.w, i) !== target; k++) press(K.b)
    assert.equal(bearing(chart, g.w, i), target, p.desc())
  }
  press(K.hit)
  until(() => g.w.solved)
}

// Try placing the visible ink shapes on a fresh sheet, refusing any turn
// that would print twice on the same square or outside the silhouette.
export function findPrint(g) {
  const { target, layers } = impression(g)
  function fit(chosen, printed) {
    if (chosen.length === g.def.lanes) return chosen
    for (let state = 0; state < (g.def.stage === 7 ? 4 : 8); state++) {
      const mark = layers[chosen.length].map((i) => transform(i, state))
      if (mark.some((i) => !target[i] || printed.includes(i))) continue
      const answer = fit([...chosen, state], [...printed, ...mark])
      if (answer) return answer
    }
  }
  return fit([], [])
}
export function pilotProof(p) {
  const { g, select, go, press, until } = p
  for (let k = 0; k < sheets(g.w.id); k++) {
    const plan = findPrint(g)
    assert.ok(plan, p.desc())
    for (const [i, state] of plan.entries()) {
      select(i)
      if (!p.r().job) {
        go(pressX)
        press(K.b)
      }
      for (let j = 0; j < (state & 3); j++) press(K.right)
      if (state & 4) press(K.hit)
    }
    assert.ok(impression(g).exact, p.desc())
    press(K.a)
    for (const r of g.w.rocks) if (r.job) assert.equal(g.prompt(r), '', 'Drying the ink')
    until(() => g.w.solved || g.w.step > k)
  }
}
export function pilotRain(p) {
  const { g, select, go, press, until } = p
  for (let i = 0; i < g.def.lanes / 2; i++) {
    const q = () => shower(g, i)
    for (let j = 0; j < q().goal; j++) {
      select(q().from)
      go(bells[q().mark])
      until(() => !q().flight && Math.abs(q().x - bells[q().mark]) < q().reach - 4 && !p.r().hit)
      press(K.hit)
      assert.equal(q().count, j + 1, p.desc())
    }
  }
  until(() => g.w.solved)
}
export function pilotParade(p) {
  for (const [i, x] of stands.entries()) {
    p.select(i)
    p.go(x)
    p.press(K.b)
  }
  p.press(K.a)
  for (const r of p.g.w.rocks) assert.equal(p.g.prompt(r), '', 'Boats in the water')
  p.until(() => p.g.w.solved)
  p.talk()
  p.press(K.b)
}
export function letterRoom(p) {
  const { g, talk, go, press } = p
  talk()
  const play = {
    spillway: pilotSpillway,
    flood: pilotFerry,
    current: pilotCurrent,
    proof: pilotProof,
    rain: pilotRain,
    parade: pilotParade,
  }
  play[g.def.kind](p)
  talk()
  assert.ok(g.w.solved, p.desc())
  if (g.next === null) {
    go(g.def.length - 38)
    press(K.b)
  }
}
