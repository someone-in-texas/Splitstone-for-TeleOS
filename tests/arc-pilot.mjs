import { board, arcState, Rule } from '../src/arcade/rules.ts'
import { Crew } from '../src/play/crew.ts'
import { Run } from '../src/play/run.ts'
import { initialOptions } from '../src/settings.ts'
import { K, drive, roster } from './pilot.mjs'
import { carts, held, routes, needsChute, destination } from '../src/arcade/delivery.ts'
export function arcade(id, seats = [0], variant = 0, practice = false, twist = 0) {
  const crew = new Crew()
  seats.forEach((i) => crew.join(i))
  return drive(
    new Run(
      board(id),
      crew,
      roster(),
      initialOptions(),
      undefined,
      variant,
      arcState(id, seats.length, practice, variant, twist),
    ),
  )
}
export function sortLoads(p, limit = Infinity) {
  const { g, tick, press, select, r } = p,
    a = g.arc
  let goal = -1
  for (let i = 0; i < 10100 && !a.finish && a.progress < limit; i++) {
    if (!a.practice && a.remaining <= 8) {
      tick(0, a.remaining)
      break
    }
    const pkg =
      a.loads.find((l) => l.id === goal) || a.loads.find((l) => l.held >= 0) || a.loads.find((l) => !l.pipe)
    if (!pkg || pkg.pipe) {
      tick()
      continue
    }
    goal = pkg.id
    const id = pkg.held >= 0 ? pkg.held : g.w.rocks.find((r) => r.lane === pkg.lane && !held(g, r))?.id
    if (id === undefined) {
      goal = -1
      tick()
      continue
    }
    select(id)
    let x = pkg.x
    if (pkg.held >= 0) {
      const choice = carts(a, r().lane).find((c) => c.color === pkg.color)
      if (choice && !needsChute(a, pkg)) {
        x = choice.x
        if (Math.abs(x - r().x) < 30) {
          press(K.b)
          goal = -1
          continue
        }
      } else {
        const route =
          routes(a, r().lane).find((c) => c.to === destination(a, pkg.color)) || routes(a, r().lane)[0]
        if (a.index !== 2 || (route.x < 160 && r().x < 159) || (route.x > 160 && r().x > 161)) {
          press(K.hit)
          continue
        }
        x = route.x
      }
    } else if (Math.abs(x - r().x) < 19) {
      tick()
      continue
    }
    tick(r().x < x ? K.right : K.left)
  }
}

import { current, ledge } from '../src/arcade/climb.ts'
export function climbSteps(p, limit = Infinity) {
  const { g, tick, select, r } = p,
    a = g.arc
  let cool = 0
  for (let i = 0; i < 10100 && !a.finish && a.progress < limit; i++) {
    if (!a.practice && a.remaining <= 8) {
      tick(0, a.remaining)
      break
    }
    const lane = current(a)
    select(lane)
    const q = ledge(a, lane, a.lifts[lane], g.w.t)
    const dx = q.x - r().x
    const move = dx > 6 ? K.right : dx < -6 ? K.left : 0
    if (r().ground) {
      tick()
      tick(K.a | move)
    } else if (a.twist === Rule.chain && r().y < q.y - 2 && Math.abs(dx) < 16 && r().vy > 0) tick(K.hit)
    else tick(K.a | move)
  }
}

export function tune(p, limit = Infinity) {
  const { g, tick, select, press, r } = p,
    a = g.arc
  let n = 0
  while (!a.finish && a.progress < limit && n++ < 600) {
    if (a.current !== -1 || a.twin !== -1 || a.countdown) {
      tick(0, 24)
      continue
    }
    for (let i = 0; i < 4; i++) {
      if (a.finish) return
      if (!a.practice && a.remaining < 12) {
        tick(0, a.remaining)
        return
      }
      select(i)
      if (!r().job) press(K.b)
      const q = a.relays[i]
      for (let j = 0; j < q.angles.length; j++) {
        if (a.finish) return
        const k = q.cursor
        if (q.angles[k] !== q.target[k]) press(K.up)
        press(K.right)
        tick(0, 8)
      }
    }
    if (!a.finish) press(K.a)
  }
}
