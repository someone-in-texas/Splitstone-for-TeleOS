import { firstLetter, lastLetter } from './play/letters.ts'
import { bankAmber, souvenirs } from './collection.ts'
import { parts } from './looks.ts'
import { freezeRoom, type Journey, type Route, type Files } from './saves.ts'
import { findRoom } from './play/levels.ts'
import type { Run } from './play/run.ts'
import { Story } from './play/story.ts'
import { copy } from './util.ts'
export const add = <T>(xs: T[], x: T) => {
  if (!xs.includes(x)) xs.push(x)
}
// Keep finished as the durable unlock for the first credits and Puzzle Club.
// Old saves enter the second story only when the party chooses it at camp.
export const completeStory = (f: Journey) => f.cleared.includes(lastLetter)
export const chapterReady = (f: Journey) => f.finished && !completeStory(f) && findRoom(f.node)!.stage <= 6
export const canContinue = (f: Journey) => !completeStory(f) && !chapterReady(f)

// The original campaign checkpoint and story branch never point into a replay.
// Its optional discoveries and best times can still come home with the party.
export class Expedition {
  slot: number
  f: Journey
  store: Files
  replay = false
  variant = 0
  prize = ''
  replayRoute: Route = ''
  readonly story = new Story()
  constructor(slot: number, f: Journey, storage: Files) {
    this.slot = slot
    this.f = copy(f)
    this.store = storage
  }
  get route() {
    return this.replay ? this.replayRoute : this.f.route
  }
  snapshot(g?: Run) {
    if (g && !g.arc && !this.replay && g.w.id === this.f.node) {
      this.f.world = freezeRoom(g.w)
      g.dirty = false
    }
    return this.store.store(this.slot, this.f, true)
  }
  startLetters() {
    const f = this.f
    if (!chapterReady(f)) return
    f.previous = f.node
    f.node = firstLetter
    f.world = null
    add(f.reached, firstLetter)
  }
  beginReplay() {
    this.replay = true
    this.replayRoute = this.f.route
    this.variant = 1 + Math.floor(Math.random() * 8486)
  }
  complete(g: Run) {
    const { w, def } = g,
      f = this.f
    if (!w.solved || g.arc) return ''
    const old = f.best[def.id],
      first = !f.cleared.includes(def.id)
    if (!old || w.t < old) f.best[def.id] = w.t
    const before = souvenirs(f)
    if (def.kind === 'cart') f.lamps[def.id] = Math.max(f.lamps[def.id] ?? 0, w.coins.length)
    if (first) f.xp += w.xp
    add(f.cleared, def.id)
    add(f.reached, def.id)
    if (w.bar && !f.bars.includes(def.stage)) {
      add(f.bars, def.stage)
      f.xp += f.party.some((p) => p.perks.includes('Harmony')) ? 115 : 90
    }
    for (const flag of w.flags) if (flag.startsWith('found.')) add(f.flags, flag)
    const next = g.next || ''
    if (def.kind === 'fork' && w.route) {
      if (this.replay) this.replayRoute = w.route
      else if (!f.route) f.route = w.route
      add(f.flags, 'route.' + w.route)
    }
    f.xp += bankAmber(f, def, w.coins)
    this.prize = souvenirs(f)
      .filter((n) => !before.includes(n))
      .map((n) => parts.hat[n])
      .join(' and ')
    if (this.replay) {
      // A remix must never finish the second story behind the back of
      // an in-progress checkpoint. Return at the first unseen scene.
      if (!next || findRoom(next)?.stage !== def.stage || (def.stage > 6 && !f.cleared.includes(next))) {
        this.replay = false
        this.snapshot()
        return ''
      }
      this.snapshot()
      return next
    }
    f.world = null
    f.previous = f.node
    if (next) {
      f.node = next
      add(f.reached, next)
      f.atCamp = findRoom(next)!.stage !== def.stage
    } else {
      f.finished = true
      f.atCamp = true
    }
    this.snapshot()
    return f.atCamp ? '' : next
  }
}
