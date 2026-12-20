import { clamp, toward } from '../util.ts'
import { K, type Input } from '../input.ts'
import type { Options } from '../settings.ts'
import { top, type Body, type Platform } from './world.ts'
export type Contact = {
  landed: boolean
  slam: boolean
  speed: number
  jumped: boolean
  wall: boolean
  hit: boolean
  roll: boolean
  fall: boolean
}
export function physics(
  r: Body,
  f: Input,
  ground: Platform[],
  right: number,
  options: Options,
  perks: string[],
  light = false,
): Contact {
  const out: Contact = {
    landed: false,
    slam: false,
    speed: 0,
    jumped: false,
    wall: false,
    hit: false,
    roll: false,
    fall: false,
  }
  for (const k of ['inv', 'hit', 'blink', 'land', 'launch'] as const) if (r[k] > 0) r[k]--
  if (r.job || r.hurt) return out
  const help = options.assist,
    was = r.ground
  if (f.press & K.a) r.buffer = 8 + help * 3
  if (r.ground) r.coyote = 6 + help * 2
  if (f.press & K.hit && !r.hit) {
    if (r.ground) {
      r.hit = 16
      out.hit = true
    } else {
      r.pound = true
      r.vy = Math.max(5, r.vy)
      r.vx *= 0.5
    }
  }
  if (f.x) r.face = Math.sign(f.x)
  if (r.buffer && r.coyote) {
    r.vy = -(light ? 5.14 : 5.68) - help * 0.27
    r.buffer = r.coyote = 0
    r.ground = false
    r.land = 0
    r.pound = false
    out.jumped = true
  }
  if (r.coyote > 0) r.coyote--
  if (r.buffer > 0) r.buffer--
  if (r.vy < 0 && !(f.held & K.a) && !r.launch) r.vy = Math.max(-2.4, r.vy)
  let tuck = !!(f.held & K.roll)
  if (options.toggle) tuck = !!(r.brace || r.roll) !== !!(f.press & K.roll)
  r.brace = tuck && !f.x && Math.abs(r.vx) < 0.32 && r.ground
  const rolling = tuck && !r.brace
  if (rolling && !r.roll) out.roll = true
  r.roll = rolling
  const slow = r.brace || r.pound
  const max = slow ? 0 : rolling ? 3.72 : 2.32
  const wanted = max * f.x
  const resistance = slow
    ? 0.61
    : !was
      ? 0.115
      : rolling
        ? perks.includes('Quick feet')
          ? 0.175
          : 0.083
        : f.x
          ? 0.33
          : 0.41
  let slope = 0
  if (r.ground)
    for (const p of ground)
      if (r.x >= p.x && r.x < p.end && Math.abs(top(p, r.x) - r.y) < 1) slope = p.rise / (p.end - p.x)
  if (rolling && slope && Math.sign(slope) === Math.sign(r.vx)) {
    r.vx = clamp(r.vx + slope * 0.48, -5.3, 5.3)
  } else r.vx = toward(r.vx, wanted, resistance)
  if (r.hit === 15) r.vx += r.face * 1.1
  r.stride = Math.abs(r.vx) > 0.34 ? r.stride + Math.abs(r.vx) : 0
  let x = clamp(r.x + r.vx, 15, Math.max(15, right - 15))
  // Short lips are walkable. Higher ledges also stop a running rock from
  // crossing the side of a bridge while its partner is still at the switch.
  for (const p of ground) {
    if (p.kind === 'ledge' || p.kind === 'bar') continue
    if (x + 6 >= p.x && r.x + 6 <= p.x && r.y > p.y + 6 && r.y < p.y + 88) {
      x = p.x - 6
      r.vx = 0
      out.wall = true
    }
    if (x - 6 <= p.end && r.x - 6 >= p.end && r.y > top(p, p.end) + 6 && r.y < top(p, p.end) + 88) {
      x = p.end + 6
      r.vx = 0
      out.wall = true
    }
  }
  r.x = x
  r.vy = Math.min(r.vy + (r.pound ? 0.93 : light ? 0.171 : 0.245), r.pound ? 10 : 7.8)
  const prev = r.y,
    ny = r.y + r.vy
  let floor = Infinity,
    base: Platform | undefined
  if (r.vy >= 0) {
    for (const p of ground) {
      const y = top(p, x),
        moving = p.kind === 'lift' || p.kind === 'bridge'
      if (x < p.x - 5 || x > p.end + 5 || ny < y - (was ? 4 : 0) || prev > y + (was || moving ? 6 : 1))
        continue
      if (y < floor) {
        floor = y
        base = p
      }
    }
  }
  r.ground = !!base
  if (base) {
    out.slam = r.pound
    out.speed = r.vy
    out.landed = !was || out.jumped
    if (out.landed) r.land = out.slam ? 9 : 5
    r.pound = false
    r.y = floor
    r.vy = 0
    r.air = 0
    if (base.safe && x > base.x + 9 && x < base.end - 9 && x > 16) {
      r.lastX = x
      r.lastY = floor
    }
  } else {
    r.y = ny
    r.air++
    if (r.y > 202) out.fall = true
  }
  return out
}
export function recover(r: Body) {
  r.x = r.lastX
  r.y = r.lastY
  r.vx = r.vy = 0
  r.inv = 68
  r.hurt = 0
  r.air = 0
  r.buffer = 0
  r.launch = 0
  r.hp = Math.max(1, r.hp)
  r.pound = r.roll = r.brace = false
  r.ground = true
}
