import { bank, pitch, rate, instruments, envelope, type Instrument, type Sample } from './bank.ts'
import { score, beat, loop, voices, call, type Cue } from './score.ts'
import type { FX } from '../play/world.ts'
import type { Options } from '../settings.ts'
// The display may have advanced before Web Audio is unlocked. Start on
// the next eighth, preserving the fractional beat after a menu or pause.
export function align(cue: Cue, frame: number) {
  const elapsed = frame / 60,
    step = beat(cue)
  const tick = Math.ceil(elapsed / step - 1e-7)
  return { tick, delay: Math.max(0, tick * step - elapsed) }
}
type Bus = 'music' | 'effects' | 'ui'
export class Mixer {
  private ctx?: AudioContext
  private buses = {} as Record<Bus, GainNode>
  private wave = {} as Record<Instrument, AudioBuffer>
  private source!: Record<Instrument, Sample>
  private clock = 0
  private tick = 0
  private cue?: Cue
  private last = new Map<string, number>()
  private revision = -1
  private previous = { music: -1, effects: -1, ui: -1 }
  private stopped = false
  private frozen = false
  get position() {
    if (!this.cue || !this.ctx) return 0
    return (
      Math.max(0, this.tick - Math.ceil((this.clock - this.ctx.currentTime) / beat(this.cue))) %
      loop(this.cue)
    )
  }
  private song?: GainNode
  private trouble = false
  open() {
    if (this.trouble || this.stopped) return
    try {
      if (!this.ctx) {
        const ctx = (this.ctx = new AudioContext())
        this.source = bank()
        for (const n of instruments) {
          const sample = this.source[n],
            b = ctx.createBuffer(1, sample.data.length, rate)
          b.getChannelData(0).set(sample.data)
          this.wave[n] = b
        }
        const master = ctx.createGain()
        master.gain.value = 0.71
        master.connect(ctx.destination)
        const delay = ctx.createDelay(0.4),
          echo = ctx.createGain()
        delay.delayTime.value = 0.171
        echo.gain.value = 0.117
        delay.connect(echo).connect(master)
        for (const type of ['effects', 'music', 'ui'] as const) {
          const gain = (this.buses[type] = ctx.createGain())
          gain.gain.value = 0
          gain.connect(master)
          if (type !== 'ui') gain.connect(delay)
        }
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    } catch (e) {
      this.trouble = true
      console.warn('Audio disabled', e)
    }
  }
  pause() {
    this.stopped = true
    this.ctx?.suspend().catch(() => {})
  }
  resume() {
    this.stopped = false
    if (this.ctx) this.ctx.resume().catch(() => {})
  }
  update(opt: Options, cue: Cue, layer = 0, bars: number[] = [], revision = 0, frame?: number | null) {
    const ctx = this.ctx
    if (!ctx || this.trouble || this.stopped || ctx.state !== 'running') return
    const now = ctx.currentTime
    for (const b of ['effects', 'music', 'ui'] as const) {
      const v = opt[b] / 10
      if (this.previous[b] !== v) {
        this.buses[b].gain.setTargetAtTime(v, now, 0.015)
        this.previous[b] = v
      }
    }
    if (frame === null) {
      if (this.song && !this.frozen) {
        this.song.gain.cancelScheduledValues(now)
        this.song.gain.setTargetAtTime(0, now, 0.055)
      }
      this.frozen = true
      return
    }
    if (cue !== this.cue || revision !== this.revision || this.frozen) {
      this.frozen = false
      this.revision = revision
      const old = this.song
      if (old) {
        old.gain.cancelScheduledValues(now)
        old.gain.setTargetAtTime(0, now, 0.1)
        setTimeout(() => old.disconnect(), 850)
      }
      this.song = ctx.createGain()
      this.song.connect(this.buses.music)
      const start = align(cue, frame ?? 0)
      this.cue = cue
      this.tick = start.tick
      this.clock = now + 0.035 + start.delay
    }
    if (this.clock < now - 0.1) {
      if (frame !== undefined) {
        const start = align(cue, frame)
        this.tick = start.tick
        this.clock = now + 0.035 + start.delay
      } else this.clock = now + 0.01
    }
    while (this.clock <= now + 0.12) {
      if (opt.music)
        for (const n of score(cue, this.tick, layer, bars)) {
          this.play(n.instrument, n.key, n.length, n.volume, this.clock + n.delay, 'music', n.pan)
        }
      this.clock += beat(cue)
      this.tick++
    }
  }
  private play(n: Instrument, key: number, len: number, v: number, start: number, bus: Bus, pan = 0) {
    const c = this.ctx!,
      s = c.createBufferSource(),
      g = c.createGain(),
      a = this.source[n],
      env = envelope(n, len)
    const t = Math.max(c.currentTime, start),
      end = t + len + env.release
    s.buffer = this.wave[n]
    s.playbackRate.value = pitch(a, key)
    if (a.end) {
      s.loop = true
      s.loopStart = a.start / rate
      s.loopEnd = a.end / rate
      for (let i = 0.12; i < len; i += 0.05) s.detune.setValueAtTime(Math.sin(i * 31) * 6, t + i)
    }
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v, t + env.attack)
    g.gain.setValueAtTime(v, t + len)
    g.gain.linearRampToValueAtTime(0, end)
    s.connect(g)
    const dest = bus === 'music' ? this.song! : this.buses[bus]
    if ((pan || bus === 'music') && c.createStereoPanner) {
      const stereo = c.createStereoPanner()
      stereo.pan.value = pan
      g.connect(stereo).connect(dest)
    } else g.connect(dest)
    s.start(t)
    s.stop(end + 0.005)
  }
  fx(f: FX) {
    const ctx = this.ctx
    if (!ctx || this.stopped || this.trouble || ctx.state !== 'running') return
    const t = ctx.currentTime,
      n = f.note % 5,
      s = f.sound
    const key = s === 'call' ? s + n : s
    if (t - (this.last.get(key) ?? -1) < (s === 'roll' ? 0.28 : s === 'land' ? 0.088 : 0.045)) return
    this.last.set(key, t)
    const bus: Bus = ['select', 'move', 'back'].includes(s) ? 'ui' : 'effects'
    const tap = (voice: Instrument, k: number, len = 0.2, v = 0.29, delay = 0) =>
      this.play(voice, k, len, v, t + delay, bus, f.rock >= 0 ? (f.rock - 1.5) * 0.13 : 0)
    if ((s === 'call' || s === 'answer') && this.song && this.previous.effects > 0) {
      const v = this.song.gain
      v.cancelScheduledValues(t)
      v.setTargetAtTime(0.54, t, 0.027)
      v.setTargetAtTime(1, t + 0.37, 0.18)
    }
    switch (s) {
      case 'answer':
        tap('wood', 74, 0.06, 0.13)
        tap('glass', 74, 0.3, 0.44)
        tap('glass', 74, 0.23, 0.17, 0.136)
        tap('bell', 74, 0.7, 0.125, 0.221)
        break
      case 'call':
        tap(voices[n], call[n], 1, 0.47)
        break
      case 'land':
        tap(voices[n], call[n] - 12, 0.12, 0.23)
        tap('thud', 74, 0.12, 0.14)
        break
      case 'jump':
        tap('wood', call[n] + 7, 0.13, 0.19)
        tap('pluck', call[n] + 12, 0.16, 0.14, 0.049)
        break
      case 'thump':
        tap('thud', 57)
        tap('stone', 50)
        break
      case 'hit':
        tap('air', 69, 0.22, 0.39)
        tap('snare', 55, 0.12, 0.18)
        break
      case 'roll':
        tap('air', 51, 0.33, 0.21)
        break
      case 'splash':
        tap('air', 59, 0.39, 0.32)
        ;[0, 7, 12].forEach((k, i) => tap('glass', 69 + k, 0.27, 0.13, i * 0.074))
        break
      case 'job':
        tap('thud', 69)
        tap('wood', 55, 0.12, 0.25, 0.043)
        tap('glass', 74, 0.4, 0.25, 0.088)
        break
      case 'no':
      case 'hurt':
      case 'release':
        tap('wood', 58)
        tap('stone', s === 'release' ? 62 : 51, 0.29, 0.3, 0.114)
        break
      case 'clear':
      case 'rescue':
      case 'yes':
        ;(s === 'clear' ? [62, 65, 69, 77] : [69, 74]).forEach((k, i) =>
          tap('glass', k, 0.58, 0.25, i * 0.084),
        )
        break
      case 'back':
        tap('wood', 56, 0.11, 0.21)
        break
      case 'move':
        tap('wood', 74, 0.08, 0.18)
        break
      case 'select':
        tap('pluck', 69, 0.12, 0.22)
        tap('glass', 81, 0.3, 0.22, 0.08)
        break
      case 'whistle':
        tap('flute', 79, 0.41, 0.2)
        tap('flute', 72, 0.43, 0.17)
        tap('air', 78, 0.32, 0.23)
        break
      case 'bell':
      case 'chime':
        tap('bell', call[n], 0.9, 0.33)
        break
      case 'ping':
        tap('glass', call[n] + 12, 0.3, 0.3)
        tap('glass', call[n] + 12, 0.24, 0.16, 0.15)
        break
      default:
        tap(voices[n], call[n] + 12, 0.32, 0.29)
    }
  }
}
