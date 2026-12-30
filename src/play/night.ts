import { railway, rideCount } from './courses.ts'
import { K, type Input } from '../input.ts'
import { clamp, toward, wrap } from '../util.ts'
import { station, near, job } from './world.ts'
import type { Run } from './run.ts'
import type { Mechanism } from './logic.ts'
import { heightNames, adjust } from './junction.ts'
import { glyphNames } from './terrain.ts'
export const stones = [113, 191, 269, 347]
export const echoRows = [
  [0, 1, 2, 3],
  [1, 2, 0, 3, 1],
  [2, 3, 2, 0, 1, 0],
]
export const echoTarget = (g: Run) =>
  (echoRows[g.w.step] || []).map((n, i) => wrap(n + g.w.variant + (g.w.variant ? i : 0), 4))
export const echoLane = (g: Run) => 1 - (g.w.step % 2)
export const echoes: Mechanism = {
  goal(g) {
    return (
      ['Play below', 'Now play above', 'One more below'][g.w.step] +
      '    ' +
      g.w.slots[0] +
      '/' +
      echoTarget(g).length
    )
  },
  prompt(g, r) {
    if (g.w.solved) return ''
    if (r.lane !== echoLane(g)) return '{ping} Pin the tune'
    return stones.some((x) => near(r, x, 34)) ? '{hit} Ring crystal' : ''
  },
  act(g, r, _f, c) {
    const { w } = g
    if (w.solved || r.lane !== echoLane(g) || (!c.hit && !c.slam)) return
    const i = stones.findIndex((x) => near(r, x, 36))
    if (i === -1) return
    const target = echoTarget(g)
    g.fx('call', r, i)
    if (i === target[w.slots[0]]) {
      w.slots[0]++
      g.particles(r, 'note', 6)
      g.dirty = true
      if (w.slots[0] === target.length) {
        w.step++
        w.slots[0] = 0
        w.pin = ''
        if (w.step === echoRows.length) {
          g.solve('The rail carries your tune!', 140)
          g.fx('call', undefined, 4)
        } else {
          g.say(echoLane(g) ? 'Final echo! Play below.' : 'Echo received. Play above.', 116)
          g.fx('yes', r)
        }
      }
    } else {
      g.say(['Try that note again. The others are safe.', 'Keep your place. Check the next crystal.'], 73)
      g.fx('no')
    }
  },
  ping(g) {
    return (
      '♪   ' +
      echoTarget(g)
        .map((i) => glyphNames[i])
        .join('  ')
    )
  },
}
export const leverX = 251
export const isBrake = (g: Run, i: number) => !!(i % 2) !== g.w.trains[Math.floor(i / 2)].swapped
export const remote = (i: number) => (i % 2 === 0 ? i + 1 : i - 1)
export function signals(g: Run, id: number) {
  const pair = Math.floor(id / 2),
    car = g.w.trains[pair],
    extra = g.def.id === 'night.relief'
  const n = extra ? 4 : 3
  const routes = car.swapped
    ? [
        [2, 1, 2, 0],
        [0, 1, 0, 2],
      ]
    : extra
      ? [
          [1, 0, 2, 0],
          [2, 0, 1, 2],
        ]
      : [
          [2, 0, 1],
          [0, 1, 2],
        ]
  return routes[pair].slice(0, n).map((k, i) => wrap(k + g.w.variant * (i + 1), 3))
}
export const token = (g: Run, id: number) => {
  const t = g.w.trains[Math.floor(id / 2)]
  return signals(g, id)[t.index] ?? 1
}
export function linked(g: Run, id: number) {
  return !!station(g.w, id) && !!station(g.w, remote(id))
}
function stepTrains(g: Run) {
  const { w } = g
  if (w.solved) return
  for (let p = 0; p < 2; p++) {
    const q = w.trains[p],
      id = p * 2
    if (q.arrived) continue
    if (q.fault > 0) {
      q.fault--
      q.position = Math.max(0, q.position - 3)
      if (!q.fault) q.position = 0
      continue
    }
    if (!linked(g, id)) {
      q.brake = true
      continue
    }
    if (q.brake) continue
    if (++q.position < (g.opt.assist ? 143 : 105)) continue
    if (q.point !== token(g, id)) {
      q.fault = 55
      q.brake = true
      g.say('Local ' + (p + 1) + ' backed up one signal.  Try again.', 115)
      g.fx('no')
      continue
    }
    g.fx('call', station(g.w, id), q.index, 1)
    q.index++
    q.position = 0
    g.dirty = true
    // In solo the handbrake catches at every junction. Other teams can also
    // stop there by tapping the brake while their partner sets the points.
    q.brake =
      g.crew.count < 2 ||
      g.opt.assist > 0 ||
      g.crew.owner(station(w, id)!.id) < 0 ||
      g.crew.owner(station(w, id + 1)!.id) < 0
    if (q.index === signals(g, id).length) {
      q.arrived = true
      q.brake = true
      g.fx('whistle')
    }
  }
  if (w.trains.every((q) => q.arrived)) {
    if (g.def.id === 'night.relief' && !w.trains[0].swapped) {
      w.step++
      for (const q of w.trains) {
        q.index = 0
        q.swapped = true
        q.arrived = false
        q.brake = true
        q.point = 1
      }
      for (const r of w.rocks) if (r.job) r.job = isBrake(g, r.lane) ? 'Brake' : 'Points'
      g.chat('night.change')
      g.fx('bell', undefined, 4)
    } else g.solve(w.step ? 'Both relief crews home!' : 'Both trains through.  All clear!', 155)
  }
}
export const signalRoom: Mechanism = {
  goal(g) {
    return g.w.rocks.every((r) => r.job)
      ? 'Match the signal. Release the brake.'
      : 'Brace the points and brakes   ' + g.w.rocks.filter((r) => r.job).length + '/4'
  },
  prompt(g, r) {
    if (g.w.solved) return ''
    const q = g.w.trains[Math.floor(r.lane / 2)]
    if (q.arrived) return r.job ? 'At platform  {b} Leave' : 'At the platform'
    if (r.job)
      return isBrake(g, r.lane)
        ? q.brake
          ? '{a} Release brake   {b} Leave'
          : '{a} Brake   {b} Leave'
        : '↑ ↓ Points   {b} Leave'
    return near(r, leverX, 29) ? '{b} Take ' + (isBrake(g, r.lane) ? 'brake' : 'points') : ''
  },
  act(g, r, f) {
    const q = g.w.trains[Math.floor(r.lane / 2)]
    if (g.w.solved || q.arrived || !near(r, leverX, 30) || !r.ground || !(f.press & K.b)) return
    job(r, isBrake(g, r.lane) ? 'Brake' : 'Points', leverX)
    g.fx('job', r, 0, 1)
    g.dirty = true
  },
  work(g, r, f) {
    const q = g.w.trains[Math.floor(r.lane / 2)]
    if (f.press & K.b) {
      q.brake = true
      g.release(r)
      return
    }
    if (q.arrived) return
    if (!isBrake(g, r.lane)) {
      const n = adjust(f.press)
      if (n) {
        q.point = wrap(q.point + n, 3)
        g.fx('tink', r, q.point)
        g.dirty = true
      }
    } else if (f.press & K.a && !q.fault) {
      if (!linked(g, r.lane)) {
        g.say('Staff both ends of this local first.')
        g.fx('no', r)
      } else {
        q.brake = !q.brake
        g.fx(q.brake ? 'release' : 'roll', r)
      }
    }
  },
  right(g) {
    return g.w.solved ? g.def.length : 287
  },
  ping(g, r) {
    g.w.ping.to = remote(r.lane)
    return (
      'Local ' +
      (1 + Math.floor(r.lane / 2)) +
      '  •  ' +
      signals(g, r.lane)
        .map((i) => heightNames[i])
        .join('  ')
    )
  },
  tick: stepTrains,
}
export const obstacles = (g: Run) => railway(g.w.id, g.w.variant).gates
export const lanterns = (g: Run) => railway(g.w.id, g.w.variant).lights
export function driveCart(g: Run, f: Input[]) {
  const { w, def } = g,
    q = w.cart
  if (q.finish) {
    if (++q.finish >= 89) g.go()
    return
  }
  if (q.stop) {
    q.stop--
    return
  }
  const tilt = clamp(
    f.reduce((a, n) => a + n.x, 0),
    -1,
    1,
  )
  const top = def.stage === 4 ? 3.45 : def.id === 'night.rooftops' ? 3.84 : 3.25
  q.speed = toward(q.speed, top + tilt * 1.07 - g.opt.assist * 0.36, 0.043)
  if (f.some((n) => n.press & K.a)) q.buffer = 10
  if (q.height <= 0 && q.buffer) {
    q.vy = 6.25
    q.buffer = 0
    g.fx('jump', g.lead())
  }
  if (q.buffer) q.buffer--
  q.height = Math.max(0, q.height + q.vy)
  if (q.height === 0) {
    if (q.vy < -3) g.fx('land', g.lead())
    q.vy = 0
  } else q.vy -= 0.24
  q.duck = g.opt.toggle
    ? q.duck !== f.some((n) => !!(n.press & K.roll))
    : f.some((n) => n.held & (K.roll | K.down))
  q.distance += q.speed
  for (const [j, gate] of obstacles(g).entries()) {
    if (j <= q.cleared || gate.x > q.distance + 21) continue
    q.cleared = j
    if (gate.over ? !q.duck || q.height > 10 : q.height < 18) {
      q.bumps++
      q.stop = g.opt.assist ? 7 : 21
      q.speed = 1.12
      g.fx('hurt', undefined, 0, 1)
      g.say(
        gate.over
          ? ['Duck for the low signs', 'Tuck under the arrows with {roll}.', 'Low sign!   {roll} Duck']
          : ['Jump over the freight', 'Clear the crates with {a}.', 'Freight on the tracks!   {a} Jump'],
        64,
      )
    } else {
      g.fx('yes')
      w.xp += 3
    }
  }
  for (const [i, l] of lanterns(g).entries()) {
    if (
      !w.coins.includes(i) &&
      Math.abs(l.x - q.distance) < 33 &&
      Math.abs(l.y - q.height - (q.duck ? 18 : 31)) < 25
    ) {
      w.coins.push(i)
      g.fx('tink', undefined, i % 4)
    }
  }
  if (q.distance >= def.length) {
    q.finish = 1
    if (!q.bumps && g.def.stage === 5) w.flags.push('found.clean-' + def.id)
    const all = w.coins.length === lanterns(g).length
    const newStar = all && w.coins.length > g.railPass.best && !g.outing
    const message =
      newStar && g.railPass.stars + 1 === rideCount
        ? '★  Gold cart trim unlocked!'
        : all
          ? '★  All ' + w.coins.length + ' lamps lit!'
          : q.bumps
            ? 'At the platform!'
            : 'A clean run!'
    g.solve(message, 48 + w.coins.length)
  }
}
export const ride: Mechanism = { drive: driveCart }
