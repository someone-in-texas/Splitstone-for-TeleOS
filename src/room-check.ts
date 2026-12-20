import { ferry, floodOrder, pumpX, spillways } from './play/spillway.ts'
import { waterway, bearing, traceBoat, legTicks } from './play/current.ts'
import { impression, sheets, pressX } from './play/proof.ts'
import { rainLength, flightTicks } from './play/rain.ts'
import { stands, supper } from './play/parade.ts'
import { railway } from './play/courses.ts'
import { firstFault, testTicks } from './play/junction.ts'
import type { RoomDef, Kind } from './play/levels.ts'
import type { Body, World } from './play/world.ts'

// A structurally valid number may still be an impossible board position or
// index. Check all saved subsystems, even the dormant ones. Imported files
// never select an actor, a switch or a sample outside its own array.
const count = (n: number, max = 1e10, min = 0) => Number.isSafeInteger(n) && n >= min && n <= max
const between = (n: number, low: number, high: number) => Number.isFinite(n) && n >= low && n <= high
const index = (n: number, size = 4) => count(n, size - 1, -1)
const maxStep: Partial<Record<Kind, number>> = {
  catch: 5,
  echo: 3,
  signals: 1,
  cases: 0,
  sorter: 4,
  encore: 5,
  pipes: 6,
  ledger: 2,
  circuit: 2,
  rail: 0,
  lens: 1,
  fork: 2,
  fight: 3,
  current: 16,
  proof: 1,
  flood: 8,
  parade: 1,
}
function validJob(def: RoomDef, w: World, r: Body) {
  if (!r.job) return true
  if (!r.ground || r.park || w.solved) return false
  const { lane, job } = r
  if (
    def.kind !== 'sorter' &&
    def.kind !== 'parade' &&
    w.rocks.filter((a) => a.lane === lane && a.job).length !== 1
  )
    return false
  switch (def.kind) {
    case 'flood':
      return job === 'Pump'
    case 'proof':
      return job === 'Press' && r.x === pressX && r.y === 136
    case 'parade': {
      const n = w.marked.indexOf(r.id)
      return n >= 0 && job === 'Lantern ' + (n + 1) && r.x === stands[n] && r.y === 136
    }
    case 'water':
      return lane === 0 && job === 'Ratchet'
    case 'rail':
      return job === 'Selector'
    case 'signals':
      return job === ((lane % 2 === 1) !== w.trains[Math.floor(lane / 2)].swapped ? 'Brake' : 'Points')
    case 'lens':
      return job === (lane ? 'Stamp' : 'Calcite') && (!lane || w.step === 0)
    case 'fight':
      return def.id === 'pipes.gantry' && job === 'Ramp'
    case 'send':
      return lane === 0 && job === 'Spout'
    case 'ledger':
      return lane === 0 && job === 'Reader'
    case 'circuit':
      return lane === 0 && job === 'Workbench'
    case 'sorter':
      return (
        /^Resonator [1-4]$/.test(job) &&
        w.on[Number(job.at(-1)) - 1] &&
        w.rocks.filter((a) => a.job === job).length === 1
      )
    default:
      return false
  }
}
function validBody(def: RoomDef, w: World, r: Body, id: number) {
  return (
    r.id === id &&
    r.lane === id % def.lanes &&
    validJob(def, w, r) &&
    between(r.x, 0, def.length) &&
    between(r.y, -90, 202) &&
    between(r.lastX, 0, def.length) &&
    between(r.lastY, -72, 182) &&
    Math.abs(r.vx) < 14 &&
    Math.abs(r.vy) < 22 &&
    (r.face === -1 || r.face === 1) &&
    count(r.hp, 3, 1) &&
    count(r.hit, 16) &&
    count(r.land, 12) &&
    count(r.inv, 128) &&
    count(r.launch, 67) &&
    count(r.blink, 60) &&
    count(r.coyote, 12) &&
    count(r.buffer, 16) &&
    count(r.hurt, 100) &&
    index(r.carry) &&
    count(r.air)
  )
}
export function validMechanisms(def: RoomDef, w: World) {
  const { kind, id } = def
  if (
    !['', 'graphite', 'diamond'].includes(w.route) ||
    !count(w.step, maxStep[kind] ?? 0) ||
    !count(w.chatTime) ||
    !count(w.delay, 400) ||
    !count(w.hints) ||
    !count(w.deaths) ||
    !count(w.celebrate, 63) ||
    !count(w.reunion, 115) ||
    !index(w.ping.from, def.lanes) ||
    !index(w.ping.to, def.lanes) ||
    !count(w.ping.time, 320) ||
    !count(w.ping.symbol, 3) ||
    !w.rocks.every((r, i) => validBody(def, w, r, i))
  )
    return false
  const course = railway(id)
  const capacity = kind === 'cart' ? course.lights.length : (def.amber?.length ?? 0)
  const slotMax =
    kind === 'current'
      ? 255
      : kind === 'proof'
        ? 7
        : kind === 'rain'
          ? flightTicks
          : kind === 'shutters'
            ? 63
            : kind === 'echo'
              ? 5
              : kind === 'rail' || kind === 'send'
                ? 2
                : kind === 'circuit'
                  ? 1
                  : 3
  if (
    !w.slots.every((n) => count(n, slotMax)) ||
    !w.target.every((n) => count(n, kind === 'rail' ? 2 : 3)) ||
    !w.marked.every((n) => index(n)) ||
    (kind === 'shutters' && w.slots[1] > 5) ||
    (w.bar && !def.bar) ||
    new Set(w.coins).size !== w.coins.length ||
    w.coins.some((n) => n >= capacity)
  )
    return false
  if (!validLetters(def, w)) return false
  const { track, glass, balance, power, enemy, sorter, mill, river, cart, parcel } = w
  if (
    !index(track.fault) ||
    !count(track.time, 285, -105) ||
    !count(track.glow, 190) ||
    (track.locked && !w.solved) ||
    !count(glass.angle, 3) ||
    !count(glass.stamp, 1) ||
    !count(glass.ink, 24) ||
    !count(glass.star, 24) ||
    !index(glass.marked, 25) ||
    !count(glass.bad, 103)
  )
    return false
  // An imported trolley in flight must still have the settings and
  // occupants it tested. A mismatched train can return, never complete.
  if (track.time) {
    if (kind !== 'rail' || w.solved || firstFault(w) !== track.fault) return false
    if (
      track.fault === -1
        ? track.time < 1 || track.time > 4 * testTicks + 88
        : track.time > (track.fault + 1) * testTicks - 5
    )
      return false
  }
  if (kind === 'rail' && track.locked !== w.solved) return false
  if (kind === 'lens') {
    const v = w.variant,
      ink = v ? 6 + (v % 3) + 5 * (Math.floor(v / 3) % 3) : 12
    if (glass.ink !== ink || glass.star !== ink + [1, 5, -1, -5][(v + 3) % 4]) return false
  }
  if (
    balance.hold !== 0 ||
    !balance.deck.every((n) => count(n, 1)) ||
    !index(balance.moving, 6) ||
    !count(balance.t, 49) ||
    balance.moving >= 0 !== balance.t > 0 ||
    !count(power.length, 20) ||
    !power.trace.every((n, i) => (i < power.length ? count(n, 19) : n === -1)) ||
    new Set(power.trace.slice(0, power.length)).size !== power.length ||
    (kind === 'circuit' &&
      (power.ink !== power.length > 0 || power.ink !== w.step > 0 || power.circuit !== (w.step === 2)))
  )
    return false
  if (
    !count(enemy.phase, 4) ||
    !count(enemy.hp, 3) ||
    !count(enemy.timer) ||
    !index(enemy.target) ||
    Math.abs(enemy.vx) > 12 ||
    !between(enemy.x, -50, Math.max(512, def.length)) ||
    !between(enemy.y, -80, 240) ||
    !between(sorter.x, 0, Math.max(def.length, 213)) ||
    !index(sorter.target) ||
    !index(sorter.slot) ||
    !count(sorter.clock, 126) ||
    !count(sorter.after, 43) ||
    !count(sorter.finale, 217) ||
    (sorter.clock > 0 && (sorter.target < 0 || sorter.slot < 0)) ||
    (kind === 'sorter' &&
      (sorter.finale > 0 !== (w.step === 4) || (w.step > 0 && !w.solved && w.rocks.some((r) => !r.job))))
  )
    return false
  if (
    !between(river.pip, 204, 345) ||
    !between(river.pod, 28, 366) ||
    !between(river.height, -160, 140) ||
    Math.abs(river.dx) > 3.5 ||
    Math.abs(river.vx) > 3.7 ||
    Math.abs(river.vy) > 12
  )
    return false
  if (kind === 'catch' && ((w.step === 2 && river.call >= 151) || (w.step === 3 && river.claw >= 292)))
    return false
  if (
    !between(parcel.x, 0, def.length) ||
    !between(parcel.y, -137, 190) ||
    parcel.to !== 0 ||
    parcel.vx !== 0 ||
    (parcel.t > 0 && (kind !== 'send' || parcel.lane !== Number(parcel.t >= 34))) ||
    (kind === 'send' && parcel.delivered > (def.stage === 1 ? 2 : 3))
  )
    return false
  if (
    !between(mill.level, 0, 56) ||
    !between(mill.wet, 0, 56) ||
    !count(mill.hits) ||
    !count(mill.weight, 130) ||
    !count(river.claw, 292) ||
    !count(river.call, kind === 'encore' ? 322 : 151) ||
    !count(river.knocks, 5) ||
    !count(river.bounces) ||
    !count(parcel.shape, 2) ||
    !count(parcel.lane, 1) ||
    !index(parcel.holder) ||
    !count(parcel.t) ||
    !count(parcel.delivered, 4) ||
    (parcel.holder >= 0 && (!parcel.t || w.rocks[parcel.holder].lane !== 1))
  )
    return false
  if (
    !between(cart.distance, 0, def.length + 8) ||
    !between(cart.height, 0, 100) ||
    !between(cart.speed, 0, 6) ||
    Math.abs(cart.vy) > 8 ||
    !count(cart.stop, 24) ||
    !index(cart.cleared, course.gates.length) ||
    !count(cart.bumps, cart.cleared + 1) ||
    !count(cart.finish, 89) ||
    !count(cart.buffer, 10)
  )
    return false
  const points = id === 'night.relief' ? 4 : 3
  if (
    !w.trains.every(
      (t) =>
        count(t.point, 2) &&
        count(t.index, points) &&
        count(t.fault, 55) &&
        count(t.position, 143) &&
        t.arrived === (t.index === points) &&
        (!t.swapped || (id === 'night.relief' && w.step === 1)),
    )
  )
    return false
  if (kind === 'echo' && (w.step === 3 ? !w.solved : w.slots[0] >= [4, 5, 6][w.step])) return false
  return true
}

function validLetters(def: RoomDef, w: World) {
  switch (def.kind) {
    case 'spillway': {
      const n = spillways[def.id].caps.length
      const lit = w.on.filter(Boolean).length
      return lit <= n && w.on.every((v, i) => v === i < lit) && (!w.solved || lit === n)
    }
    case 'flood': {
      const turns = floodOrder(def.stage)
      if (w.step > turns.length || w.solved !== (w.step === turns.length)) return false
      if (w.solved) return true
      const { from, pump, sign } = ferry({ w, def })
      return w.rocks.every(
        (r) => !r.job || (r.lane === from && r.x === pumpX(pump, def.stage, sign) && r.y === 136),
      )
    }
    case 'current': {
      const c = waterway(def, w.variant)
      if (w.slots.some((v, i) => v >= (i < c.rows ? 1 << (2 * c.cols) : 1))) return false
      if (c.options.some((options, i) => bearing(c, w, i) >= Math.max(1, options.length))) return false
      // Recover a voyage from its unchanging arrows and current leg.
      const { visited, arrived } = traceBoat(c, w)
      if (w.solved) return arrived && !w.step && !w.delay
      return w.step ? w.step <= visited.length && count(w.delay, legTicks, 1) : w.delay <= 200
    }
    case 'proof': {
      if (
        w.step >= sheets(w.id) ||
        w.delay > 41 ||
        w.slots.some((n, i) => (i >= def.lanes ? n !== 0 : n > (def.stage === 7 ? 3 : 7)))
      )
        return false
      if (w.solved && (w.delay || w.step + 1 !== sheets(w.id))) return false
      if (w.delay && w.rocks.filter((r) => r.job).length !== def.lanes) return false
      return (!w.delay && !w.solved) || impression({ w, def }).exact
    }
    case 'rain': {
      const n = rainLength(def.stage),
        [a, b, flyA, flyB] = w.slots
      if (a > n || b > n || flyA > flightTicks || flyB > flightTicks || (flyA && !a) || (flyB && !b))
        return false
      if (def.lanes === 2 && (b || flyB)) return false
      return w.solved === (a === n && (def.lanes === 2 || b === n) && !flyA && !flyB)
    }
    case 'parade': {
      if ((!w.step && w.delay) || w.delay > supper || w.solved !== (w.delay === supper)) return false
      if (w.step && !w.on.every(Boolean)) return false
      const ids = w.marked.filter((i) => i >= 0)
      return (
        new Set(ids).size === ids.length &&
        w.marked.every(
          (id, i) => w.on[i] === id >= 0 && (id < 0 || w.solved || w.rocks[id].job === 'Lantern ' + (i + 1)),
        )
      )
    }
    default:
      return true
  }
}
