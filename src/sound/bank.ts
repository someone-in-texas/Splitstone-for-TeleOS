import { seeded, clamp } from '../util.ts'
// Original 24 kHz instrument bank. Tune the pitched voices to D4 (or D2 for bass).
// The sustaining instruments repeat at an exact integer period.
export const rate = 24000
export const instruments = [
  'stone',
  'wood',
  'glass',
  'pluck',
  'bass',
  'flute',
  'strings',
  'kick',
  'snare',
  'hat',
  'thud',
  'air',
  'bell',
  'reed',
  'felt',
  'marimba',
  'tines',
] as const
export type Instrument = (typeof instruments)[number]
export type Sample = { data: Float32Array; root: number; start: number; end: number }
const twopi = Math.PI * 2
export function synth(name: Instrument): Sample {
  const sustain = name === 'flute' || name === 'strings' || name === 'reed',
    bass = name === 'bass',
    root = bass ? 38 : 62
  const partial = 0.5 ** ((69 - root) / 12) * 440,
    period = Math.round(rate / partial)
  const f = sustain ? rate / period : partial
  const length = sustain
    ? period * 122
    : name === 'bell' || name === 'tines'
      ? rate * 3
      : name === 'glass' || name === 'felt'
        ? rate * 2
        : rate
  const data = new Float32Array(length)
  const r = seeded(instruments.indexOf(name) + 10)
  let smooth = 0,
    low = 0,
    peak = 0.001
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      p = twopi * f * t,
      white = r(2) - 1
    smooth = smooth * 0.66 + white * 0.34
    low = low * 0.86 + smooth * 0.14
    const snap = white - smooth
    const env = (s: number) => Math.exp(-s * t)
    const sine = (n: number) => Math.sin(p * n)
    let z = 0
    switch (name) {
      case 'stone':
        z =
          (sine(1) + 0.45 * sine(1.43) * env(12) + 0.28 * sine(2.8) * env(28) + 0.13 * sine(4.47)) * env(8) +
          smooth * 0.7 * env(100)
        break
      case 'wood':
        z = (sine(1) + 0.7 * sine(1.95) * env(23) + 0.24 * sine(3.86)) * env(15) + low * 3.2 * env(90)
        break
      case 'glass':
        z =
          (sine(1) + 0.43 * sine(3.07) * env(4) + 0.17 * sine(4.9) * env(7) + 0.08 * sine(7.21) * env(17)) *
          env(3.2)
        break
      case 'pluck':
        z =
          (sine(1) +
            0.45 * sine(2) * env(7) +
            0.25 * sine(3) * env(12) +
            0.15 * sine(5.01) * env(21) +
            snap * 0.22 * env(120)) *
          env(6)
        break
      // Two slightly detuned strings plus a short, damped hammer.
      case 'felt':
        z =
          (sine(1) +
            0.5 * sine(1.002) +
            0.38 * sine(2.001) * env(1) +
            0.13 * sine(3.01) * env(3) +
            0.11 * sine(4.02) * env(8)) *
            env(2.82) +
          0.65 * low * env(76)
        break
      case 'tines': {
        // Soft electric piano. The bright strike dies away much faster
        // than the gently beating pair of tines left under the melody.
        const strike = 0.52 * sine(2.003) * env(6.8)
        const wobble = 0.09 * Math.sin(twopi * 1.3 * t)
        const tone = Math.sin(p + strike + wobble) + 0.27 * sine(1.002) + 0.16 * sine(2) * env(2)
        z = tone * env(1.12) * Math.min(1, (length - i - 1) / (rate * 0.24))
        break
      }
      case 'reed':
        z =
          0.76 * sine(1) +
          0.31 * sine(3) +
          0.14 * sine(5) +
          0.083 * sine(7) +
          0.09 * sine(2) +
          0.043 * smooth +
          0.038 * sine(1.01)
        break
      case 'marimba':
        z = sine(1) * env(6) + 0.74 * sine(4) * env(23) + 0.26 * sine(9.9) * env(41) + 0.82 * low * env(65)
        break
      case 'bass':
        z =
          Math.tanh(
            1.15 * sine(1) + 0.32 * sine(2) * env(3) + 0.19 * sine(3) * env(5) + 0.13 * sine(5) * env(19),
          ) * env(3.8)
        break
      case 'flute':
        z =
          0.87 * sine(1) +
          0.13 * sine(2) +
          0.085 * sine(3) +
          0.045 * sine(4) +
          0.15 * smooth +
          0.18 * low * env(23)
        break
      case 'strings': {
        for (let j = 1; j <= 8; j++)
          z +=
            (Math.sin(p * j) +
              0.58 * Math.sin(p * j * 1.01 + 0.3 * j) +
              0.58 * Math.sin(p * j * 0.99 - 0.2 * j)) /
            j ** 1.45
        z *= 0.74
        break
      }
      case 'kick':
        z = Math.sin(2 * Math.PI * (49 * t + 4 * (1 - env(38)))) * env(11) + snap * env(280)
        break
      case 'snare':
        z = (0.48 * snap + 1.2 * smooth + 0.32 * sine(0.64) * env(19)) * env(18)
        break
      case 'hat':
        z = (snap * 0.88 + 0.26 * Math.sign(sine(6.8)) + 0.1 * Math.sign(sine(12.27))) * env(59)
        break
      case 'thud':
        z = (Math.sin(twopi * (65 * t + 1.7 * (1 - env(21)))) + 1.7 * low + 0.33 * smooth) * env(18)
        break
      case 'air':
        z = (low * 2 + 0.18 * smooth) * Math.sin(Math.min(1, t * 1.8) * Math.PI) * env(3)
        break
      case 'bell':
        z =
          (sine(1) + 0.42 * sine(2.005) + 0.26 * sine(2.98) * env(3) + 0.1 * sine(6.21) * env(5)) * env(2.36)
    }
    z *= Math.min(1, i / (sustain ? 13 : 5))
    data[i] = z
    peak = Math.max(peak, Math.abs(z))
  }
  for (let i = 0; i < data.length; i++)
    data[i] = Math.round(clamp((data[i] * 0.92) / peak, -1, 1) * 16384) / 16384
  // The reed's odd harmonics all rise steeply at zero. Place its
  // splice a quarter period later, on the gentler crest.
  const offset = name === 'reed' ? Math.round(period / 4) : 0
  const start = sustain ? period * 20 + offset : 0,
    end = sustain ? start + period * 100 : 0
  if (sustain) {
    // The period was rounded to a frame. Compensate at playback, then crossfade
    // the breath noise into the exact cycle that leads up to the loop start.
    const fade = period * 3
    for (let j = 1; j <= fade; j++) {
      const a = j / fade
      data[end - j] = data[end - j] * a + data[start - j] * (1 - a)
    }
  }
  return { data, root: sustain ? 69 + 12 * Math.log2(f / 440) : root, start, end }
}
export const bank = () =>
  Object.fromEntries(instruments.map((n) => [n, synth(n)])) as Record<Instrument, Sample>
export const pitch = (sample: Sample, key: number) => 2 ** ((key - sample.root) / 12)
export function envelope(name: Instrument, len: number) {
  if (name === 'tines') return { attack: Math.min(0.026, len * 0.48), release: 0.23 }
  const attack =
    name === 'strings'
      ? 0.13
      : name === 'flute'
        ? 0.04
        : name === 'reed'
          ? 0.024
          : name === 'felt'
            ? 0.008
            : 0.003
  const release =
    name === 'strings' ? 0.23 : name === 'flute' || name === 'felt' ? 0.14 : name === 'reed' ? 0.1 : 0.054
  return { attack: Math.min(attack, len * 0.48), release }
}
