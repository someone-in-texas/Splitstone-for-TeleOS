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

const shortShelf = 86
const edgeInset = 3
function spacesBeside(left: number, right: number, x: number) {
  if (right <= left) return 0
  const center = clamp(x, left, right)
  return Math.floor((center - left) / 23) + Math.floor((right - center) / 23)
}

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

// Waiting companions can make room for a player who has stopped beside
// them. Keep each on its own safe footing. A switch, a parked rock or a
// parcel must stay exactly where the player left it.
export function makeRoom(g: Run, r: Body, floor: Platform[]) {
  if (r.id === g.w.parcel.holder || !r.ground || r.park || r.job || r.hurt) return
  const fixed = g.w.rocks.filter(
    (q) =>
      q !== r &&
      q.lane === r.lane &&
      q.ground &&
      !q.hurt &&
      Math.abs(q.y - r.y) < 20 &&
      (g.crew.owner(q.id) >= 0 || q.park || q.job || q.id === g.w.parcel.holder || q.id < r.id),
  )
  if (!fixed.some((q) => Math.abs(q.x - r.x) < 34 && Math.abs(q.vx) < 0.35)) return
  const base = floor[surface(floor, r.x, r.y)]
  if (!base?.safe || !['ground', 'ledge', 'slope'].includes(base.kind)) return
  const inset = base.end - base.x < shortShelf ? edgeInset : 10
  const low = Math.max(16, base.x + inset),
    high = Math.min(g.right(r) - 16, base.end - inset)
  // At a wall or switch even a shorter step can clear the overlap.
  let target: number | undefined
  for (const gap of [35, 30, 24]) {
    if (fixed.every((q) => Math.abs(q.x - r.x) >= gap - 1)) return
    target = fixed
      .flatMap((q) => [q.x - gap, q.x + gap])
      .filter((x) => x >= low && x <= high && fixed.every((q) => Math.abs(q.x - x) >= gap - 1))
      .sort((a, b) => Math.abs(a - r.x) - Math.abs(b - r.x))[0]
    if (target !== undefined) break
  }
  if (target === undefined) return
  const next = toward(r.x, target, 2.32)
  r.vx = next - r.x
  r.face = Math.sign(r.vx)
  r.stride += Math.abs(r.vx)
  r.x = r.lastX = next
  r.y = r.lastY = top(base, next)
}

// Try each split of companions to the left and right. Keep the widest
// spacing that fits, preferring to wait behind the leader on a tie.
function waitingSpot(low: number, high: number, leader: Body, index: number, count: number) {
  if (high <= low) return low
  // Once the jumper is clear of a small ledge, use the whole shelf until
  // a landing proves the next crossing. Never follow them into empty air.
  const clear = leader.y < leader.lastY - 29 || leader.x < low - 24 || leader.x > high + 24
  if (!leader.ground && clear && count > 1 && high - low < 30 * count)
    return low + ((high - low) * index) / (count - 1)
  const x = clamp(leader.ground ? leader.x : leader.lastX, low, high)
  // Keep the travelling row stable on long stretches.
  if ((leader.stride || !leader.ground) && high - low >= count * 36) {
    const start = clamp(leader.face > 0 ? x - count * 36 : x, low, high - count * 36)
    const skip = Math.round((x - start) / 36)
    return start + 36 * (index < skip ? index : index + 1)
  }
  let best = -1,
    target = x
  for (let behind = count; behind >= 0; behind--) {
    const left = leader.face > 0 ? behind : count - behind
    const before = left ? Math.min(36, (x - low) / left) : 36
    const after = left < count ? Math.min(36, (high - x) / (count - left)) : 36
    const gap = Math.min(before, after)
    if (gap <= best) continue
    best = gap
    target = index < left ? x - (left - index) * before : x + (index - left + 1) * after
  }
  return target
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
    const footX = leader.ground ? leader.x : leader.lastX
    const landing = surface(floor, footX, leader.ground ? leader.y : leader.lastY)
    const to = group[landing]
    if (from === undefined || to === undefined) return
    const region = floor.filter((_, i) => group[i] === from)
    const left = Math.min(...region.map((p) => p.x)),
      right = Math.max(...region.map((p) => p.end))
    // A player standing off center may need all the width of the shelf.
    const tight =
      right - left < shortShelf ||
      (leader.ground && !leader.stride && spacesBeside(left + 7, right - 7, footX) < 3)
    const inset = tight ? edgeInset : 7
    const low = Math.max(15, left + inset),
      high = Math.min(g.right(r) - 15, right - inset)
    if (from === to && (r.x < low || r.x > high)) {
      const x = toward(r.x, clamp(r.x, low, high), 2)
      r.vx = x - r.x
      r.x = x
      return
    }
    const arc = from !== to ? route(g.w.crossings, from, to) : undefined
    const delta = leader.x - r.x
    // With multiple players or a parked rock, the usual trailing row can
    // be occupied. Settle around those positions without changing leaders
    // back and forth each time a companion crosses the midpoint.
    const together = leader.ground && !leader.stride && Math.abs(delta) < 156
    const occupied = g.crew.count > 1 || g.w.rocks.some((a) => a.park || a.job)
    const entering =
      !g.w.crossings.length &&
      ((together && leader.x < 166) || (leader.x < 141 && leader.face === 1 && delta < 0))
    if (!arc && (to !== from || entering || (occupied && together))) {
      makeRoom(g, r, floor)
      return
    }
    let dest: number
    if (arc) {
      // A nearby companion can wait one jump back on a full shelf.
      // Never delay a longer catch-up route, a reunion or a second player.
      const shelf = floor[landing]
      if (
        arc.to === to &&
        g.crew.count === 1 &&
        !g.w.solved &&
        Math.abs(delta) < 176 &&
        shelf.end - shelf.x < shortShelf &&
        group.indexOf(to) === group.lastIndexOf(to)
      ) {
        const start = shelf.x + edgeInset
        const end = Math.min(shelf.end - edgeInset, g.right(leader) - 15)
        // An airborne companion has already claimed a space.
        const there = g.w.rocks.filter(
          (a) =>
            a !== leader &&
            (this.air[a.id]?.arc.to === to || (a.ground && group[surface(floor, a.x, a.y)] === to)),
        )
        if (there.length >= Math.max(1, spacesBeside(start, end, footX))) {
          makeRoom(g, r, floor)
          return
        }
      }
      dest = arc.x
      if (Math.abs(r.x - dest) < (7 - (g.w.t - this.lastLaunch)) * 3.94) return
      if (Math.abs(dest - r.x) <= 3.6) {
        this.lastLaunch = g.w.t
        this.glide(g, r, (this.air[r.id] = { arc, age: 0 }))
        return
      }
    } else {
      const others = g.w.rocks
        .filter(
          (a) =>
            g.crew.owner(a.id) < 0 &&
            !a.park &&
            !a.job &&
            a.ground &&
            group[surface(floor, a.x, a.y)] === from,
        )
        .sort((a, b) => a.x - b.x || a.id - b.id)
      dest = waitingSpot(low, high, leader, others.indexOf(r), others.length)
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
