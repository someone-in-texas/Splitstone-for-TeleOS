import { sides } from '../src/sound/records.ts'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { cues, trackTitles } from '../src/sound/score.ts'
import { bank, rate } from '../src/sound/bank.ts'
import { renderLoop } from './mix.mjs'
const album = 'Splitstone • The Fifth Note'
const order = [
  'title',
  'river',
  'basalt',
  'office',
  'freight',
  'night',
  'gallery',
  'home',
  'arcade',
  'camp',
  'concert',
  'moon',
  'dash',
  ...sides,
  'karst',
  'post',
  'spring',
  'parade',
]
assert.deepEqual([...order].sort(), [...cues].sort())
const samples = bank()
const dir = 'docs/music'
await mkdir(dir, { recursive: true })
const playlist = []
for (const [index, cue] of order.entries()) {
  const { audio, peak, rms, seam, seconds } = renderLoop(cue, samples, cue === 'concert' ? 0 : 2)
  const track = String(index + 1).padStart(2, '0')
  const title = trackTitles[cue],
    path = track + '-' + cue + '.m4a'
  assert.ok(peak < 0.64 && Math.abs(seam) < 0.04 && rms > 0.025)
  const lift = Math.min(0.85 / peak, 0.109 / rms)
  console.log(
    track,
    title,
    seconds.toFixed(2) + 's',
    'peak',
    peak.toFixed(3),
    'RMS',
    rms.toFixed(4),
    'loop seam',
    seam.toFixed(4),
  )
  const result = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'f32le',
      '-ar',
      String(rate),
      '-ac',
      '2',
      '-i',
      '-',
      '-af',
      'volume=' + lift,
      '-c:a',
      'aac',
      '-b:a',
      '112k',
      '-metadata',
      'album=' + album,
      '-metadata',
      'artist=Splitstone',
      '-metadata',
      'title=' + title,
      '-metadata',
      'track=' + track + '/' + order.length,
      '-movflags',
      '+faststart',
      dir + '/' + path,
    ],
    { input: Buffer.from(audio.buffer) },
  )
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(result.stderr.toString())
  playlist.push('#EXTINF:' + Math.round(seconds) + ',' + title + '\n' + path)
}
await writeFile(dir + '/Splitstone.m3u8', '#EXTM3U\n' + playlist.join('\n') + '\n')
