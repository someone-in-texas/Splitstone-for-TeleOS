import { clamp, four } from './util.ts'
export const K = {
  left: 1,
  right: 2,
  up: 4,
  down: 8,
  a: 16,
  b: 32,
  hit: 64,
  roll: 128,
  prev: 256,
  next: 512,
  ping: 1024,
  view: 2048,
  menu: 4096,
} as const
export type Action = keyof typeof K
export const actions = Object.keys(K) as Action[]
export const directions = 15
export const buttons = 8191
export const padActions = ['a', 'b', 'hit', 'roll', 'prev', 'next', 'ping'] as const
export const commandNames = [
  'Jump / confirm',
  'Use / back',
  'Strike / pound',
  'Roll / brace',
  'Previous rock',
  'Next rock',
  'Pin a clue',
]
export type PadMapping = number[]
export const defaultMap = padActions.map((_, i) => i)
const binding: Record<string, number> = {
  ArrowLeft: 1,
  KeyA: 1,
  ArrowRight: 2,
  KeyD: 2,
  ArrowUp: 4,
  KeyW: 4,
  ArrowDown: 8,
  KeyS: 8,
  Space: 16,
  Enter: 16,
  KeyE: 32,
  Backspace: 32,
  KeyF: 64,
  ShiftLeft: 128,
  ShiftRight: 128,
  KeyQ: 256,
  KeyR: 512,
  KeyG: 1024,
  Tab: 2048,
  Escape: 4096,
}
const second: Record<string, number> = {
  KeyJ: 1,
  KeyL: 2,
  KeyI: 4,
  KeyK: 8,
  KeyH: 16,
  KeyY: 32,
  KeyU: 64,
  KeyO: 128,
  KeyN: 256,
  KeyM: 512,
  KeyP: 1024,
  BracketLeft: 2048,
  BracketRight: 4096,
}
export interface Input {
  keyboardConfirm?: boolean
  held: number
  press: number
  lift: number
  x: number
  y: number
}
// A menu gesture has one destination. Ignore opposing keys and the smaller
// axis of a diagonal, even when it crosses the stick threshold a tick later.
// Ties favor moving between rows over editing the value in a row.
export function menuDirection(f: Input) {
  const keys = f.held & directions
  if (!(f.press & directions)) return 0
  const x = keys & (K.left | K.right),
    y = keys & (K.up | K.down)
  if (x === (K.left | K.right) || y === (K.up | K.down)) return 0
  const axis = x && y ? (Math.abs(f.x) > Math.abs(f.y) ? x : y) : x || y
  return axis & f.press
}

// One timer per menu cursor. Start on a fresh, single direction so holding
// a button or entering a new screen can never start scrolling by itself.
export class MenuRepeat {
  private key = 0
  private wait = 0
  read(f: Input, mask = directions): Input {
    const key = f.held & mask & directions
    if (!key || key !== f.held || key & (key - 1) || f.press & ~key) this.key = 0
    else if (f.press & key) {
      this.key = key
      this.wait = 22
    } else if (this.key === key && --this.wait === 0) {
      this.wait = 7
      return { ...f, press: key }
    }
    return f
  }
}
export function frame(held = 0, before = 0): Input {
  return {
    held,
    press: held & ~before,
    lift: before & ~held,
    x: Number(!!(held & 2)) - Number(!!(held & 1)),
    y: Number(!!(held & 8)) - Number(!!(held & 4)),
  }
}
export const blank = frame()
export const streams = (held: number[], before: number[] = []) =>
  four((i) => frame(held[i] || 0, before[i] || 0))
export type Layout = 'keys' | 'second' | 'switch' | 'standard' | 'ps'
const glyphs: Record<Layout, string[]> = {
  keys: ['Space', 'E', 'F', 'Shift', 'Q', 'R', 'G', 'Tab', 'Esc'],
  second: ['H', 'Y', 'U', 'O', 'N', 'M', 'P', '[', ']'],
  switch: ['A', 'B', 'Y', 'X', 'L', 'R', 'ZL', '-', '+'],
  standard: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'View', 'Menu'],
  ps: ['×', 'O', '[]', '^', 'L1', 'R1', 'L2', 'Share', 'Options'],
}
export function keyName(action: Action, layout: Layout = 'keys', map: PadMapping = defaultMap) {
  const i = actions.indexOf(action) - 4
  if (i < 0) return ['←', '→', '↑', '↓'][i + 4]
  return glyphs[layout][i < padActions.length && layout !== 'keys' && layout !== 'second' ? (map[i] ?? i) : i]
}
export function replaceKeys(s: string, layout: Layout, map: PadMapping = defaultMap) {
  return s.replace(/\{([a-z]+)\}/g, (_, key: Action) => keyName(key, layout, map))
}
type Pad = Gamepad & { switchLayout?: boolean }
declare global {
  interface Window {
    TeleOS?: {
      fullscreen?: boolean
      suspended?: boolean
      showControllers?: () => void
      pollGamepads?: () => (Gamepad | null)[]
      getRumbleCapabilities?: (i: number) => { magnitudeLevels?: number[] | null } | null
    }
  }
}
export function sample(pad: Pad, map: PadMapping, previous = 0) {
  const idx = pad.switchLayout ? [1, 0, 2, 3, 4, 5, 6] : defaultMap
  const hit = (i: number) => !!pad.buttons[i]?.pressed || (pad.buttons[i]?.value || 0) > 0.57
  const axis = (n: number) =>
    Math.abs(n) < 0.29 ? 0 : clamp((Math.abs(n) - 0.26) / 0.62, 0, 1) * Math.sign(n)
  let x = axis(pad.axes[0] || 0),
    y = axis(pad.axes[1] || 0),
    held = 0
  if (hit(14) || hit(15)) x = Number(hit(15)) - Number(hit(14))
  if (hit(12) || hit(13)) y = Number(hit(13)) - Number(hit(12))
  // Let a stick settle closer to centre before rearming a menu or lever.
  // Its analog speed remains continuous while the direction is active.
  if (x < -(previous & K.left ? 0.14 : 0.28)) held |= K.left
  if (x > (previous & K.right ? 0.14 : 0.28)) held |= K.right
  if (y < -(previous & K.up ? 0.14 : 0.28)) held |= K.up
  if (y > (previous & K.down ? 0.14 : 0.28)) held |= K.down
  for (let i = 0; i < padActions.length; i++) if (hit(idx[map[i] ?? i])) held |= K[padActions[i]]
  for (const [i, k] of [
    [8, K.view],
    [9, K.menu],
  ])
    if (hit(i)) held |= k
  if (hit(8) && hit(9)) held &= ~(K.view | K.menu)
  return { x, y, held }
}
export class Devices {
  keys = new Set<string>()
  layouts: Layout[] = ['keys', 'second', 'standard', 'standard']
  connected = four(() => false)
  private motors: (Gamepad['vibrationActuator'] | undefined)[] = []
  private mapKey = ''
  private cooldown = four(() => 0)
  private last = four(() => 0)
  private ignore = four(() => buttons)
  private pending = four(() => 0)
  private keyboardConfirm = four(() => false)
  private released = four(() => 0)
  private keyTap = [0, 0]
  private padDirection = four(() => 0)
  private axes = four(() => [0, 0])
  lost: number[] = []
  onText: ((v: string) => boolean) | undefined
  onInput = () => {}
  constructor() {
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      this.onInput()
      if (this.onText?.(e.key)) {
        e.preventDefault()
        return
      }
      if (!binding[e.code] && !second[e.code]) return
      e.preventDefault()
      if (!e.repeat) {
        this.keys.add(e.code)
        this.keyTap[second[e.code] ? 1 : 0] |= binding[e.code] || second[e.code]
      }
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
  }
  gate(clear = false) {
    this.pending.fill(0)
    this.keyboardConfirm.fill(false)
    this.released.fill(0)
    this.keyTap.fill(0)
    this.ignore = this.last.map((v, i) => (clear ? buttons : v | this.ignore[i]))
    this.last.fill(0)
    if (clear) this.keys.clear()
  }
  poll(map: PadMapping) {
    // Browsers may expose the method but deny its use. A failed poll has
    // the same effect as unplugging the pads. Keyboard input stays live.
    let raw: (Gamepad | null)[] = []
    try {
      raw = globalThis.window?.TeleOS?.pollGamepads?.() ?? navigator.getGamepads?.() ?? []
    } catch {
      // Retry next frame so the usual release gate covers a restored pad.
    }
    const mapping = map.join(',')
    if (this.mapKey && this.mapKey !== mapping) this.gate(true)
    this.mapKey = mapping
    const keys = [...this.keyTap]
    this.keyTap.fill(0)
    for (const k of this.keys) {
      if (binding[k]) keys[0] |= binding[k]
      if (second[k]) keys[1] |= second[k]
    }
    this.lost = []
    for (let i = 0; i < 4; i++) {
      const pad = raw[i] as Pad | null
      const live = !!pad && pad.connected !== false
      if (!live && this.connected[i] && !['keys', 'second'].includes(this.layouts[i])) this.lost.push(i)
      if (live !== this.connected[i]) {
        this.last[i] = this.pending[i] = this.released[i] = 0
        this.ignore[i] = buttons
        this.cooldown[i] = 0
        if (!live) this.layouts[i] = i === 0 ? 'keys' : i === 1 ? 'second' : 'standard'
      }
      const p = live ? sample(pad, map, this.padDirection[i]) : { held: 0, x: 0, y: 0 }
      this.padDirection[i] = p.held & directions
      if (live && (p.held || !this.connected[i]))
        this.layouts[i] = pad.switchLayout
          ? 'switch'
          : /DualShock|PlayStation|DualSense|054c/i.test(pad.id)
            ? 'ps'
            : 'standard'
      this.connected[i] = live
      this.motors[i] = live ? pad.vibrationActuator : undefined
      const k = frame(keys[i] || 0)
      if (k.held) this.layouts[i] = i ? 'second' : 'keys'
      let held = k.held | p.held
      this.ignore[i] &= held
      held &= ~this.ignore[i]
      if (held & ~this.last[i] & K.a) this.keyboardConfirm[i] = !!(k.held & K.a) && !(p.held & K.a)
      this.pending[i] |= held & ~this.last[i]
      this.released[i] |= this.last[i] & ~held
      this.last[i] = held
      if (held & 3) this.axes[i][0] = k.x || p.x
      if (held & 12) this.axes[i][1] = k.y || p.y
    }
  }
  take(): Input[] {
    return four((i) => {
      // More than one device poll can fit between 60 Hz game ticks. If a
      // whole tap passed, give it one update of movement (including the
      // last analog speed) and deliver the release on the next update.
      const tap = this.pending[i] & ~this.last[i]
      const held = this.last[i] | tap
      const f = {
        held,
        press: this.pending[i],
        lift: this.released[i] & ~tap,
        x: held & 3 ? this.axes[i][0] : 0,
        y: held & 12 ? this.axes[i][1] : 0,
      }
      if (f.press & K.a) Object.assign(f, { keyboardConfirm: this.keyboardConfirm[i] })
      this.keyboardConfirm[i] = false
      this.pending[i] = 0
      this.released[i] = tap
      return f
    })
  }
  // Always optional. Use a short, low motor step or stay silent on coarse hardware.
  pulse(i: number, strength: number) {
    const motor = this.motors[i]
    const now = performance.now()
    if (!motor?.playEffect || !strength || now < this.cooldown[i]) return
    try {
      const caps = window.TeleOS?.getRumbleCapabilities?.(i)
      if (caps === null) return
      const steps = caps?.magnitudeLevels
      const small = (s: number) => (steps?.length ? Math.max(0, ...steps.filter((v) => v <= s)) : s)
      const weak = small(Math.min(0.16, 0.105 * strength)),
        strong = small(Math.min(0.08, 0.05 * strength))
      if (!weak && !strong) return
      this.cooldown[i] = now + 340
      motor
        .playEffect('dual-rumble', {
          duration: strength > 1 ? 48 : 32,
          weakMagnitude: weak,
          strongMagnitude: strong,
        })
        .catch(() => {})
    } catch {}
  }
}
