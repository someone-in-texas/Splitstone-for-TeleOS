import { match, move, explore, path, type Plan, type State } from './machines.ts'
import { planById, planId, plans } from './plans.ts'

export function card() {
  return { best: 0, clean: 0, guided: false, older: 0, history: [] as number[], redo: [] as number[] }
}
export type Card = ReturnType<typeof card>
export type Album = { version: 1; selected: string; cards: Record<string, Card> }
export const album = (): Album => ({ version: 1, selected: planId(plans[0]), cards: {} })
export function playHistory(p: Plan, history: number[]) {
  let s: State | undefined = p.start
  for (const a of history) {
    s = move(p, s, a)
    if (!s || match(s, p.goal)) return
  }
  return s
}
export function validAlbum(v: Album) {
  if (
    !v ||
    v.version !== 1 ||
    !planById(v.selected) ||
    typeof v.cards !== 'object' ||
    !v.cards ||
    Array.isArray(v.cards)
  )
    return false
  for (const [id, c] of Object.entries(v.cards)) {
    const p = planById(id)
    if (
      !p ||
      !c ||
      typeof c.guided !== 'boolean' ||
      !Number.isSafeInteger(c.older) ||
      c.older < 0 ||
      c.older > 1e9 ||
      ![c.best, c.clean].every((n) => Number.isSafeInteger(n) && (n === 0 || (n >= p.par && n < 1e10))) ||
      (c.clean && (!c.best || c.clean < c.best)) ||
      !Array.isArray(c.history) ||
      !Array.isArray(c.redo) ||
      c.history.length + c.redo.length > 256 ||
      !playHistory(p, [...c.history, ...c.redo.slice().reverse()])
    )
      return false
  }
  return true
}
export function rewind(c: Card) {
  c.history = []
  c.redo = []
  c.guided = false
  c.older = 0
}
export function finish(c: Card) {
  const moves = c.older + c.history.length
  const previous = c.best
  if (!c.best || moves < c.best) c.best = moves
  if (!c.guided && (!c.clean || moves < c.clean)) c.clean = moves
  const record = { moves, clean: !c.guided, improved: !previous || moves < previous, first: !previous }
  rewind(c)
  return record
}
// Keep imports and autosaves small even after hundreds of experiments.
// Replace only the distant past with a shorter equivalent route. The score
// retains every move and the last 128 steps still undo exactly.
export function compact(p: Plan, c: Card) {
  if (c.history.length < 256) return
  const checkpoint = playHistory(p, c.history.slice(0, 128))!
  const q = explore(p, p.start, checkpoint, 160000, p.goal)
  const early = path(q)
  if (early.length >= 128 || !match(q.at(-1)!.s, checkpoint))
    throw new Error('Plan exceeds its tested diameter')
  c.history.splice(0, 128, ...early)
  c.older += 128 - early.length
}
