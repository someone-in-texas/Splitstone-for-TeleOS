import { recordNotes, records, recordTitles, isSide, sides, type Side } from './records.ts'
import { isMix, lofiNotes, mixes, type Mix } from './lofi.ts'
import type { Instrument } from './bank.ts'
export const call = [62, 69, 65, 64, 74]
export const voices: Instrument[] = ['stone', 'wood', 'pluck', 'glass', 'bell']
// The order here is shared by the map's soundtrack and the Camp Concert.
export const stageCues = [
  'river',
  'basalt',
  'office',
  'freight',
  'night',
  'gallery',
  'karst',
  'post',
  'spring',
] as const
type Story =
  'title' | (typeof stageCues)[number] | 'parade' | 'arcade' | 'home' | 'camp' | 'concert' | 'moon' | 'dash'
export type Cue = Story | Side
export type Track = Cue | Mix
type Chart = { bpm: number; bars: number; lead: Instrument; chords: number[]; song: string[] }
// Each character is an eighth note. A dot rests, a dash ties. Letters climb
// the D natural minor scale. Uppercase numbers aren't needed above high D.
export const tuneVoices: Instrument[] = ['stone', 'wood', 'pluck', 'glass', 'flute', 'bell']
export const trackTitles: Record<Cue, string> = {
  ...recordTitles,
  title: 'A light in the cut',
  river: 'Pip and the seedpod',
  basalt: 'Hammer in the hollow',
  office: 'Paid for both',
  freight: 'The midnight local',
  night: 'Last express',
  gallery: 'Handle with care',
  arcade: 'One more round',
  home: 'Five tickets home',
  camp: 'After sundown',
  concert: 'The six bars',
  moon: 'Bells on the water',
  dash: 'Tickets, please!',
  karst: 'Is somebody down there?',
  post: 'Seven stamps, no address',
  spring: 'Where the river wakes',
  parade: 'An invitation for five',
}
const charts: Record<Story, Chart> = {
  title: {
    bpm: 106,
    bars: 8,
    lead: 'glass',
    chords: [0, 5, 2, 6, 0, 5, 3, 4],
    song: [
      'a-e-c-b-',
      '..bcde-g',
      'f-e-c--.',
      'bg-ef-e.',
      'd-c-a-bc',
      'fe-dc-b.',
      'd-f-g-ef',
      'b---....',
      'a.ec.a-b',
      'c-d-a-.c',
      'ge-c-bc.',
      'f.-g-e-.',
      'd-e-g-fe',
      'c-b-a-e-',
      'df-e-dc.',
      'b----...',
    ],
  },
  river: {
    bpm: 94,
    bars: 6,
    lead: 'flute',
    chords: [0, 5, 2, 6, 3, 0, 5, 4],
    song: [
      'a-e-cb',
      'a--.ac',
      'e-g-ef',
      'd-b---',
      'd.fedc',
      'a-c-e-',
      'f-gedc',
      'b--...',
      'e--cde',
      'f--edc',
      'ge-c--',
      'b-.bcd',
      'f-a.cd',
      'e--c.b',
      'a-e-c-',
      'b--...',
    ],
  },
  basalt: {
    bpm: 122,
    bars: 8,
    lead: 'stone',
    chords: [0, 0, 5, 6, 3, 2, 5, 4],
    song: [
      'a..e..cb',
      'a..c..e.',
      'f..c.de.',
      'g-d.b...',
      'd..f..de',
      'c..g..ec',
      'f.ef..dc',
      'b--.b...',
      'a.ce..ge',
      'ca.d..ec',
      'f..a..fc',
      'g..e..bd',
      'd.fag.fe',
      'c..e.ge.',
      'a..e..c.',
      'b-......',
    ],
  },
  office: {
    bpm: 118,
    bars: 8,
    lead: 'pluck',
    chords: [0, 3, 4, 0, 5, 6, 2, 4],
    song: [
      'a.ce.c.b',
      'd.-fd.c.',
      'b-e.g.gb',
      'a...e.c.',
      'f.cf.ed.',
      'g.bd-.b.',
      'c.e.g.ec',
      'b--..cb.',
      'a.a.ce.g',
      'f.-d..fc',
      'b.e.b.eg',
      'a..ec.b.',
      'f-..e-d.',
      'g.bd.d.b',
      'c...a-ec',
      'b---....',
    ],
  },
  freight: {
    bpm: 144,
    bars: 8,
    lead: 'glass',
    chords: [0, 2, 5, 6, 0, 4, 3, 5],
    song: [
      'a.ecb.a.',
      'c...eg.e',
      'f..ed.c.',
      'g.b.d.b.',
      'a.a.efg.',
      'e.b.e.c.',
      'd.fd.ca.',
      'f.e.c.b.',
      'a.e.a.cg',
      'c.be.gc.',
      'f.a.f.ed',
      'b.d.g.de',
      'a.ce.gfe',
      'b.eg.e.c',
      'd..f.c.a',
      'b-......',
    ],
  },
  night: {
    bpm: 132,
    bars: 8,
    lead: 'flute',
    chords: [0, 6, 5, 2, 3, 0, 5, 4],
    song: [
      'e---c-b.',
      'g-b-d-.e',
      'f-.g-e-c',
      'g---..e.',
      'd-ef.a-f',
      'e-c.b.a.',
      'f--.ge-c',
      'b--.....',
      'a-b-c-de',
      'g-e-.dbg',
      'f-.-a-.c',
      'e---c-.g',
      'f-.d-.fg',
      'e..d.c.b',
      'a-ef-gfe',
      'b----...',
    ],
  },
  gallery: {
    bpm: 100,
    bars: 6,
    lead: 'bell',
    chords: [0, 4, 5, 3, 0, 6, 5, 4],
    song: [
      'a--e.c',
      'b-.geb',
      'f--a.c',
      'd-.fed',
      'a--dce',
      'g--d.b',
      'f-.ec-',
      'b--...',
      'e.cba.',
      'b-.eee',
      'a.fc.f',
      'd-.aef',
      'a.c.eg',
      'b--.dg',
      'f--edc',
      'b-....',
    ],
  },
  karst: {
    bpm: 82,
    bars: 6,
    lead: 'felt',
    chords: [0, 0, 5, 3, 2, 6, 3, 4],
    song: [
      'e...ea',
      'c-b.a.',
      'f-.a.c',
      'd--...',
      'g...gc',
      'e-d.b.',
      'f-.dc.',
      'b--...',
      'a.e.cb',
      'h--..e',
      'f.e-ca',
      'd--.fd',
      'g.e-.c',
      'b.g.db',
      'd-f.dc',
      'b--...',
    ],
  },
  // A sorting belt that skips a beat. Group the seven eighths as 2 + 2 + 3.
  post: {
    bpm: 130,
    bars: 7,
    lead: 'marimba',
    chords: [0, 3, 6, 2, 5, 0, 3, 4],
    song: [
      'a.a.ecb',
      'd.f.df.',
      'g.g.dbd',
      'c-e-.gc',
      'f.f.eca',
      'e.c.a.c',
      'd.fd.cb',
      'b---.eb',
      'e.h.hge',
      'f.d.fhd',
      'g.b.dge',
      'c--ge.c',
      'a.f.eca',
      'e.a.cde',
      'f.df.ed',
      'b--..cb',
    ],
  },
  spring: {
    bpm: 108,
    bars: 6,
    lead: 'flute',
    chords: [2, 6, 0, 5, 3, 2, 5, 6],
    song: [
      'c-e-gh',
      'g--.db',
      'e-cba-',
      'f--.ef',
      'd-f-h-',
      'g-e-c.',
      'a-c-fd',
      'g--...',
      'g-h-ge',
      'd--.bd',
      'e-h-ec',
      'f-ec-a',
      'd-fhd-',
      'e-c.ge',
      'f-a-cd',
      'b--.ab',
    ],
  },
  parade: {
    bpm: 116,
    bars: 8,
    lead: 'reed',
    chords: [0, 3, 0, 4, 5, 3, 4, 0],
    song: [
      'a-e-c-b-',
      'h--.f-d.',
      'e-c-a.ce',
      'b---..eb',
      'f-a-c-.f',
      'd.h-f-d.',
      'e-.b.deb',
      'a---..cb',
      'a.ceh-.e',
      'f-h-.fd.',
      'e-ch.e-c',
      'b--.e.gb',
      'f--.c.fa',
      'd-f.h-d.',
      'e.b-ge.b',
      'h---.ecb',
    ],
  },
  arcade: {
    bpm: 148,
    bars: 8,
    lead: 'pluck',
    chords: [0, 3, 5, 6, 0, 2, 5, 4],
    song: [
      'a.e.ca.b',
      'd.f.d-af',
      'f..eg.ec',
      'b.dg.d.b',
      'a.ce.ag.',
      'c-c.eg.e',
      'f.ef.dc.',
      'e.bg-eb.',
      'a.a-ec.b',
      'd.a.f.de',
      'f.cf.edc',
      'g..bd.bg',
      'a..ea.b.',
      'c.e.g-.e',
      'f.ef.gc.',
      'b--eg.eb',
    ],
  },
  // Eight eighths at 128 bpm. One court lasts exactly forty measures.
  moon: {
    bpm: 128,
    bars: 8,
    lead: 'flute',
    chords: [0, 2, 3, 5, 0, 6, 3, 4],
    song: [
      'e-.c.de-',
      'g-.e.c-.',
      'd-f.a-cd',
      'e-d-c-..',
      'e-.c.de-',
      'g.b.d..g',
      'f-e-d-f-',
      'e---.bcd',
      'e-h.g-e.',
      'c-e-g-..',
      'a-.d.f-d',
      'c-.a.c..',
      'a.ec..bc',
      'd-g.bg-d',
      'f-.de-dc',
      'b--.e...',
    ],
  },
  // A roof signal crosses one player per eighth note. The wood block
  // plays the wheels while a pair of flutes whistle over the offbeats.
  dash: {
    bpm: 120,
    bars: 8,
    lead: 'flute',
    chords: [0, 0, 5, 2, 3, 6, 5, 4],
    song: [
      'a.ce-e.c',
      'b.a-.ace',
      'f.e-c.d.',
      'g-e-c--.',
      'd.f.a.cd',
      'eg-.e-b.',
      'f.ec-.fa',
      'b---..cb',
      'a.ace-.g',
      'e-c-bca.',
      'f.ah-.ge',
      'c.ede-c.',
      'd-f.ac.d',
      'g-g.e-b.',
      'fe-c.a.c',
      'b--.b...',
    ],
  },
  home: {
    bpm: 102,
    bars: 6,
    lead: 'bell',
    chords: [0, 5, 2, 6, 3, 0, 5, 0],
    song: [
      'a-ecb-',
      'h--.fe',
      'g-ec-e',
      'd--b..',
      'f--d.f',
      'e-.c.b',
      'a-e-cb',
      'h-----',
      'h--gef',
      'a--c.f',
      'g-.e-c',
      'b--dbg',
      'f-ed-f',
      'e-.c.b',
      'a-ecb-',
      'h-----',
    ],
  },
  camp: {
    bpm: 89,
    bars: 6,
    lead: 'pluck',
    chords: [0, 5, 2, 6, 3, 0, 5, 4],
    song: [
      'a.cecb',
      'f--.ac',
      'g-ec.e',
      'd-b-..',
      'd-f-e.',
      'a-c-a.',
      'f-gedc',
      'b---..',
      'a-e-c.',
      'f-e-d.',
      'c-e-g.',
      'b..g..',
      'd-f-e.',
      'a--c.e',
      'f.ge.c',
      'b--...',
    ],
  },
  concert: {
    bpm: 89,
    bars: 6,
    lead: 'stone',
    chords: [0, 5, 2, 6, 3, 0],
    song: ['a-ecb-', 'f.e.dc', 'g-ec.e', 'd-.bcd', 'f-ed-b', 'h-----'],
  },
}
// Each 16-measure A/B gets an eight-measure bridge and a varied reprise.
// Bridges change the harmony and leave a space for the next entrance.
const bridges: Record<Exclude<Story, 'concert'>, [Instrument, number[], string[]]> = {
  title: [
    'flute',
    [2, 6, 3, 0, 5, 3, 4, 4],
    ['c---ge-c', 'bd-.g--.', 'dfed.-bc', 'a---..ce', 'f---a-gf', 'd--.fe.c', 'b--.d-e.', 'b---....'],
  ],
  river: [
    'glass',
    [3, 0, 5, 2, 3, 5, 6, 4],
    ['d--fd.', 'c-a--.', 'f-ec.d', 'e--.gc', 'f-.def', 'a-c-f.', 'g-fecd', 'b--...'],
  ],
  basalt: [
    'wood',
    [5, 4, 0, 0, 2, 3, 5, 4],
    ['f..a..c.', 'b..e..db', 'a..e..ca', 'e..a..e.', 'g..c..ec', 'd..f..df', 'a..f..cd', 'b.......'],
  ],
  office: [
    'glass',
    [2, 2, 0, 6, 5, 3, 0, 4],
    ['c-e.g.ce', 'g..e.g.e', 'a.c.ce..', 'b.d-.g..', 'f..c.fc.', 'd.fd..fa', 'a.c.e-f.', 'b--.....'],
  ],
  freight: [
    'stone',
    [6, 6, 3, 0, 6, 4, 3, 4],
    ['g--d.b.d', 'g..bdg.b', 'd--.fd.a', 'e..cae..', 'g.d.b-d.', 'e..bd.eb', 'd.f.d.df', 'b--.....'],
  ],
  night: [
    'glass',
    [0, 3, 5, 6, 2, 0, 5, 4],
    ['e--.a--.', 'f--.d-fa', 'f-ecf-c.', 'g---d--.', 'c-ge--.c', 'a.e-c-.e', 'f.ed-.ca', 'b--.....'],
  ],
  gallery: [
    'pluck',
    [5, 3, 6, 4, 5, 2, 3, 4],
    ['f.cf.a', 'd.fad.', 'g--db.', 'b..e.d', 'f--ac.', 'g-ec-g', 'd-.f.d', 'b--...'],
  ],
  karst: [
    'glass',
    [5, 3, 0, 6, 5, 3, 4, 4],
    ['a--c.f', 'd--f.d', 'e-..ca', 'b--...', 'a.c.fe', 'd-f.dc', 'b-e-.b', 'e--...'],
  ],
  post: [
    'reed',
    [2, 6, 0, 0, 5, 3, 4, 4],
    ['g--e.ce', 'b--.d.g', 'h-.e-ca', 'e--....', 'f-c.f-a', 'd-f.h-d', 'b-.e.db', 'e--.ecb'],
  ],
  spring: [
    'pluck',
    [0, 5, 3, 6, 0, 5, 3, 6],
    ['a-ecb-', 'h--.ac', 'd-.f.h', 'g--bd.', 'c-a-ce', 'f--.ac', 'd-fhd-', 'g--...'],
  ],
  parade: [
    'flute',
    [3, 0, 5, 4, 3, 0, 1, 4],
    ['d---fh-f', 'e-.ec-a.', 'f-c-ah-f', 'b---..eg', 'h-.fd-f.', 'e--ec-a.', 'bdfdb-d.', 'e---....'],
  ],
  arcade: [
    'flute',
    [5, 6, 0, 2, 5, 6, 3, 4],
    ['f---c-f.', 'g-g.dgb.', 'a.ca.e.c', 'g---ec.g', 'f--.afe.', 'g.dg.b.d', 'f-d.a.fd', 'b--..e.b'],
  ],
  moon: [
    'wood',
    [5, 3, 2, 4, 5, 3, 6, 4],
    ['f..c.ff.', 'd-d.a-f.', 'c.eg..cg', 'b.e.gbe.', 'f..c.ff.', 'd.e.fa.c', 'g-..bd.g', 'e--.e...'],
  ],
  dash: [
    'glass',
    [5, 2, 3, 0, 5, 2, 6, 4],
    ['fe-.de-f', 'g-.eg.c.', 'a.df-.d.', 'c.e-.ac.', 'fef.ah-g', 'e-c.bca.', 'g.b-e.d.', 'b---..eg'],
  ],
  home: [
    'flute',
    [3, 5, 0, 6, 3, 0, 5, 0],
    ['d-f-a.', 'c-fa-c', 'e--.ac', 'g-.b-d', 'f---d.', 'a-e.cb', 'f-e-cb', 'h-----'],
  ],
  camp: [
    'flute',
    [5, 2, 0, 6, 5, 0, 3, 4],
    ['a-f-ca', 'g-e-c.', 'e-a-c.', 'g--bd.', 'a-c--f', 'e--ac.', 'f-.def', 'b--...'],
  ],
}
export const cues = [...Object.keys(charts), ...sides] as Cue[]
export type Note = {
  instrument: Instrument
  key: number
  length: number
  volume: number
  delay: number
  pan: number
}
export function loop(cue: Track) {
  if (isMix(cue)) return mixes[cue].bars.length * mixes[cue].steps
  return isSide(cue) ? 40 * records[cue].bars : (cue === 'concert' ? 6 : 40) * charts[cue].bars
}
export const beat = (cue: Track) =>
  30 / (isMix(cue) ? mixes[cue] : isSide(cue) ? records[cue] : charts[cue]).bpm
const minor = [0, 2, 3, 5, 7, 8, 10]
const major = [0, 2, 4, 5, 7, 9, 11]
export function score(cue: Track, tick: number, layer = 0, bars: number[] = []): Note[] {
  if (isMix(cue)) return lofiNotes(cue, tick)
  if (isSide(cue)) return recordNotes(cue, tick, layer)
  const out: Note[] = [],
    chart = charts[cue],
    step = beat(cue)
  const t = tick % loop(cue),
    i = t % chart.bars,
    b = Math.floor(t / chart.bars)
  // Keep the river call in D minor for the first pass. On the parade's
  // second phrase the third rises a semitone, right through the reprise.
  const scale = cue === 'parade' && b >= 8 ? major : minor
  const midi = (n: number) => 62 + scale[(n + 14) % 7] + 12 * Math.floor(n / 7)
  const bridge = cue !== 'concert' && b >= 16 && b < 24 ? bridges[cue] : undefined
  const reprise = b >= 24,
    phraseIndex = reprise ? b - 24 : b
  const home = cue === 'home',
    concert = cue === 'concert',
    atCamp = cue === 'camp' && phraseIndex < 6
  const recovered = (atCamp || concert) && bars.includes(phraseIndex + 1)
  const root = bridge ? bridge[1][b - 16] : chart.chords[phraseIndex % chart.chords.length]
  const phrase = bridge
    ? bridge[2][b - 16]
    : recovered
      ? charts.concert.song[phraseIndex]
      : chart.song[phraseIndex]
  const hit = (instrument: Instrument, key: number, len: number, volume: number, delay = 0, pan = 0) =>
    out.push({ instrument, key, length: len * step, volume: volume * trim[cue], delay, pan })
  const swing = cue === 'arcade' || cue === 'office' || cue === 'moon',
    fast =
      cue === 'dash' ||
      cue === 'post' ||
      cue === 'parade' ||
      cue === 'moon' ||
      cue === 'freight' ||
      cue === 'night' ||
      cue === 'arcade' ||
      cue === 'basalt'
  const m = phrase.charCodeAt(i) - 97
  const gap = i % 2 === 1 && swing ? 0.022 : 0
  if (m >= 0 && (!concert || recovered)) {
    let len = 1
    while (phrase[i + len] === '-') len++
    const voice = recovered ? tuneVoices[phraseIndex] : bridge?.[0] || chart.lead
    const octave = voice === 'pluck' || voice === 'glass' || voice === 'stone' || voice === 'wood' ? 12 : 0
    hit(
      voice,
      midi(m) + octave,
      len * 0.91,
      voice === 'flute' || voice === 'reed' ? 0.141 : voice === 'wood' ? 0.26 : 0.194,
      gap,
      bridge ? 0.12 : -0.05,
    )
    if ((layer >= 2 || home) && i % 3 === 0) hit('glass', midi(m) + 12, 1.9, 0.063, 0.014, 0.41)
    if (reprise && len >= 2 && i < chart.bars - 2) {
      hit(home ? 'stone' : 'wood', midi(m) - 12, 1.2, 0.087, step * 0.98, -0.33)
    }
  }
  if (!i) {
    const vol = fast ? 0.049 : concert ? 0.041 : 0.063
    hit('strings', midi(root) - 12, chart.bars - 0.25, vol, 0, -0.36)
    hit('strings', midi(root + 2) - 12, chart.bars - 0.25, vol * 0.94, 0.016, 0.36)
    if (reprise || home) hit('strings', midi(root + 4) - 12, chart.bars - 0.67, 0.042, 0.037, -0.1)
  }
  const accent =
    chart.bars === 6
      ? [0, 3]
      : cue === 'post'
        ? [0, 2, 4]
        : cue === 'basalt'
          ? [0, 3, 6]
          : swing
            ? [0, 3, 5, 7]
            : fast
              ? [0, 2, 4, 6]
              : [0, 4]
  if (accent.includes(i)) {
    const fifth = i === 3 || i === 6 || (swing && i === 5) || (cue === 'post' && i === 2)
    const note = midi(root + (fifth ? 4 : 0)) - 24
    hit('bass', note, fast ? 1.6 : 2.52, concert ? 0.136 : 0.205, gap)
    if (cue === 'moon' && (i === 3 || i === 7))
      hit('wood', midi(root + 2) + 12, 0.85, 0.12, step * 0.52, i === 3 ? -0.38 : 0.38)
    if (cue === 'arcade' && i === 3) hit('bass', note + 12, 0.51, 0.11, step * 0.52)
  }
  if (cue === 'karst') {
    // Two knocks on one bank. A quieter answer comes from the other one.
    const bank = b % 2 ? 0.48 : -0.48
    if (i === 0 || i === 2) hit('stone', midi(root) - 12, 0.87, 0.151, 0, bank)
    if (i === 4) hit('bell', midi(root + 4), 2.11, 0.082, step * 0.32, -bank)
    if (layer && i === 5) hit('glass', midi(root + 2) + 12, 1.4, 0.075, step * 0.28, -bank)
  } else if (!concert && (i % 2 === 1 || (cue === 'river' && i === 4))) {
    const n = midi(root + [0, 2, 4, 2][Math.floor(i / 2)])
    hit(
      cue === 'office' ? 'wood' : home && i === 3 ? 'stone' : 'pluck',
      n - (n > 72 ? 12 : 0),
      1.62,
      0.081,
      gap,
      i % 4 === 1 ? 0.32 : -0.29,
    )
  }
  if (cue === 'post') {
    if (i === 1 || i === 3 || i === 6) hit('wood', i === 6 ? 58 : 65, 0.68, 0.175, 0, i === 3 ? 0.32 : -0.32)
    if (i === 6 && (layer || b % 2)) hit('wood', 62, 0.43, 0.125, step * 0.46, 0.32)
  }
  if (cue === 'spring' && (i === 1 || i === 4)) {
    hit('marimba', midi(root + (i === 1 ? 2 : 4)) + 12, 0.95, 0.122, step * 0.5, i === 1 ? -0.43 : 0.43)
  }
  if (cue === 'parade') {
    if (i === 2 || i === 6) hit('snare', 67, 0.9, 0.128)
    if (i === 7 && b % 2 === 1) hit('snare', 63, 0.5, 0.076, step * 0.49)
    if (b % 4 === 1 && i === 0) hit('bell', 74, 3.75, 0.11, 0, 0.24)
  }
  if (cue === 'dash') {
    if (i % 2 === 1) hit('wood', midi(root + (i === 3 ? 4 : 2)), 0.52, 0.118, 0.003, i < 4 ? -0.45 : 0.45)
    if (i === 3 || i === 7) hit('bass', midi(root + (i === 3 ? 4 : 2)) - 12, 0.66, 0.106)
    if (!bridge && b % 4 === 3 && (i === 4 || i === 5))
      hit('flute', midi(i === 4 ? 5 : 4) + 12, 0.96, 0.059, 0.007, 0.32)
  }
  if (reprise && i % 3 === 2 && phraseIndex % 4 !== 3) {
    const offset = [4, 2, 0][Math.floor(i / 3)]
    hit(cue === 'basalt' ? 'glass' : 'flute', midi(root + offset), 1.85, 0.057, 0, 0.46)
  }
  if (!concert && cue !== 'karst' && (fast || cue === 'office' || layer >= 1 || reprise)) {
    const vol = fast ? (bridge ? 0.097 : 0.153) : 0.075
    if (accent.includes(i) && i !== 5) hit('kick', 62, 1, vol)
    if (i === (chart.bars === 6 ? 3 : 4) || (i === 7 && b % 4 === 3))
      hit(cue === 'basalt' ? 'wood' : 'snare', 62, 1, vol * 0.68, gap, -0.12)
    if (i % 2 === 1 || layer > 1) hit('hat', 62, 1, vol * (i % 2 ? 0.39 : 0.21), gap, 0.26)
    if (fast && reprise && i === 7 && b % 2) hit('snare', 66, 0.6, vol * 0.42, step * 0.51, -0.16)
  }
  return out
}

// Level the arrangements while leaving most of the output for impacts and calls.
export const trim: Record<Story, number> = {
  title: 1.75,
  river: 1.36,
  basalt: 1.98,
  office: 1.68,
  freight: 1.48,
  night: 1.22,
  gallery: 1.63,
  arcade: 1.47,
  home: 1.52,
  camp: 1.74,
  concert: 2.38,
  moon: 1.4,
  dash: 1.28,
  karst: 1.73,
  post: 1.46,
  spring: 1.34,
  parade: 1.16,
}
