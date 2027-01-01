import { pick, seeded } from '../util.ts'
import { Ink, GOLD, IVORY, MINT, gleam } from './ink.ts'
import { train } from './scenery.ts'
import { boat } from './purl.ts'
import { moth } from './home.ts'

const visits = ['swifts', 'letter', 'wave', 'moth', 'meteor'] as const
type Visit = (typeof visits)[number]
type Event = {
  kind: Visit | 'train'
  start: number
  duration: number
  reverse: boolean
  variant: number
}
// Open on the familiar tableau with Pip's carriage already on the bridge.
export const opening: Event = { kind: 'train', start: -566, duration: 1356, reverse: false, variant: 0 }
const seconds = { swifts: 7, letter: 8, wave: 3, moth: 5, meteor: 1.5, train: 21 }

export class TitleSequence {
  frame = 0
  event?: Event = opening
  private recent: Event['kind'][] = ['train', 'train']
  private departed = 0
  private next = 0
  private random: ReturnType<typeof seeded>
  constructor(seed = Date.now()) {
    // Idle time must never consume a board, wardrobe or puzzle random draw.
    this.random = seeded(seed)
  }
  tick() {
    const now = ++this.frame,
      r = this.random
    if (this.event) {
      if (now < this.event.start + this.event.duration) return
      if (this.event.kind === 'train') this.departed = now
      this.event = undefined
      // Count the quiet interval from the *end* of a visit. Occasionally
      // leave a longer stretch of just the river and the fireflies.
      this.next = now + Math.round(60 * (7 + r(7) + (r() < 0.18 ? r(6) : 0)))
      return
    }
    if (now < this.next) return
    // A train grows more likely the longer the bridge has been empty.
    // It can pass after a long rest or after several different little scenes.
    const away = (now - this.departed) / 60
    const clear = this.recent.some((kind) => kind !== 'train')
    const due = clear && away > 9 && (away >= 34 || r() < 0.5 + away / 75)
    const kind = due
      ? 'train'
      : pick(
          visits.filter((v) => !this.recent.includes(v)),
          r,
        )
    this.recent = [kind, this.recent[0]]
    this.event = {
      kind,
      start: now,
      duration: Math.round(seconds[kind] * 60 * (0.9 + r(0.2))),
      reverse: r() < 0.5,
      variant: Math.floor(r(12)),
    }
  }
}

export function waving(event: Event | undefined, frame: number, id: number) {
  if (event?.kind !== 'wave') return false
  const first = (event.reverse ? 2 : 0) + (event.variant % 2)
  const other = (event.reverse ? 0 : 2) + (Math.floor(event.variant / 2) % 2)
  const phase = (frame - event.start) / event.duration
  return (id === first && phase < 0.54) || (id === other && phase > 0.38 && phase < 0.94)
}

export function passing(d: Ink, event: Event, frame: number) {
  const { kind, start, duration, reverse, variant } = event
  const t = frame - start,
    f = t / duration
  if (f < 0 || f >= 1 || kind === 'wave') return
  d.save(reverse ? 640 : 0, 0, reverse ? -1 : 1, 1)
  const fade = Math.min(1, f * 6, (1 - f) * 6)
  if (kind === 'train') {
    d.clip(87, 100, 469, 106)
    train(d, -4 + f * 922, 203, f * 1356)
  } else if (kind === 'letter') {
    d.alpha(fade)
    const x = 211 + f * 218,
      y = 261 + (variant % 4) * 4 + 1.3 * Math.sin(t * 0.047)
    d.r(x - 24, y + 1, 29, 1, '#95618d')
    d.r(x - 31, y + 3, 15, 1, '#785589')
    for (let i = 0; i < 4; i++) {
      const w = 9 - i * 2
      d.r(x - w / 2 + 2 * Math.sin(t * 0.08 + i), y + 2 + i * 3, w, 1, i ? '#e7906b' : GOLD)
    }
    d.save(x, y, 0.74)
    boat(d, 0, 0, variant % 2 ? MINT : GOLD, true)
    d.end()
  } else if (kind === 'swifts') {
    d.alpha(fade * 0.88)
    for (let i = 0; i < 3 + (variant % 3); i++) {
      const x = 135 + f * 362 - i * 13,
        y = 146 + (i % 2) * 6 - 12 * Math.sin(f * Math.PI) + 2 * Math.sin(t * 0.042 + i)
      const wing = Math.round(2.5 * Math.sin(t * 0.21 + 3 * i))
      d.path('#312047', [x - 4, y - wing, x, y, x + 4, y - wing])
      d.r(x - 1, y, 3, 1, '#312047')
    }
  } else if (kind === 'moth') {
    // One of the little moths from the credits visits a trackside lamp.
    const x = 121 + (31 + variant) * (1 - f) + 8 * Math.sin(t * 0.052),
      y = 224 - 39 * Math.sin(f * Math.PI) + 4 * Math.sin(t * 0.117)
    d.alpha(fade)
    d.save(x, y, 0.62)
    moth(d, 0, 0, t * 0.52)
    d.end()
  } else {
    const x = 96 - f * 87,
      y = 2 + (variant % 5) + f * (30 + variant)
    for (let i = 20; i > 0; i--) {
      d.alpha((1 - i / 21) * fade * 0.72)
      d.dot(x + i, y - (i * (30 + variant)) / 87, i > 7 ? MINT : IVORY)
    }
    d.alpha(fade)
    gleam(d, x, y, 2)
    d.halo(x, y, 9, MINT)
  }
  d.end()
}
