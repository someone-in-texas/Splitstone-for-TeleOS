import { rooms, type RoomDef } from './play/levels.ts'
import type { Journey } from './saves.ts'
import { seq } from './util.ts'
import { parts } from './looks.ts'

const all = (r: RoomDef) => 'amber.' + r.id
const fleck = (r: RoomDef, n: number) => 'fleck.' + r.id + '.' + n
export const coreHats = 20
export function flecks(f: Journey, r: RoomDef) {
  const done = f.flags.includes(all(r))
  return seq(r.amber?.length || 0, (i) => i).filter((i) => done || f.flags.includes(fleck(r, i)))
}
export function bankAmber(f: Journey, r: RoomDef, coins: number[]) {
  if (!r.amber || f.flags.includes(all(r))) return 0
  const old = flecks(f, r),
    fresh = coins.filter((i) => !old.includes(i))
  for (const n of fresh) f.flags.push(fleck(r, n))
  const done = old.length + fresh.length === r.amber.length
  if (done) {
    f.flags.push(all(r))
    f.flags = f.flags.filter((k) => !k.startsWith('fleck.' + r.id + '.'))
  }
  return 4 * fresh.length + (done ? 15 : 0)
}
export function collection(f: Journey, stage: number) {
  const routes = rooms.filter((r) => r.amber && r.stage === stage)
  // Either Carbon Line trail earns its souvenir. The two routes retain
  // independent marks and both can still be completed on the map.
  const counts = routes.map((r) => flecks(f, r).length)
  const found = stage === 4 ? Math.max(0, ...counts) : counts.reduce((a, b) => a + b, 0)
  const total = stage === 4 ? routes[0].amber!.length : routes.reduce((n, r) => n + r.amber!.length, 0)
  const hat = coreHats + (stage > 6 ? stage : stage - 1)
  return { found, total, hat, prize: parts.hat[hat], complete: total > 0 && found === total }
}
export function souvenirs(f?: Journey) {
  const unlocked = seq(coreHats, (i) => i)
  if (f) {
    for (let stage = 1; stage <= 6; stage++) {
      const item = collection(f, stage)
      if (item.complete) unlocked.push(item.hat)
    }
    if (f.bars.length === 6) unlocked.push(coreHats + 6)
    // Slot 26 already belongs to the six-bar Maestro in older files.
    for (let stage = 7; stage <= 9; stage++) {
      const item = collection(f, stage)
      if (item.complete) unlocked.push(item.hat)
    }
  }
  return unlocked
}
