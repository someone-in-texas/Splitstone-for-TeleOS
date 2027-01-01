import type { Instrument } from './bank.ts'
import type { Note } from './score.ts'

// Title-only arrangements. The album and the Camp Concert keep the original
// recording order. Each voicing starts with the bass, then the right hand.
const chords = {
  Dm9: [38, 53, 57, 60, 64],
  Bbmaj9: [34, 53, 57, 60, 62],
  F6: [41, 53, 57, 60, 62],
  Fmaj7: [33, 53, 57, 60, 64],
  C6: [36, 52, 55, 57, 62],
  Gm7: [31, 50, 53, 58, 62],
  Am7: [33, 52, 55, 60, 64],
  A7: [33, 49, 55, 57, 64],
}
type Bar = [keyof typeof chords, string]

// Window Seat. The title call sits an octave lower on felt piano, just
// behind the brushed backbeat. Leave a whole measure for the bell to ring.
const windowSeat: Bar[] = [
  ['Dm9', 'a-e-c-b-'],
  ['Bbmaj9', 'h---..gf'],
  ['Fmaj7', 'e---c-..'],
  ['C6', '.b-d--..'],
  ['Dm9', 'a--.ce-g'],
  ['Bbmaj9', 'f--e.c-.'],
  ['Gm7', 'd-f-.d-c'],
  ['Am7', 'b---....'],
  ['F6', '..ce.g-h'],
  ['C6', 'i--.g-d-'],
  ['Bbmaj9', 'f-e-.c-a'],
  ['Fmaj7', 'c---..ge'],
  ['Gm7', '.d-f.h-f'],
  ['Dm9', 'e--.c-b-'],
  ['Bbmaj9', 'a-.c..df'],
  ['A7', 'e---....'],
  ['Gm7', 'd---.f-h'],
  ['C6', 'g-d-b--.'],
  ['F6', '..c-e-g-'],
  ['Bbmaj9', 'h-------'],
  ['Gm7', 'f--.d-f-'],
  ['Dm9', 'e-c-.a-c'],
  ['Am7', 'b-.d..eg'],
  ['A7', 'b--.....'],
  ['Dm9', 'a-e-.c-b'],
  ['Bbmaj9', 'h---.gf-'],
  ['Fmaj7', 'e-.g.c-.'],
  ['C6', 'b--.d-e-'],
  ['Gm7', 'f-d-a-c-'],
  ['Bbmaj9', '.a-c..fe'],
  ['Am7', 'c--.b-..'],
  ['Dm9', 'a---....'],
]

// Paper Lanterns. A rocking six-eight duet. The flute follows the
// marimba upriver, then they trade places for the last eight bars.
const paperLanterns: Bar[] = [
  ['Dm9', 'a-e-c-'],
  ['Am7', 'b--.h-'],
  ['Bbmaj9', 'f-.e-c'],
  ['F6', 'a--...'],
  ['Gm7', '.d-f-h'],
  ['Dm9', 'e-c-b-'],
  ['C6', 'g--.db'],
  ['Am7', 'e----.'],
  ['Bbmaj9', 'h--.fe'],
  ['Fmaj7', 'c-e-g-'],
  ['Gm7', 'f-d-.a'],
  ['C6', 'b--...'],
  ['F6', 'c.e-h-'],
  ['Bbmaj9', 'f-.c-a'],
  ['Gm7', 'd-.fed'],
  ['A7', 'b---..'],
  ['Dm9', 'e--.gh'],
  ['C6', 'i--g-d'],
  ['Bbmaj9', 'f-h-f-'],
  ['Fmaj7', 'e----.'],
  ['Gm7', 'd--.fa'],
  ['Bbmaj9', 'c--.df'],
  ['Am7', 'e-.c-b'],
  ['A7', 'b--...'],
  ['Dm9', 'a-e-c-'],
  ['Am7', 'b---.e'],
  ['Bbmaj9', 'h--.gf'],
  ['C6', 'g-.d-b'],
  ['F6', 'c-e-.h'],
  ['Gm7', 'f--d-.'],
  ['Am7', 'e-c-b-'],
  ['Dm9', 'a----.'],
]
export const mixes = {
  windowSeat: { bpm: 74, steps: 8, bars: windowSeat, trim: 1.27 },
  paperLanterns: { bpm: 66, steps: 6, bars: paperLanterns, trim: 1.17 },
}
export type Mix = keyof typeof mixes
export const isMix = (s: string): s is Mix => Object.hasOwn(mixes, s)

const scale = [62, 64, 65, 67, 69, 70, 72, 74, 76]
export function lofiNotes(mix: Mix, tick: number): Note[] {
  const { bars, steps, bpm, trim } = mixes[mix]
  const step = 30 / bpm,
    i = tick % steps,
    b = Math.floor(tick / steps) % bars.length,
    [chord, tune] = bars[b],
    [root, ...keys] = chords[chord]
  const train = mix === 'windowSeat',
    bridge = b >= 16 && b < 24,
    reprise = b >= 24,
    last = b === bars.length - 1
  const notes: Note[] = []
  // A little pitch drift shared by the pitched parts, like a soft tape
  // wobble. It starts over at the splice and never moves the beat clock.
  const drift = 0.036 * Math.sin(((b + i / steps) * Math.PI * 7) / 4)
  const lag = train && i % 2 ? 0.062 : 0
  const play = (instrument: Instrument, key: number, length: number, volume: number, pan = 0, delay = 0) => {
    notes.push({ instrument, key, length: length * step, volume: volume * trim, delay: lag + delay, pan })
  }
  const melody = scale[tune.charCodeAt(i) - 97]
  if (melody) {
    let len = 1
    while (tune[i + len] === '-') len++
    const flute = bridge || (reprise ? b % 8 < 4 : b % 8 >= 4)
    if (train) play(bridge ? 'glass' : 'felt', melody + drift, len * 0.93, bridge ? 0.22 : 0.32, -0.13, 0.027)
    else
      play(
        flute ? 'flute' : 'marimba',
        melody + drift,
        len * 0.87,
        flute ? 0.146 : 0.39,
        flute ? 0.18 : -0.16,
        0.015,
      )
    if (reprise && len > 1 && i === 0) play('glass', melody + 12, 1.7, 0.057, 0.36, 0.086)
  }
  if (!i) {
    play('bass', root, train ? 3.3 : 2.5, 0.266)
    if (train) {
      keys.forEach((key, k) =>
        play('tines', key + drift, last ? 7.7 : 5.8, 0.097 - k * 0.008, k * 0.18 - 0.27, 0.016 * k),
      )
    } else {
      play('strings', keys[0] + drift, 5.4, 0.078, -0.29)
      play('strings', keys[2] + drift, 5.2, 0.064, 0.28, 0.044)
    }
  }
  if (last) return notes
  if (train) {
    if (i === (b % 3 === 1 ? 5 : 4)) play('bass', root + (b % 2 ? 7 : 12), 1.85, 0.148, 0, 0.017)
    if (i === 5 && b % 4 !== 3) {
      for (const k of [1, 3]) play('tines', keys[k] + drift, 1.9, 0.074, 0.23, 0.009 * k)
    }
    if (i === 6 && b % 4 === 3) play('bell', keys[3] + 12, 2.3, 0.093, 0.29)
    if (b >= 2 && !(bridge && b < 20)) {
      if (!i || (i === 5 && b % 2) || (i === 3 && b % 4 === 2)) play('kick', 60, 0.9, 0.21)
      if (i === 2 || i === 6) {
        play('snare', 50, 0.82, 0.085, -0.14, 0.031)
        play('wood', 57, 0.57, 0.067, 0.21, 0.037)
      }
      if (i % 2 && (i !== 7 || b % 2)) play('hat', 52, 0.47, i === 3 ? 0.057 : 0.034, 0.33)
    }
  } else {
    if (i === 3) play('bass', root + 7, 2, 0.149, 0, 0.023)
    if (i % 3 !== 0) {
      const k = [0, 1, 3, 0, 2, 1][i]
      play('pluck', keys[k] + drift, 1.45, 0.15, i < 3 ? 0.32 : -0.29, 0.033)
    }
    if (i === 3 && b % 4 === 3) play('bell', 74, 2.7, 0.104, -0.26, 0.026)
    if (b >= 4 && !bridge) {
      if (!i) play('kick', 57, 0.8, 0.154)
      if (i === 3) play('stone', 50, 0.76, 0.12, 0.22, 0.013)
      if (i === 2 || (reprise && i === 5)) play('air', 67, 0.9, 0.052, -0.3)
    }
  }
  return notes
}
