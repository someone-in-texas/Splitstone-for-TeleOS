import { score, beat, loop } from '../src/sound/score.ts'
import { pitch, rate, envelope } from '../src/sound/bank.ts'
// Print one steady-state loop using the same instruments and timing as Web Audio.
// Tails from the last measure and the stereo send wrap into the first measure.
export function renderLoop(cue, bank, layer = 1, bars = [1, 2, 3, 4, 5, 6]) {
  const n = loop(cue),
    frames = Math.round(n * beat(cue) * rate)
  const raw = new Float32Array(frames * 2)
  for (let step = 0; step < n; step++) {
    for (const event of score(cue, step, layer, bars)) {
      const { instrument, key, length, volume, delay, pan } = event
      const sample = bank[instrument],
        base = pitch(sample, key)
      const { attack, release } = envelope(instrument, length)
      const start = Math.round(rate * (step * beat(cue) + delay))
      const span = Math.round((length + release) * rate)
      // StereoPanner uses equal power for a mono source.
      const left = Math.cos((Math.PI * (1 + pan)) / 4),
        right = Math.sin((Math.PI * (1 + pan)) / 4)
      let x = 0,
        delta = base,
        vibrato = 0.12
      for (let j = 0; j < span; j++) {
        const t = j / rate
        if (sample.end) {
          if (x >= sample.end) x -= sample.end - sample.start
          if (t >= vibrato && t < length) {
            delta = base * 2 ** ((Math.sin(vibrato * 31) * 6) / 1200)
            vibrato += 0.05
          }
        }
        const k = Math.floor(x)
        if (k + 1 >= sample.data.length) break
        const value = sample.data[k] + (sample.data[k + 1] - sample.data[k]) * (x - k)
        const level = volume * Math.min(1, t / attack, (length + release - t) / release)
        const index = ((start + j) % frames) * 2
        raw[index] += value * level * left
        raw[index + 1] += value * level * right
        x += delta
      }
    }
  }
  const audio = new Float32Array(frames * 2)
  const delay = Math.round(0.171 * rate) * 2
  let peak = 0,
    square = 0,
    dc = 0
  for (let i = 0; i < audio.length; i++) {
    const v = (raw[i] + 0.117 * raw[(i - delay + raw.length) % raw.length]) * 0.71
    peak = Math.max(peak, Math.abs(v))
    square += v * v
    dc += v
    audio[i] = v
  }
  const seam = Math.max(Math.abs(audio[0] - audio.at(-2)), Math.abs(audio[1] - audio.at(-1)))
  const rms = Math.sqrt(square / audio.length)
  return { audio, peak, rms, dc: dc / audio.length, seam, seconds: frames / rate }
}
