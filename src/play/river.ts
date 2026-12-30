import { K, type Input } from '../input.ts'
import { clamp, toward } from '../util.ts'
import { job, near, slab, station, type Body } from './world.ts'
import type { Run } from './run.ts'
import type { Contact } from './motion.ts'

export const bridgeY = (height: number) => 164 - height * 0.5
export const piston = (g: Run) => (g.w.variant ? [164, 192, 254][g.w.variant % 3] : 218)
export const lockPin = (g: Run) => (g.w.variant ? [385, 430, 463][Math.floor(g.w.variant / 3) % 3] : 401)
export const ratcheted = (g: Run) => g.w.mill.hits >= (g.w.variant ? 2 : 1)
export function riverGround(g: Run, lane: number) {
  const { w, def } = g
  if (def.kind === 'water') {
    const x = piston(g)
    if (lane === 0) return [slab(0, x - 38), slab(x - 38, x + 38, 131, 'piston'), slab(x + 38, def.length)]
    return [
      slab(0, 140),
      ...(w.mill.level >= 24 ? [slab(142, 353, bridgeY(w.mill.level), 'bridge', 0, false)] : []),
      slab(355, def.length),
    ]
  }
  if (def.kind === 'ride')
    return [
      slab(0, 210),
      slab(210, 346, 136, 'slope', 21),
      slab(346, 435, 157),
      slab(502, 637, 144),
      slab(693, def.length, 136),
    ]
  return [slab(0, 378), slab(378, 546, 136, 'slope', 20), slab(546, def.length, 156)]
}
export function riverPrompt(g: Run, r: Body) {
  const { w, def } = g,
    q = w.river
  if (r.job || w.solved) return ''
  if (def.kind === 'water') {
    if (!r.lane && near(r, piston(g), 42)) {
      if (!r.ground) return ''
      return ratcheted(g) ? '{b} Brace piston' : w.mill.hits ? '{a} One more jump' : '{a} Land on piston'
    }
    if (r.lane === 1 && near(r, lockPin(g))) return '{b} Pull pin'
  }
  if (def.kind === 'catch') {
    if (w.step < 2 && near(r, q.pip, 46)) return w.step === 1 ? '{b} Tap the riverbed' : 'Bump Pip'
    if (!w.step && near(r, q.pod, 37)) return '{hit} Bat seedpod'
    if (w.step === 4 && near(r, q.pip, 28)) return '{b} Read tag'
  }
  if (def.kind === 'ride' && r.x > def.length - 100) return '{b} Board wagon'
  return ''
}
function latch(g: Run, r: Body) {
  const { w } = g
  if (!r.lane && !station(w, 0) && r.ground && near(r, piston(g), 40) && ratcheted(g)) {
    job(r, 'Ratchet', piston(g), 131)
    w.mill.weight = 125
    g.dirty = true
    g.fx('job', r, 0, 1)
    g.particles(r, 'star', 7)
    g.say(
      g.active().some((a) => a.lane === 1)
        ? 'Piston braced  •  Pull the pin below'
        : 'Piston braced  •  {next} Change rock',
      155,
    )
  } else if (r.lane === 1 && near(r, lockPin(g))) {
    if (station(w, 0)) {
      g.solve('Wheel locked!  The ladder is down.')
    } else g.say('A rock needs to stay on the piston.')
  }
}
export function riverAction(g: Run, r: Body, f: Input, c: Contact) {
  const { w, def } = g,
    q = w.river
  if (w.solved || r.hurt) return
  if (def.kind === 'water') {
    if (!r.lane && near(r, piston(g), 42) && c.landed) {
      w.mill.hits++
      w.mill.weight = 130
      g.dirty = true
      g.fx('splash', r, 0, 1)
      g.particles(r, 'drop', 9)
      if (w.mill.hits === 1)
        g.say(
          ratcheted(g)
            ? 'The lake rose!  Look for the ratchet.'
            : 'Nearly ready. Give the piston a second jump!',
          120,
        )
    }
    if (f.press & K.b) latch(g, r)
    return
  }
  if (def.kind === 'ride') {
    if (f.press & K.b && r.x > def.length - 100) {
      g.solve('All aboard!')
      g.go()
    }
    return
  }
  if (w.step < 2) {
    if (near(r, q.pip, 25) && Math.abs(r.vx) > 0.2 && Math.abs(q.dx) < 0.7) {
      q.dx = Math.sign(r.vx) * 3.5
      g.fx('tink', r, 4)
      g.particles(r, 'star', 3)
    }
    if (
      near(r, q.pod, r.hit ? 46 : 22) &&
      Math.abs(r.y - 18 - q.height) < (r.hit ? 39 : 26) &&
      (!r.blink || c.hit)
    ) {
      q.vx = clamp((q.pip - q.pod) / 36, -3, 3)
      q.vy = c.hit ? -6 : -4.1
      r.blink = 17
      q.bounces++
      g.fx('catch', r, q.bounces % 5, 1)
      g.particles(r, 'star', 5)
      if (!w.step) {
        w.step = 1
        g.say('Pip wants to play a tune.  Tap beside Pip!', 145)
      }
    }
    if (near(r, q.pip, 46) && f.press & K.b) {
      if (!w.step) {
        q.pod = r.x
        q.height = r.y - 16
        q.vx = 1.7
        q.vy = 0
        g.say('Pip rolls the seedpod back.')
      } else {
        w.step = 2
        q.call = 1
        g.clearNotice()
      }
    }
  } else if (w.step === 4 && f.press & K.b && near(r, q.pip, 28)) {
    w.step = 5
    g.chat('river.tag')
    g.solve('Follow the train!  Roll down the bank.')
  }
}
export function riverPing(g: Run) {
  if (g.def.kind === 'water')
    return g.w.solved
      ? 'The ladder is down'
      : station(g.w, 0)
        ? 'Lake held high   •   Pull the brass pin'
        : ratcheted(g)
          ? 'The ratchet can hold the piston'
          : 'The mill wheel turns in both passages'
  if (g.def.kind === 'catch') return g.w.step < 2 ? 'Pip   •   Follow the seedpod' : 'A shipping tag'
  return 'Catch the last freight wagon'
}
export function riverTick(g: Run) {
  const { w, def } = g,
    q = w.river
  if (def.kind === 'water') {
    const m = w.mill
    if (station(w, 0) || w.solved) m.weight = 130
    else if (m.weight > 0) m.weight--
    const prior = m.level
    m.level = toward(prior, m.weight ? 56 : 0, m.weight ? 1.9 : 0.8)
    // Unclaimed and parked passengers ride the lift too. If somebody opens
    // the ratchet the last firm landing is still safely on the bank.
    for (const r of w.rocks) {
      if (!r.lane || !r.ground || r.hurt || r.x <= 145 || r.x >= 350 || Math.abs(bridgeY(prior) - r.y) > 5)
        continue
      if (m.level < 24) {
        g.fall(r)
        continue
      }
      r.y = bridgeY(m.level)
    }
    m.wet = Math.max(m.level, m.wet - 0.013)
    return
  }
  if (def.kind !== 'catch') return
  const t = w.t
  if (t === 1 || t === 14 || t === 27 || t === 40)
    g.fx('call', w.rocks[Math.floor(t / 13)], Math.floor(t / 13))
  if (w.step < 2) {
    q.pip = clamp(q.pip + q.dx, 204, 344)
    q.dx = toward(q.dx, 0, 0.105)
    q.pod += q.vx
    q.vy += 0.205
    q.height += q.vy
    if (q.pod < 28 || q.pod > 366) {
      q.vx *= -1
      q.pod = clamp(q.pod, 28, 366)
    }
    if (q.height >= 128) {
      q.vy = -3.9
      q.height = 127
    }
    if (q.vy > 0 && Math.abs(q.pod - q.pip) < 26 && q.height > 100) {
      const target = g.active().reduce((a, b) => (Math.abs(a.x - q.pip) < Math.abs(b.x - q.pip) ? a : b))
      q.vx = clamp((target.x - q.pod) / 42, -3.7, 3.7)
      q.vy = -4.45
      g.fx('tink', undefined, 4)
    }
  }
  if (w.step === 2) {
    q.call++
    if ([2, 23, 44, 65, 129].includes(q.call)) {
      const i = [2, 23, 44, 65, 129].indexOf(q.call)
      g.fx('call', w.rocks[i], i, 0)
      if (i < 4) {
        q.knocks = i + 1
        g.particles(w.rocks[i], 'note', 3)
      } else q.knocks = 5
    }
    if (q.call === 151) {
      g.chat('river.island')
      w.step = 3
    }
  }
  if (w.step === 3) {
    q.claw++
    if (q.claw === 30) g.fx('whistle')
    if (q.claw === 84) {
      g.fx('job', undefined, 1, 1)
      g.chat('river.claw')
    }
    if (q.claw === 133 || q.claw === 146) g.fx('tink', undefined, 4)
    if (q.claw >= 178 && q.claw < 250 && (q.claw - 178) % 18 === 0) {
      const i = Math.floor((q.claw - 178) / 18)
      g.fx('call', w.rocks[i], i)
      q.knocks = i + 1
    }
    if (q.claw === 292) {
      w.step = 4
      g.say('No fifth note.  Pick up the tag.')
    }
  }
}
