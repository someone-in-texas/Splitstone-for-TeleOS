import { clamp, four, toward } from '../util.ts'
import { top, type Body, type Platform } from './world.ts'
import type { Run } from './run.ts'

export type Crossing = {
  from: number
  to: number
  x: number
  y: number
  u: number
  v: number
  frames: number
}
type Foot = { x: number; y: number; t: number }
type Flight = { arc: Crossing; age: number }

function surface(floor: Platform[], x: number, y: number) {
  return floor.findIndex((s) => x >= s.x - 6 && x <= s.end + 6 && Math.abs(y - top(s, x)) <= 5)
}
// Merge walkable seams and grades. Ledged shelves above the path are separate.
function zones(floor: Platform[]) {
  const group = floor.map((_, i) => i)
  for (const [i, p] of floor.entries())
    for (const [j, q] of floor.entries()) {
      if (i === j || Math.abs(p.end - q.x) > 8 || Math.abs(p.y + p.rise - q.y) > 6) continue
      const here = group[i],
        there = group[j]
      for (let k = 0; k < group.length; k++) if (group[k] === there) group[k] = here
    }
  return group
}
function route(known: Crossing[], from: number, to: number) {
  const search = [{ node: from, first: undefined as Crossing | undefined }],
    seen = new Set([from])
  for (const q of search) {
    for (const arc of known) {
      if (arc.from !== q.node || seen.has(arc.to)) continue
      if (arc.to === to) return q.first || arc
      seen.add(arc.to)
      search.push({ node: arc.to, first: q.first || arc })
    }
  }
}
export class Trail {
  private foot: (Foot | undefined)[] = four(() => undefined)
  private air: (Flight | undefined)[] = four(() => undefined)
  private lastLaunch = -99
  inFlight(r: Body) {
    return !!this.air[r.id]
  }
  takeControl(r: Body) {
    this.air[r.id] = undefined
  }
  before(g: Run, r: Body) {
    if (r.ground) this.foot[r.id] = { x: r.x, y: r.y, t: g.w.t }
  }
  landed(g: Run, r: Body, floor: Platform[]) {
    const start = this.foot[r.id]
    this.foot[r.id] = undefined
    if (!start || g.def.lanes !== 1 || g.arc || g.logic.holdFormation) return
    const group = zones(floor)
    const from = group[surface(floor, start.x, start.y)],
      to = group[surface(floor, r.x, r.y)]
    if (from == null || to == null || from === to) return
    const arc = {
      from,
      to,
      x: start.x,
      y: start.y,
      u: r.x,
      v: r.y,
      frames: clamp(g.w.t - start.t + 1, 10, 65),
    }
    const paths = g.w.crossings
    const prev = paths.findIndex((p) => p.from === from && p.to === to)
    if (prev >= 0) paths[prev] = arc
    else if (paths.length < 80) paths.push(arc)
  }
  private glide(g: Run, r: Body, f: Flight) {
    const { arc: a } = f
    const t = ++f.age / a.frames
    const next = a.x + (a.u - a.x) * t
    // Ballistic arc between two actual, safe footprints. A takeover retains
    // the current velocity and immediately returns to the regular integrator.
    const h = 0.5 * 0.245 * a.frames * a.frames
    const y = a.y + (a.v - a.y) * t - h * t * (1 - t)
    r.vx = next - r.x
    r.vy = y - r.y
    r.x = next
    r.y = y
    r.face = Math.sign(r.vx) || r.face
    r.air++
    r.coyote = 0
    r.ground = false
    r.roll = false
    if (t >= 1) {
      r.lastX = r.x
      r.lastY = r.y
      r.ground = true
      r.air = 0
      r.vy = 0
      r.land = 5
      this.air[r.id] = undefined
      g.particles(r, 'dust', 3)
    }
  }
  follow(g: Run, r: Body, floor: Platform[]) {
    const flight = this.air[r.id]
    if (flight) {
      this.glide(g, r, flight)
      return
    }
    const leader = g
      .active()
      .filter((a) => !a.hurt && !a.job && a.lane === r.lane)
      .sort((a, b) => Math.abs(a.x - r.x) - Math.abs(b.x - r.x))[0]
    if (!leader) return
    const group = zones(floor),
      from = group[surface(floor, r.x, r.y)]
    const to =
      group[surface(floor, leader.ground ? leader.x : leader.lastX, leader.ground ? leader.y : leader.lastY)]
    if (from === undefined || to === undefined) return
    const region = floor.filter((_, i) => group[i] === from)
    const low = Math.max(15, Math.min(...region.map((p) => p.x)) + 7)
    const high = Math.min(g.right(r) - 15, Math.max(...region.map((p) => p.end)) - 7)
    if (from === to && (r.x < low || r.x > high)) {
      const x = toward(r.x, clamp(r.x, low, high), 2)
      r.vx = x - r.x
      r.x = x
      return
    }
    const arc = from !== to ? route(g.w.crossings, from, to) : undefined
    if (!arc && to !== from) return
    const others = g.w.rocks.filter((a) => a !== leader && g.crew.owner(a.id) < 0 && !a.park && !a.job)
    const i = others.indexOf(r)
    const space = Math.min(33, (high - low) / (others.length + 1))
    const delta = leader.x - r.x
    if (!arc && !leader.stride && Math.abs(delta) < 122 && leader.x < 166 && !g.w.crossings.length) return
    if (!arc && leader.x < 141 && leader.face === 1 && delta < 0 && !g.w.crossings.length) return
    let dest = leader.x - leader.face * space * (i + 1)
    if (dest < low || dest > high) {
      const gap = leader.face > 0 ? leader.x - low : high - leader.x
      dest = leader.x + leader.face * space * (i + 1 - Math.floor(Math.max(0, gap) / space))
    }
    if (arc) {
      dest = arc.x
      if (g.w.t - this.lastLaunch < 7 && Math.abs(r.x - dest) < 5) return
      if (Math.abs(dest - r.x) <= 3.6) {
        this.lastLaunch = g.w.t
        this.glide(g, r, (this.air[r.id] = { arc, age: 0 }))
        return
      }
    }
    const end = arc ? dest : clamp(dest, low, high)
    const next = toward(r.x, end, 3.94)
    const ground = region.find((p) => next >= p.x - 5 && next <= p.end + 5)
    if (!ground) return
    const y = top(ground, next)
    if (Math.abs(y - r.y) > 7) return
    r.vx = next - r.x
    r.stride = r.vx ? r.stride + Math.abs(r.vx) : 0
    r.x = next
    r.y = y
    r.face = Math.sign(r.vx) || leader.face
    r.roll = !!r.vx && (leader.roll || Math.abs(r.vx) > 3.45)
    if (ground.safe) {
      r.lastX = next
      r.lastY = y
    }
  }
}
