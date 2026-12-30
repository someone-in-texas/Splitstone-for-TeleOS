import { K } from '../input.ts'
import type { Mechanism } from './logic.ts'
import type { Run } from './run.ts'
import { station, near, job, type Body } from './world.ts'
import { toward } from '../util.ts'
export const fightType = (g: Run) =>
  g.def.id === 'pipes.gantry' ? 'drone' : g.def.stage === 3 || g.def.id === 'carbon.dies' ? 'press' : 'beetle'
export const wall = (g: Run) => g.def.length - 90
export const ramp = 214
// The second graphite die is installed backwards.
export const springX = (g: Run) => g.w.enemy.x + (g.def.id === 'carbon.dies' && g.w.enemy.hp === 1 ? -54 : 54)
function strike(g: Run, r: Body) {
  const { w } = g,
    e = w.enemy
  if (e.phase === 4 || w.solved) return
  e.hp--
  e.timer = 0
  e.phase = 4
  e.open = false
  e.vx = 5.2
  g.fx('thump', r, 1, 1.4)
  g.particles(r, 'star', 12)
  w.xp += 18
  if (fightType(g) === 'drone') r.vy = -3
  g.dirty = true
}
function beetle(g: Run) {
  const w = g.w,
    e = w.enemy
  if (e.phase === 0) {
    const target = g
      .active()
      .filter((r) => !r.job && !r.hurt && !r.inv && r.x < e.x)
      .sort((p, q) => q.x - p.x)[0]
    if (target && target.x > 125 && e.timer > 14) {
      e.phase = 1
      e.timer = 0
      e.target = target.id
      g.fx('whistle')
    }
  } else if (e.phase === 1) {
    if (e.timer > 65) {
      e.phase = 2
      e.timer = 0
      e.vx = w.variant ? -3.65 : -3.1
      g.fx('roll')
    }
  } else if (e.phase === 2) {
    e.x += e.vx
    for (const r of g.active()) {
      const d = e.x - r.x,
        perks = g.party[r.id].perks
      if (r.hurt || r.job || r.inv || r.y < 109 || d < -11) continue
      if (
        (r.hit && d < (perks.includes('Deflector') ? 61 : 47)) ||
        (r.land && perks.includes('Shockwave') && d < 49)
      ) {
        strike(g, r)
        return
      }
      if (d <= 20) {
        if (!r.brace) g.chip(r)
        e.phase = 3
        e.timer = 0
        break
      }
    }
    if (e.x <= 35) {
      e.phase = 3
      e.timer = 0
    }
  } else if (e.phase === 3) {
    e.x = toward(e.x, wall(g) - 49, 4)
    if (e.x >= wall(g) - 49) {
      e.phase = 0
      e.timer = 0
    }
  } else if (e.phase === 4) {
    e.x += e.vx
    e.y = 118 - Math.sin(Math.min(1, e.timer / 36) * Math.PI) * 31
    if (e.x >= wall(g) - 14) {
      g.fx('thump', undefined, 0, 1)
      w.step++
      if (e.hp <= 0) g.solve('A beetle-shaped door!', 83)
      else {
        e.x = wall(g) - 49
        e.phase = 0
        e.timer = 0
        e.y = 119
        g.say('One more hit to open the wall!', 113)
      }
    }
  }
}
function press(g: Run) {
  const { w } = g,
    e = w.enemy
  if (e.phase === 4) {
    if (e.timer > 42) {
      if (e.hp === 0)
        g.solve(
          g.def.id === 'carbon.dies' ? 'Both dies out of action!' : 'Stamped, sorted and slightly wrinkled!',
          92,
        )
      else {
        e.phase = 0
        e.timer = 0
        e.x += 144
      }
    }
    return
  }
  const nearRock = g.active().find((r) => r.x >= e.x - 98)
  if (e.phase === 0 && nearRock) {
    e.phase = 1
    e.timer = 0
    g.fx('whistle')
  }
  if (e.phase === 1 && e.timer >= 53) {
    e.phase = 2
    e.timer = 0
    g.fx('thump')
  }
  if (e.phase === 2) {
    for (const r of g.active()) if (near(r, e.x, 32) && !r.roll) g.chip(r)
    if (e.timer >= 57) {
      e.phase = 0
      e.timer = 0
    }
  }
  for (const r of g.active()) {
    if (r.roll && near(r, e.x, 28) && r.ground && !e.open) {
      e.open = true
      g.say(
        g.def.id === 'carbon.dies'
          ? (e.hp === 1 ? 'Spring on the left!' : 'Spring on the right!') + '  Jump and pound it.'
          : e.hp === 1
            ? 'Last spring!  {hit} Strike.'
            : 'The brass spring is out!  {hit} Strike.',
        134,
      )
      g.fx('tink', r, 4)
    }
    if (g.def.id !== 'carbon.dies' && e.open && r.hit && near(r, springX(g), 33)) strike(g, r)
  }
}
function drone(g: Run) {
  const w = g.w,
    e = w.enemy
  if (e.phase === 4) {
    e.x += 2
    e.y += 2
    if (e.y > 126) {
      g.fx('thump')
      g.solve('The drone dropped the gate key!', 102)
    }
    return
  }
  e.x = 327 + Math.sin(w.t * 0.033) * 29
  e.y = 52 + Math.sin(w.t * 0.051) * 8
  for (const r of g.active()) {
    if (r.job || r.hurt || !r.launch) continue
    if (r.x > e.x - 29 && r.x < e.x + 29 && r.y < e.y + 22) {
      strike(g, r)
      return
    }
  }
}
export const fight: Mechanism = {
  setup(g) {
    const e = g.w.enemy,
      type = fightType(g)
    e.x = type === 'press' ? 251 : wall(g) - 49
    e.y = 117
    if (type === 'drone') e.hp = 1
    if (type === 'beetle' && g.w.variant) e.hp = 3
  },
  right(g) {
    if (g.w.solved) return g.def.length
    return fightType(g) === 'press' ? g.w.enemy.x + 101 : wall(g)
  },
  goal(g) {
    const e = g.w.enemy,
      kind = fightType(g)
    if (kind === 'press' && e.open)
      return g.def.id === 'carbon.dies'
        ? 'Pound the ' + (e.hp === 1 ? 'left' : 'right') + ' spring'
        : 'Strike the exposed spring'
    if (kind === 'drone')
      return station(g.w, 0) ? 'Roll right into your teammate' : 'Brace at the ramp marker'
    return g.def.goal + '  •  ' + e.hp
  },
  prompt(g, r) {
    if (g.w.solved) return ''
    if (r.job) return '{b} Release ramp'
    const e = g.w.enemy,
      type = fightType(g)
    if (type === 'drone' && near(r, ramp, 36) && !station(g.w, 0)) return '{b} Be the ramp'
    if (type === 'press' && near(r, e.x, 105)) {
      if (g.def.id === 'carbon.dies' && e.open) {
        if (near(r, springX(g), 27)) return r.ground ? '{a} Jump   {hit} Pound' : '{hit} Pound'
        return (r.x > springX(g) ? '←' : '→') + ' Spring'
      }
      return e.open ? '{hit} Spring' : '→ + {roll} Tuck'
    }
    if (type === 'beetle' && e.phase === 2 && e.x - r.x < 123 && e.x >= r.x) return '{hit} Deflect'
    return ''
  },
  act(g, r, f, c) {
    if (g.w.solved) return
    if (g.def.id === 'carbon.dies' && g.w.enemy.open && near(r, springX(g), 27)) {
      if (c.slam) strike(g, r)
      else if (c.hit) g.say('Hit it from above. Jump, then pound with {hit}.', 115)
      return
    }
    if (fightType(g) !== 'drone') return
    const other = station(g.w, 0)
    if (other && r.id !== other.id && r.roll && r.vx > 1 && near(r, ramp, 22) && r.ground) {
      r.launch = 67
      r.vy = -7.44
      r.vx = 3.9
      r.ground = false
      g.fx('jump', r)
      g.particles(r, 'star', 9)
    } else if (!other && r.ground && near(r, ramp, 36) && f.press & K.b) {
      job(r, 'Ramp', ramp, 136)
      g.fx('job', r, 0, 1)
      g.say('A launch ramp!   Switch to a teammate.', 127)
    }
  },
  tick(g) {
    if (g.w.solved) return
    const type = fightType(g),
      e = g.w.enemy
    e.timer++
    if (type === 'press') press(g)
    else if (type === 'drone') drone(g)
    else beetle(g)
  },
}
