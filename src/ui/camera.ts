import type { Run } from '../play/run.ts'
import { clamp } from '../util.ts'
import { held } from '../arcade/delivery.ts'
import { carrySpot } from '../art/arcade.ts'

export type Pane = {
  x: number
  y: number
  w: number
  h: number
  s: number
  id: number
  mini: boolean
  shared: boolean
  seat: number
}
export function layout(g: Run): Pane[] {
  const { crew } = g,
    seats = crew.people,
    ids = seats.map((i) => crew.seats[i])
  const box = (
    id: number,
    x: number,
    y: number,
    w: number,
    h: number,
    s: number,
    mini = false,
    shared = false,
  ) => ({ id, seat: crew.owner(id), x, y, w, h, s, mini, shared })
  if (!crew.overview && !g.split) return [box(ids[0], 0, 0, 640, 360, 1.5, false, true)]
  // Order the remaining views by rock, leaving human panes anchored even on a swap.
  const others = [0, 1, 2, 3].filter((i) => !ids.includes(i))
  if (!crew.overview && crew.count === 1)
    return [
      box(
        ids[0],
        0,
        0,
        448,
        360,
        ['rail', 'radio', 'signals', 'cases', 'shutters', 'proof', 'current', 'rain'].includes(g.def.kind)
          ? 1.25
          : 1.5,
      ),
      ...others.map((id, i) =>
        box(
          id,
          448,
          i * 120,
          192,
          120,
          g.def.lanes === 2 ||
            ['rail', 'radio', 'signals', 'cases', 'shutters', 'proof', 'current', 'rain'].includes(g.def.kind)
            ? 0.5
            : 0.75,
          true,
        ),
      ),
    ]
  if (!crew.overview && crew.count === 2) return ids.map((id, i) => box(id, 0, i * 180, 640, 180, 1))
  return [...ids, ...others].map((id, i) => box(id, (i % 2) * 320, Math.floor(i / 2) * 180, 320, 180, 1))
}

export type Camera = { id: number; left: number; lift: number; x: number; y: number; rise: number }
export function frame(g: Run, p: Pane, prior?: Camera): Camera {
  const { w, def } = g,
    r = w.rocks[p.id],
    width = p.w / p.s,
    height = p.h / p.s
  const xs = p.shared ? w.rocks.map((q) => q.x) : [r.x]
  const first = Math.min(...xs),
    last = Math.max(...xs)
  let at = (first + last) / 2
  // The mill's two lower previews favor opposite ends of the raft.
  if (p.mini && def.kind === 'water') at = r.id === 3 ? 368 : r.id === 2 ? 252 : 174
  const locked =
    def.kind === 'rail' ||
    (!w.solved &&
      (['circuit', 'lens', 'signals', 'cases', 'shutters'].includes(def.kind) ||
        (def.kind === 'ledger' && !r.lane)))
  // Start with the whole clue on screen. A player can reach the far side
  // of one case before the other doors open, or leave while still split.
  const desired = locked ? Math.max(0, r.x + 39 - width) : at - width * (p.shared ? 0.5 : 0.43)
  const target = width > def.length ? (def.length - width) / 2 : clamp(desired, 0, def.length - width)
  const snap = !prior || prior.id !== p.id || g.opt.reduceMotion
  const smooth = snap ? target : clamp(prior.left + (target - prior.left) * 0.14, target - 16, target + 16)
  // Even after a sudden rescue or a cohort change, keep the feet in frame.
  const courier = def.kind === 'delivery' || def.kind === 'send'
  const margin = courier ? 24 : 15
  const left = clamp(smooth, last + margin - width, first - margin)
  const rise = Math.round(g.arc?.rise[r.lane] || 0)
  const level = 136 - height * 0.73
  const high = p.shared ? Math.min(...w.rocks.map((q) => q.y)) : r.y
  let goal = g.arc ? 0 : Math.min(0, high - 72 - level)
  if (courier) {
    // A parcel can ride above the hat if both hands are blocked. Include
    // both couriers in the shot, but keep the ground visible on normal hops.
    const inset = p.h === 360 ? 54 / p.s : p.mini ? 21 / p.s : p.y === 180 ? 16 : 5
    for (const q of w.rocks) {
      if (q.lane !== r.lane || q.x < left - 18 || q.x > left + width + 18) continue
      goal = Math.min(goal, q.y - 55 - inset - level)
      if (g.arc ? held(g, q) : w.parcel.holder === q.id)
        goal = Math.min(goal, carrySpot(g, q).y - 17 - inset - level)
    }
  }
  const lift = snap
    ? goal
    : clamp(prior.lift + (goal - prior.lift) * 0.2, goal - 19, goal + (courier ? 0 : 19))
  return { left, lift, id: p.id, x: Math.round(left), y: Math.round(level + lift) - rise, rise }
}
