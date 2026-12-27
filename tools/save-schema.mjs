import { writeFile } from 'node:fs/promises'
import { roomState } from '../src/play/world.ts'
import { chapterID, rooms } from '../src/play/levels.ts'
import { parts } from '../src/looks.ts'
import { perks } from '../src/saves.ts'
import { cast } from '../src/play/story.ts'
import { plans, planId } from '../src/club/plans.ts'

// Portable Saves 1 uses closed, bounded JSON. Keep generated schema 1
// stable across cosmetic releases. New persisted shapes need a new schema.
const str = (maxLength = 64, minLength = 0) => ({ type: 'string', minLength, maxLength })
const num = (minimum = -1e14, maximum = 1e14) => ({ type: 'number', minimum, maximum })
const int = (maximum = Number.MAX_SAFE_INTEGER, minimum = 0) => ({ type: 'integer', minimum, maximum })
const bool = { type: 'boolean' }
const only = (v) => (typeof v === 'string' ? { ...str(v.length), const: v } : { ...int(), const: v })
const one = (list) => ({ ...str(Math.max(...list.map((v) => v.length))), enum: list })
const maybe = (rule) => ({ ...rule, type: [rule.type, 'null'] })
const arr = (items, maxItems, minItems = 0) => ({ type: 'array', items, minItems, maxItems })
const fixed = (items, n) => arr(items, n, n)
const obj = (properties, required = Object.keys(properties)) => ({
  type: 'object',
  additionalProperties: false,
  properties,
  required,
})
const fields = (keys, fn) => Object.fromEntries(keys.map((k) => [k, fn(k)]))
function shape(value) {
  if (Array.isArray(value)) {
    if (!value.length) throw Error('Declare the item type for an empty list')
    return fixed(shape(value[0]), value.length)
  }
  if (typeof value === 'number') return num()
  if (typeof value === 'boolean') return bool
  if (typeof value === 'string') return str(170)
  return obj(fields(Object.keys(value), (k) => shape(value[k])))
}

const plansByID = plans.map(planId)
const roomIds = rooms.map((r) => r.id)
const room = one(roomIds)
const route = one(['', 'graphite', 'diamond'])
const ticks = int(1e10)
const labels = str(64, 1)
const look = obj(fields(Object.keys(parts), (k) => int(parts[k].length - 1)))
const hero = obj({ id: int(3), name: str(9, 1), look, perks: arr(one(perks), 2) })
const card = obj({
  best: ticks,
  clean: ticks,
  guided: bool,
  older: int(1e9),
  history: arr(int(255), 256),
  redo: arr(int(255), 256),
})
const club = obj({
  version: only(1),
  selected: one(plansByID),
  cards: obj(
    fields(plansByID, () => card),
    [],
  ),
})
const bubble = obj(
  {
    speaker: str(49),
    text: str(299),
    role: one(['0', '1', '2', '3', ...Object.keys(cast)]),
    line: str(79, 1),
  },
  ['speaker', 'text'],
)
const crossing = obj({
  from: int(48),
  to: int(48),
  x: num(0),
  u: num(0),
  y: num(-45, 182),
  v: num(-45, 182),
  frames: int(65, 10),
})
const overrides = {
  id: room,
  t: ticks,
  variant: int(1e6),
  step: int(500),
  xp: int(1e6),
  route,
  crossings: arr(crossing, 80),
  dialogue: arr(bubble, 32),
  flags: arr(labels, 96),
  coins: arr(int(10000), 300),
}
const base = roomState(rooms[0])
const world = obj(fields(Object.keys(base), (key) => overrides[key] ?? shape(base[key])))
const contract = obj({
  version: only(2),
  curve: only(2),
  club,
  chapter: only(chapterID),
  name: str(14, 1),
  party: fixed(hero, 4),
  xp: int(1e7),
  ticks,
  node: room,
  previous: room,
  atCamp: bool,
  finished: bool,
  route,
  cleared: arr(room, roomIds.length),
  reached: arr(room, roomIds.length, 1),
  bars: arr(int(6, 1), 6),
  flags: arr(labels, 500),
  best: obj(
    fields(roomIds, () => ticks),
    [],
  ),
  lamps: obj(
    fields(
      rooms.filter((r) => r.kind === 'cart').map((r) => r.id),
      () => int(10000),
    ),
    [],
  ),
  world: maybe(world),
})
await writeFile('site/campaign-v1.json', JSON.stringify(contract) + '\n')
