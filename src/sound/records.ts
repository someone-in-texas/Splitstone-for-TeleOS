import type { Instrument } from './bank.ts'
import type { Note } from './score.ts'

// The band at the fair. Each part is eight bars. Scale degrees start
// at a, repeated letters re-strike, - ties across the following eighth.
// A second player answers in the bridge. The reprise has a new descant.
const major = [0, 2, 4, 5, 7, 9, 11],
  minor = [0, 2, 3, 5, 7, 8, 10],
  dorian = [0, 2, 3, 5, 7, 9, 10]
const lydian = [0, 2, 4, 6, 7, 9, 11],
  mixolydian = [0, 2, 4, 5, 7, 9, 10]
export const boardCues = [
  'parcel',
  'yard',
  'twins',
  'updraft',
  'switchback',
  'crater',
  'light',
  'forked',
  'echo',
] as const
export type BoardCue = (typeof boardCues)[number]
export type Side = BoardCue | 'tailor'
type Track = {
  title: string
  bpm: number
  bars: 6 | 8
  key: number
  notes: number[]
  style: 'swing' | 'walk' | 'tunnel' | 'climb' | 'skip' | 'heat' | 'dawn' | 'prism' | 'stars' | 'waltz'
  lead: Instrument
  answer: Instrument
  level: number
  roots: number[]
  bridge: number[]
  tune: string[]
}
export const records: Record<Side, Track> = {
  parcel: {
    title: 'The parcel post',
    bpm: 132,
    bars: 8,
    key: 65,
    notes: major,
    style: 'swing',
    lead: 'marimba',
    answer: 'reed',
    level: 1.64,
    roots: [0, 5, 1, 4, 0, 3, 1, 4],
    bridge: [3, 2, 1, 4, 5, 3, 1, 4],
    tune: [
      'c.c-ed.c',
      'a--.c.ec',
      'd.f-fa.d',
      'b--.bg.e',
      'c.ce.g-h',
      'f-ed.a.c',
      'b-c-d.fe',
      'b---..ab',
      'e.g-h-g.',
      'fe.cd.e.',
      'd.f-ide.',
      'g---b.cd',
      'e.dc.b.a',
      'd-f-h-f.',
      'ebdbdb.d',
      'g--.ed.b',
      'd--f-h-.',
      'g--e-c-.',
      'd-e-f-ih',
      'g-g....e',
      'f--.ef.a',
      'h--fd-c.',
      'b-.c-d.f',
      'e----.ab',
    ],
  },
  yard: {
    title: 'Backwards by noon',
    bpm: 126,
    bars: 8,
    key: 55,
    notes: dorian,
    style: 'walk',
    lead: 'reed',
    answer: 'felt',
    level: 1.08,
    roots: [0, 3, 0, 3, 5, 1, 4, 0],
    bridge: [2, 6, 3, 0, 1, 2, 3, 4],
    tune: [
      'e-c.a.ec',
      'db.f-..d',
      'a.ce-c.a',
      'd.f-hi-f',
      'h--.f.ed',
      'b-d-f-db',
      'g.ed.ceb',
      'a--.a.b.',
      'ac.e-g.e',
      'f.d.c..b',
      'c-ace..g',
      'f-iah.f.',
      'f.e.d.e.',
      'dbd-f-.d',
      'e..bg-de',
      'a----.ec',
      'c---g.h.',
      'i-g-d-b.',
      'f-f.g-ah',
      'g---..ec',
      'b.d-f..a',
      'c.e-g..b',
      'dfd.hf.d',
      'e----...',
    ],
  },
  twins: {
    title: 'Two sides of the chute',
    bpm: 151,
    bars: 8,
    key: 57,
    notes: minor,
    style: 'tunnel',
    lead: 'glass',
    answer: 'reed',
    level: 1.14,
    roots: [0, 6, 5, 4, 0, 2, 3, 4],
    bridge: [5, 6, 0, 0, 3, 2, 1, 4],
    tune: [
      'a.e-a.cb',
      'g.d-g.ba',
      'f.c-f.ed',
      'e.b-e..g',
      'h--e-.ce',
      'g--c-.eg',
      'f-de-f.d',
      'b---...b',
      'c.e.hg.e',
      'd..gi-g.',
      'h.f-ec.f',
      'e.b.g..e',
      'a-ceh.e.',
      'g-ece..g',
      'h.if.d.f',
      'e-e.b-.e',
      'h---.j-i',
      'g---.i-g',
      'e.h-c.e.',
      'a---....',
      'f.d.e.fh',
      'g.e.c.eg',
      'fe.d.b.f',
      'e---....',
    ],
  },
  updraft: {
    title: 'The rising floor',
    bpm: 105,
    bars: 6,
    key: 63,
    notes: major,
    style: 'climb',
    lead: 'flute',
    answer: 'marimba',
    level: 1.47,
    roots: [0, 3, 4, 0, 5, 3, 1, 4],
    bridge: [2, 5, 3, 4, 2, 5, 1, 4],
    tune: [
      'a-ce--',
      'd-fh--',
      'b-de-g',
      'e---..',
      'cfh--i',
      'h-fd-c',
      'b-d-fd',
      'e--.bc',
      'e-hge-',
      'f-dc.d',
      'b-de-g',
      'h---ge',
      'a-ch-f',
      'd-fh-j',
      'i-fd.c',
      'b--...',
      'c-e-g-',
      'a-c-f-',
      'd-f-h-',
      'g--..e',
      'ge-g.e',
      'f--.ec',
      'b-cdfi',
      'g--.ed',
    ],
  },
  switchback: {
    title: 'Hairpin turn',
    bpm: 143,
    bars: 8,
    key: 64,
    notes: minor,
    style: 'skip',
    lead: 'pluck',
    answer: 'flute',
    level: 1.45,
    roots: [0, 0, 2, 6, 5, 2, 3, 4],
    bridge: [3, 0, 3, 4, 5, 6, 4, 4],
    tune: [
      'a.bce..g',
      'h.g-e.ba',
      'c.defe.c',
      'b-g-d..e',
      'f.ecf..i',
      'g.ecg..e',
      'd.hfed.c',
      'b---.g.e',
      'h.e.a.ce',
      'b.g.a.cb',
      'c-g.e.cg',
      'dg.b.d.g',
      'h-.f.h.f',
      'g-.e.g.e',
      'f.df.h.f',
      'e--ge..b',
      'f---.d.f',
      'e--.ce.a',
      'd---.d.f',
      'g---bg.e',
      'fc.fhc.f',
      'gd.gid.g',
      'e.g.be.g',
      'i---....',
    ],
  },
  crater: {
    title: 'Hot feet',
    bpm: 150,
    bars: 8,
    key: 59,
    notes: dorian,
    style: 'heat',
    lead: 'marimba',
    answer: 'wood',
    level: 1.52,
    roots: [0, 3, 0, 3, 0, 6, 5, 4],
    bridge: [3, 3, 6, 6, 2, 5, 1, 4],
    tune: [
      'a..e..cc',
      'd..h..ff',
      'e..c..ae',
      'f-f.d.h.',
      'a..h..ee',
      'g..d..bg',
      'f..h..ef',
      'e.g.e..b',
      'a-ecace.',
      'd-hfdfh.',
      'e-g.e.dc',
      'f-h.f.ed',
      'h--.h-ji',
      'g--.g-ih',
      'f--.ef.d',
      'b.gbe..g',
      'f..d..fh',
      'i..h..fd',
      'g..b..dg',
      'i..g..bd',
      'c.e-g-.e',
      'f.h-a-.c',
      'b.d-f-.d',
      'e-......',
    ],
  },
  light: {
    title: 'Windows full of sun',
    bpm: 116,
    bars: 8,
    key: 60,
    notes: major,
    style: 'dawn',
    lead: 'felt',
    answer: 'glass',
    level: 1.7,
    roots: [0, 4, 5, 3, 0, 2, 3, 4],
    bridge: [5, 2, 3, 0, 1, 5, 3, 4],
    tune: [
      'e--c--.a',
      'b--e--.g',
      'f-e-c-d-',
      'a---..ac',
      'e--c--ea',
      'g--e--.g',
      'h--f-ed-',
      'b---....',
      'c-e-g-h-',
      'i--.g-e-',
      'h--f--ec',
      'd-a..d.f',
      'e--.g.e.',
      'c--.e.g.',
      'f--.h-fd',
      'e----..b',
      'a---.c.f',
      'g---.e.c',
      'd--.fh-f',
      'e---.c.a',
      'b--.di-f',
      'e-ch-f-e',
      'd--.fh-d',
      'g---..de',
    ],
  },
  forked: {
    title: 'Two beams in blue',
    bpm: 108,
    bars: 6,
    key: 57,
    notes: mixolydian,
    style: 'prism',
    lead: 'bell',
    answer: 'marimba',
    level: 1.47,
    roots: [0, 6, 3, 0, 2, 3, 6, 4],
    bridge: [5, 2, 6, 3, 1, 6, 4, 4],
    tune: [
      'a-ech-',
      'g-db..',
      'f-hfd-',
      'e--.ce',
      'g-e-c-',
      'f-d-h-',
      'g.dgb.',
      'e---..',
      'e-ghe-',
      'g-bdi-',
      'f-dfh-',
      'e-.a-c',
      'e.cge.',
      'f.dhf.',
      'g-bi-g',
      'e--..g',
      'f--ch-',
      'g--ec-',
      'd--bg-',
      'f--dh-',
      'b-id-f',
      'g-db-g',
      'e--g-b',
      'e---..',
    ],
  },
  echo: {
    title: 'Paper satellites',
    bpm: 102,
    bars: 8,
    key: 65,
    notes: lydian,
    style: 'stars',
    lead: 'flute',
    answer: 'felt',
    level: 1.48,
    roots: [0, 1, 2, 1, 5, 4, 1, 0],
    bridge: [3, 2, 5, 4, 1, 0, 1, 4],
    tune: [
      'c--e.d-c',
      'd---b..d',
      'e--g--e-',
      'f-d-b...',
      'a---ch-e',
      'g--e..bg',
      'f--.id-b',
      'a---..ab',
      'c--de-g-',
      'd--.f-i-',
      'g---ge.c',
      'b--d-f-d',
      'h----.ef',
      'g--i--.e',
      'dbdf-.db',
      'a---....',
      'd--.fa-h',
      'g--.ec-g',
      'f--.ha-c',
      'e--gb...',
      'b---df-i',
      'e---ac-h',
      'd---.f-d',
      'e----.ed',
    ],
  },
  tailor: {
    title: 'A feather for the tailor',
    bpm: 90,
    bars: 6,
    key: 62,
    notes: major,
    style: 'waltz',
    lead: 'felt',
    answer: 'reed',
    level: 1.63,
    roots: [0, 3, 0, 4, 5, 2, 3, 4],
    bridge: [1, 2, 3, 0, 5, 2, 1, 4],
    tune: [
      'a.c-e-',
      'f-efd.',
      'e--c-a',
      'b--..b',
      'a-cf-e',
      'g-ec..',
      'd-fh-f',
      'e--.bc',
      'e.chg-',
      'f-dh..',
      'g.ecb-',
      'b--.eg',
      'h-fec-',
      'g-e.dc',
      'd.fhf-',
      'b--...',
      'd--f-i',
      'g--e-c',
      'f--h-d',
      'e--...',
      'h--a-c',
      'g--c-e',
      'fd-b-d',
      'e--.ab',
    ],
  },
}
export const sides = Object.keys(records) as Side[]
export const recordTitles = Object.fromEntries(sides.map((k) => [k, records[k].title])) as Record<
  Side,
  string
>
export function isSide(s: string): s is Side {
  return Object.hasOwn(records, s)
}

// All styles stay on the TV's one transport. A clean streak brings in a
// backbeat, then a second musician. Missing an input never resets the beat.
export function recordNotes(cue: Side, tick: number, layer: number) {
  const chart = records[cue],
    { bars, style, bpm } = chart
  const out: Note[] = [],
    step = 30 / bpm
  const t = tick % (40 * bars),
    i = t % bars,
    b = Math.floor(t / bars)
  const reprise = b >= 24,
    bridge = b >= 16 && !reprise,
    j = reprise ? b - 24 : b
  const root = bridge ? chart.bridge[b - 16] : chart.roots[b % 8],
    phrase = chart.tune[j]
  const tune = (n: number) => chart.key + 12 * Math.floor(n / 7) + chart.notes[(n + 70) % 7]
  const hit = (instrument: Instrument, key: number, length: number, volume: number, pan = 0, offset = 0) => {
    out.push({
      instrument,
      key,
      length: length * step,
      volume: volume * chart.level,
      delay: offset * step,
      pan,
    })
  }
  const degree = phrase.charCodeAt(i) - 97
  const swing = style === 'swing' || style === 'walk'
  const lag = swing && i % 2 ? 0.137 : 0
  const gentle = style === 'dawn' || style === 'stars' || style === 'waltz'
  const sharp = style === 'heat' || style === 'skip' || style === 'tunnel'
  const side = b % 2 ? -0.36 : 0.36
  if (degree >= 0) {
    let n = 1
    while (phrase[i + n] === '-') n++
    const voice = bridge ? chart.answer : chart.lead
    const up = ['marimba', 'glass', 'wood'].includes(voice) || (voice === 'pluck' && reprise)
    const vol =
      voice === 'flute' || voice === 'reed'
        ? 0.126
        : voice === 'wood'
          ? 0.274
          : voice === 'felt'
            ? 0.189
            : 0.211
    const pitch = tune(degree)
    hit(voice, pitch + (up ? 12 : 0), n * (sharp ? 0.81 : 0.93), vol, style === 'tunnel' ? side : -0.07, lag)
    if ((reprise || layer >= 2) && i % (bars === 6 ? 3 : 2) === 0) {
      const harmony = degree >= 3 ? degree - 2 : degree + 2
      hit(voice === 'glass' ? 'marimba' : 'glass', tune(harmony) + 12, 1.34, 0.064, 0.42, lag + 0.055)
    }
    if ((style === 'tunnel' || style === 'prism' || style === 'stars') && i === 0 && b % 4 !== 3) {
      hit('felt', pitch + 12, 1.7, 0.085, -side, 0.72)
    }
  }
  // A short pedal or a pair of stabs instead of a continuous string pad.
  if (!i && (bridge || gentle || style === 'prism' || style === 'climb')) {
    hit('strings', tune(root) - 12, bars - 0.55, 0.058, -0.35)
    hit('strings', tune(root + 2) - 12, bars - 0.66, 0.051, 0.35, 0.04)
  }
  if (swing) {
    const stepper = style === 'walk'
    if (stepper ? i % 2 === 0 : i === 0 || i === 3 || i === 6) {
      const n = stepper ? [0, 2, 4, b % 2 ? 2 : 5][i / 2] : i === 3 ? 4 : 0
      hit('bass', tune(root + n) - 24, stepper ? 1.85 : 1.57, 0.234, 0, lag)
    }
    if (i === 1 || i === 5 || (i === 7 && b % 2 === 1)) {
      hit('felt', tune(root), 0.71, 0.092, -0.32, lag)
      hit('felt', tune(root + 2), 0.66, 0.074, -0.17, lag)
    }
    if ((i === 2 || i === 6) && (!bridge || layer)) hit('wood', i === 2 ? 65 : 69, 0.5, 0.13, 0.3)
    if (stepper && b % 4 === 3 && i === 4) hit('marimba', tune(root + 4) + 12, 1.4, 0.107, 0.4, 0.34)
  } else if (bars === 6) {
    if (i === 0 || i === 3) hit('bass', tune(root + (i ? 4 : 0)) - 24, i ? 2 : 2.7, 0.184)
    if (style === 'waltz') {
      if (i === 2 || i === 4) {
        hit('pluck', tune(root + 2) - 12, 1.23, 0.102, -0.34)
        hit('felt', tune(root + 4) - 12, 1.5, 0.112, 0.28, 0.044)
      }
    } else if (i !== 0 && i !== 3) {
      const note = tune(root + [0, 2, 4, 0, 4, 2][i])
      hit(style === 'prism' ? 'pluck' : 'marimba', note, 1.4, 0.121, i < 3 ? -0.42 : 0.42)
    }
    if (style === 'climb' && i === 5 && b % 2 === 1) hit('wood', 72, 0.56, 0.117, 0.3, 0.5)
  } else if (sharp) {
    const accent = style === 'skip' ? [0, 2, 5, 7] : style === 'heat' ? [0, 3, 6] : [0, 2, 4, 6]
    if (accent.includes(i)) {
      hit('bass', tune(root + (i === 2 || i === 3 || i === 7 ? 4 : 0)) - 24, 1.62, 0.211)
      hit('kick', 62, 1, 0.159)
    }
    if (i % 2 === 1) {
      hit(
        style === 'tunnel' ? 'felt' : 'pluck',
        tune(root + [4, 2, 4, 0][Math.floor(i / 2)]) - 12,
        1.45,
        0.121,
        -side,
      )
      if (style === 'heat') hit('wood', i === 5 ? 71 : 62, 0.52, 0.117, i === 5 ? -0.22 : 0.22, 0.37)
    }
    if (style === 'skip' && i === 6 && b % 2 === 1) hit('bass', tune(root) - 12, 0.65, 0.119, 0, 0.43)
  } else {
    if (i === 0 || i === 4) hit('bass', tune(root + (i ? 4 : 0)) - 24, 3.6, 0.204)
    if (i % 2 === 1) {
      const n = tune(root + [2, 4, 2, 0][Math.floor(i / 2)])
      hit(style === 'stars' ? 'glass' : 'pluck', n, 1.94, 0.103, i % 4 === 1 ? 0.41 : -0.41)
      if (style === 'dawn' && b % 4 === 3 && i !== 7) hit('bell', n + 12, 1.83, 0.056, 0.2, 0.49)
    }
  }
  if (style !== 'waltz') {
    const gain = gentle ? 0.71 : bridge ? 0.8 : 1
    if (!sharp && (i === 0 || (i === 3 && bars === 6))) hit('kick', 62, 1, 0.137 * gain)
    if (i === bars / 2 || (i === bars - 1 && b % 4 === 3)) hit('snare', 63, 0.98, 0.095 * gain, -0.09, lag)
    if (i % 2 === 1 || layer >= 1) hit('hat', 62, 0.6, (i % 2 ? 0.053 : 0.034) * gain, 0.26, lag)
    if (layer >= 1 && b % 2 && i === bars - 2) hit('wood', 67, 0.64, 0.104 * gain, 0.31, 0.48)
  }
  if (reprise && b % 4 !== 3 && i === bars - 3) {
    const answer = style === 'heat' || style === 'climb' ? 'reed' : 'flute'
    hit(answer, tune(root + 4), 1.63, 0.058, 0.31)
    hit(answer, tune(root + 2), 1.13, 0.064, 0.31, 1.63)
  }
  return out
}
