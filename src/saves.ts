import type { Managed } from './managed.ts'
import { railway } from './play/courses.ts'
import { validBubble } from './play/story.ts'
import { album, validAlbum } from './club/album.ts'
import { defaultMap } from './input.ts'
import { validMechanisms } from './room-check.ts'
import { copy, four, seq } from './util.ts'
import { chapterID, findRoom, firstRoom, rooms } from './play/levels.ts'
import { roomState, type Hero, type World } from './play/world.ts'
import { recover } from './play/motion.ts'
import { isLook, names, defaults, type Look } from './looks.ts'
import { initialOptions, type Options } from './settings.ts'
export const campaignKey = (i: number) => 'splitstone.campaign.v2.' + (i + 1)
export const prefKey = 'splitstone.preferences.v1'
export const wardrobeKey = 'splitstone.outfits.v1'
export type Route = '' | 'graphite' | 'diamond'
export const perks = [
  'Shell',
  'Deflector',
  'Shockwave',
  'Rescue roll',
  'Quick feet',
  'Soft landing',
  'Harmony',
  'Afterglow',
]
const earlyGates = [0, 140, 360, 640, 940, 1330, 1770, 2300]
export const xpGates = [0, 200, 520, 950, 1490, 2075, 2710, 3490]
export const level = (xp: number) => xpGates.filter((v) => v <= xp).length
export const maxBytes = 170000
export const defaultParty = (): Hero[] =>
  four((id) => ({ id, name: names[id], look: copy(defaults[id]), perks: [] }))
export function journey(name: string, party = defaultParty()) {
  return {
    version: 2,
    curve: 2,
    club: album(),
    chapter: chapterID,
    name,
    party: copy(party),
    xp: 0,
    ticks: 0,
    node: firstRoom,
    previous: firstRoom,
    atCamp: false,
    finished: false,
    route: '' as Route,
    cleared: [] as string[],
    reached: [firstRoom],
    bars: [] as number[],
    flags: [] as string[],
    best: {} as Record<string, number>,
    lamps: {} as Record<string, number>,
    world: null as World | null,
  }
}
export type Journey = ReturnType<typeof journey>
export type Slot = { data: Journey | null; damaged: boolean; recovered: boolean; volatile?: boolean }
export interface StorageLike {
  getItem: (k: string) => string | null
  setItem: (k: string, s: string) => void
  removeItem: (k: string) => void
}
export function cleanName(s: string, max = 14) {
  return s
    .replace(/[^a-zA-Z0-9 .!?'\-]/g, '')
    .replace(/ +/g, ' ')
    .slice(0, max)
}
const named = (v: unknown, n = 14) =>
  typeof v === 'string' && v.length > 0 && v === v.trim() && cleanName(v, n) === v
const integer = (v: unknown, n = 1e10) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= n
const obj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const list = (arr: unknown, n: number, valid: (item: unknown) => boolean) =>
  Array.isArray(arr) && arr.length <= n && arr.every(valid)
const label = (s: unknown) => typeof s === 'string' && /^[A-Za-z0-9_.\-]{1,64}$/.test(s)
function isParty(p: unknown): p is Hero[] {
  return (
    Array.isArray(p) &&
    p.length === 4 &&
    p.every(
      (q, i) =>
        obj(q) &&
        q.id === i &&
        isLook(q.look) &&
        named(q.name, 9) &&
        list(q.perks, 2, (k) => typeof k === 'string' && perks.includes(k)) &&
        new Set(q.perks as string[]).size === (q.perks as string[]).length,
    )
  )
}
// An earlier file had a single progress pointer. Give it explicit checkpoints
// and fresh defaults. Unknown versions and malformed records remain untouched.
function migrate(v: Record<string, unknown>) {
  if (v.lamps === undefined) v.lamps = {}
  if (v.club === undefined) v.club = album()
  if (v.version === 1) {
    const node = v.node || firstRoom
    v = { ...journey(''), curve: 1, ...v, version: 2, node, previous: node, reached: [node], world: null }
  }
  // Preserve levels, equipped perks and progress between levels from the first builds.
  if (
    v.version === 2 &&
    (v.curve === undefined || v.curve === 1) &&
    typeof v.xp === 'number' &&
    integer(v.xp, 1e7)
  ) {
    const xp = v.xp,
      n = earlyGates.filter((gate) => xp >= gate).length - 1
    const span = earlyGates[n + 1] - earlyGates[n]
    const value =
      span > 0
        ? xpGates[n] + Math.floor(((xp - earlyGates[n]) * (xpGates[n + 1] - xpGates[n])) / span)
        : Math.max(xp, xpGates[n])
    return { ...v, curve: 2, xp: value }
  }
  return v
}
function shape(value: unknown, base: unknown): boolean {
  if (Array.isArray(base))
    return Array.isArray(value) && value.length === base.length && value.every((n, i) => shape(n, base[i]))
  if (obj(base))
    return obj(value) && Object.keys(base).every((k) => Object.hasOwn(value, k) && shape(value[k], base[k]))
  if (typeof base === 'number')
    return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) < 1e10
  if (typeof base === 'string') return typeof value === 'string' && value.length <= 170
  return typeof base === typeof value
}
function validRoom(w: World, id: string) {
  const def = findRoom(id)!
  if (!obj(w) || w.id !== id || !integer(w.variant, 1e6)) return false
  const proto = roomState(def, w.variant)
  const fixed = { ...w, dialogue: [], coins: [], flags: [], crossings: [] }
  if (
    !list(
      w.crossings,
      80,
      (r) =>
        obj(r) &&
        integer(r.from, 48) &&
        integer(r.to, 48) &&
        integer(r.frames, 65) &&
        (r.frames as number) >= 10 &&
        [r.x, r.u].every((x) => typeof x === 'number' && x >= 0 && x <= def.length) &&
        [r.y, r.v].every((y) => typeof y === 'number' && y >= -45 && y <= 182),
    )
  )
    return false
  if (
    !shape(fixed, proto) ||
    !integer(w.t) ||
    !integer(w.step, 500) ||
    !integer(w.xp, 1e6) ||
    !list(w.dialogue, 32, (v) => obj(v) && validBubble(v)) ||
    !list(w.flags, 96, label) ||
    !list(w.coins, 300, (n) => integer(n, 10000))
  )
    return false
  return validMechanisms(def, w)
}
export function decode(raw: string | null): Journey | null {
  if (!raw || raw.length > maxBytes) return null
  try {
    const base = JSON.parse(raw)
    if (!obj(base)) return null
    const f = migrate(base) as Journey
    const node = (s: unknown) => typeof s === 'string' && !!findRoom(s)
    if (
      f.version !== 2 ||
      f.curve !== 2 ||
      !validAlbum(f.club) ||
      f.chapter !== chapterID ||
      !named(f.name) ||
      !isParty(f.party) ||
      !integer(f.xp, 1e7) ||
      !integer(f.ticks) ||
      !node(f.node) ||
      !node(f.previous) ||
      !list(f.cleared, rooms.length, node) ||
      !list(f.reached, rooms.length, node) ||
      !f.reached.includes(f.node) ||
      new Set(f.reached).size !== f.reached.length ||
      new Set(f.cleared).size !== f.cleared.length ||
      !['', 'graphite', 'diamond'].includes(f.route) ||
      !list(f.flags, 500, label) ||
      !list(f.bars, 6, (n) => integer(n, 6) && n !== 0) ||
      new Set(f.bars).size !== f.bars.length ||
      typeof f.finished !== 'boolean' ||
      typeof f.atCamp !== 'boolean' ||
      !obj(f.lamps) ||
      !Object.entries(f.lamps).every(
        ([k, n]) =>
          findRoom(k)?.kind === 'cart' && f.cleared.includes(k) && integer(n, railway(k).lights.length),
      ) ||
      !obj(f.best) ||
      !Object.entries(f.best).every(([k, n]) => node(k) && integer(n)) ||
      f.party.some((p) => p.perks.some((k) => perks.indexOf(k) >= level(f.xp))) ||
      (f.world !== null && !validRoom(f.world, f.node))
    )
      return null
    return f
  } catch {
    return null
  }
}
export function freezeRoom(w: World) {
  const q = copy(w)
  // The party and mechanisms survive a quit. A jump resumes from a foothold.
  for (const r of q.rocks) {
    if (!r.job) {
      if (!r.ground || r.hurt) recover(r)
      r.vx = r.vy = 0
      r.hit = r.buffer = r.land = r.launch = 0
      r.roll = r.brace = r.pound = false
    }
  }
  q.ping.time = 0
  return q
}
export class Files {
  io: StorageLike
  managed?: Managed
  private warning = ''
  // Keep the exact source that the player saw at selection time. In a
  // normal browser another window can change a slot while it is open.
  private seen = new Map<number, { primary: string | null; spare?: string | null }>()
  private changed(i: number, primary: string | null, spare: string | null) {
    const prior = this.seen.get(i)
    return !!prior && (prior.primary !== primary || (prior.spare !== undefined && prior.spare !== spare))
  }
  // A failed autosave can still be exported from the library in this session.
  // The old on-disk copy must survive until we can write and read back the new one.
  private pending = new Map<number, { raw: string; base: string | null | undefined; conflict: boolean }>()
  get message() {
    if ([...this.pending.values()].some((v) => v.conflict))
      return 'File changed elsewhere. Export your in-memory copy before closing.'
    if (this.pending.size)
      return (
        'File ' +
        [...this.pending.keys()].map((n) => n + 1).join(', ') +
        ' in memory only. Export before closing.'
      )
    return this.warning
  }
  constructor(io: StorageLike) {
    this.io = io
    if ('flush' in io) this.managed = io as Managed
  }
  async eraseManaged(index: number) {
    if (!this.managed || !(await this.managed.erase(index))) return false
    this.pending.delete(index)
    this.seen.delete(index)
    return true
  }
  read(key: string) {
    try {
      return this.io.getItem(key)
    } catch {
      this.warning = 'Storage is unavailable. Saves will not persist.'
      return null
    }
  }
  write(key: string, s: string) {
    try {
      this.io.setItem(key, s)
      if (this.io.getItem(key) !== s) throw new Error()
      this.warning = ''
      return true
    } catch {
      this.warning = 'Save failed. Check free space or export the file before closing.'
      return false
    }
  }
  load(i: number): Slot {
    const entry = this.pending.get(i)
    if (entry) return { data: decode(entry.raw), damaged: false, recovered: false, volatile: true }
    const key = campaignKey(i),
      raw = this.read(key),
      data = decode(raw)
    if (data) {
      this.seen.set(i, { primary: raw })
      return { data, damaged: false, recovered: false }
    }
    const spare = this.read(key + '.good'),
      old = decode(spare)
    this.seen.set(i, { primary: raw, spare })
    return { data: old, recovered: !!old, damaged: !old && (raw !== null || spare !== null) }
  }
  readAll() {
    return seq(6, (i) => this.load(i))
  }
  store(i: number, f: Journey, keepInMemory = false, creating = false) {
    const raw = JSON.stringify(f),
      key = campaignKey(i)
    if (!integer(i, 5) || !decode(raw)) {
      this.warning = 'Save check failed. The last valid file is safe.'
      return false
    }
    const memory = this.pending.get(i)
    let prev: string | null | undefined, spare: string | null
    const failed = (conflict = false) => {
      if (keepInMemory && !(conflict && creating))
        this.pending.set(i, {
          raw,
          base: memory ? memory.base : prev,
          conflict: conflict || !!memory?.conflict,
        })
      return false
    }
    try {
      prev = this.io.getItem(key)
      spare = this.io.getItem(key + '.good')
    } catch {
      this.warning = 'Storage unavailable. Could not check the current file.'
      return failed()
    }
    const stale = memory
      ? memory.conflict ||
        (memory.base !== prev && memory.raw !== prev && (memory.base !== undefined || prev || spare))
      : this.changed(i, prev, spare)
    if (stale && prev !== raw) {
      this.warning = 'File changed elsewhere. Check the new copy before replacing it.'
      return failed(true)
    }
    if (prev !== raw) {
      if (prev && decode(prev) && !this.write(key + '.good', prev)) return failed()
      if (!this.write(key, raw)) return failed()
    }
    this.pending.delete(i)
    this.seen.set(i, { primary: raw })
    if (!decode(spare) && !decode(prev) && !this.write(key + '.good', raw)) {
      this.warning = 'Campaign saved. No space for a backup.'
    } else this.warning = ''
    return true
  }
  erase(i: number) {
    if (this.managed || !integer(i, 5)) return false
    const key = campaignKey(i),
      memory = this.pending.get(i)
    try {
      const prev = this.io.getItem(key),
        spare = this.io.getItem(key + '.good')
      if (
        memory
          ? memory.conflict || (memory.base !== prev && memory.raw !== prev)
          : this.changed(i, prev, spare)
      ) {
        this.warning = 'File changed elsewhere. Nothing erased.'
        return false
      }
      this.io.removeItem(key + '.good')
      this.io.removeItem(key)
      if (this.io.getItem(key) !== null || this.io.getItem(key + '.good') !== null) throw new Error()
      this.pending.delete(i)
      this.seen.set(i, { primary: null, spare: null })
      this.warning = ''
      return true
    } catch {
      this.warning = 'Could not erase the file.'
      return false
    }
  }
  options() {
    const o = initialOptions()
    try {
      const v = JSON.parse(this.read(prefKey) || 'null')
      if (v?.version === 1) {
        for (const k of Object.keys(o) as (keyof Options)[]) {
          const value = v[k]
          if (k === 'mapping') {
            if (
              Array.isArray(value) &&
              [4, defaultMap.length].includes(value.length) &&
              new Set(value).size === value.length &&
              value.every((n) => integer(n, value.length - 1))
            )
              o.mapping = [...value, ...defaultMap.slice(value.length)]
          } else if (
            typeof o[k] === 'boolean'
              ? typeof value === 'boolean'
              : integer(value, k === 'assist' || k === 'hints' ? 2 : k === 'vibration' ? 1 : 10)
          ) {
            Object.assign(o, { [k]: value })
          }
        }
      }
    } catch {}
    return o
  }
  presets(): { party: Hero[]; favorites: Look[] } {
    try {
      const v = JSON.parse(this.read(wardrobeKey) || 'null')
      if (v?.version === 1 && isParty(v.party) && list(v.favorites, 6, isLook))
        return { party: v.party, favorites: v.favorites }
    } catch {}
    return { party: defaultParty(), favorites: [] }
  }
}
