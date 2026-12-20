import { mkdir } from 'node:fs/promises'
import { png } from './canvas.mjs'
import { Ink, NIGHT, IVORY, GOLD } from '../src/art/ink.ts'
import { text } from '../src/art/type.ts'
import { rock } from '../src/art/rock.ts'
import { paint, defaults, preset, parts } from '../src/looks.ts'
import { cover, titleArt } from '../src/art/title.ts'
import { portrait } from '../src/art/cast.ts'
import { defaultParty } from '../src/saves.ts'
import { coreHats } from '../src/collection.ts'
import { guestCard } from './guest-card.mjs'
import { banner } from './banner.mjs'

await mkdir('.work', { recursive: true })
await mkdir('docs', { recursive: true })
const d = new Ink(640, 402)
d.r(0, 0, d.w, d.h, NIGHT)
text(d, 'SPLITSTONE', 16, 15, GOLD, 2)
text(d, 'STONE CUTS    /    WARDROBE    /    MOTION', 622, 19, IVORY, 1, 'right')
paint.forEach((c, i) => d.r(16 + 38 * i, 42, 36, 12, c))
for (let i = 0; i < 20; i++) {
  let l =
    i < 4
      ? defaults[i]
      : {
          ...preset(1 + (i % 9), i % 4),
          hat: i === 4 ? 0 : i === 5 ? 4 : i,
          shape: i % 8,
          mineral: i % 12,
          accessory: i % 15,
          outfit: i % 16,
        }
  d.r(16 + (i % 10) * 61, 64 + Math.floor(i / 10) * 84, 58, 82, '#232345')
  rock(d, l, 45 + (i % 10) * 61, 134 + Math.floor(i / 10) * 84, 0, 'idle', 1, 1.5)
}
const poses = ['idle', 'step', 'run', 'jump', 'fall', 'land', 'brace', 'hit', 'roll', 'cheer']
poses.forEach((pose, i) => {
  for (let j = 0; j < 3; j++) rock(d, defaults[j], 45 + i * 61, 274 + j * 44, 6 * i, pose)
  text(d, pose, 45 + i * 61, 380, IVORY, 1, 'center')
})
png(d, 'docs/sprites.png', 2)

png(cover(), 'cover.png', 4)
png(banner(), 'docs/banner.png', 2)
const screen = new Ink(640, 360)
titleArt(screen, 85)
png(screen, '.work/title.png', 2)

const souvenirCount = parts.hat.length - coreHats
const prizes = new Ink(3 + 75 * souvenirCount, 93)
prizes.r(0, 0, prizes.w, prizes.h, NIGHT)
for (let i = 0; i < souvenirCount; i++) {
  const hero = { ...defaults[i % 4], hat: i + coreHats }
  rock(prizes, hero, 39 + 75 * i, 74, i * 7, 'wave', 1, 1.3)
  text(prizes, parts.hat[hero.hat], 39 + 75 * i, 79, IVORY, 1, 'center')
}
png(prizes, 'docs/souvenirs.png', 2)
const actors = new Ink(544, 197)
actors.r(0, 0, 544, 197, NIGHT)
text(actors, 'THE MOUNTAIN RAILWAY', 17, 12, GOLD, 1.5)
text(actors, 'SPEAKING PARTS', 525, 15, IVORY, 1, 'right')
const cast = [
  'venn',
  'orr',
  'clerk',
  'nell',
  'pella',
  'via',
  'pip',
  'speaker',
  0,
  1,
  2,
  3,
  'tag',
  'scratch',
  'invoice',
  'purl',
]
const labels = [
  'Venn',
  'Orr',
  'Clerk',
  'Nell',
  'Pella',
  'Via',
  'Pip',
  'Rail',
  ...defaultParty().map((p) => p.name),
  'Tag',
  'Scratches',
  'List',
  'Purl',
]
for (const [i, id] of cast.entries()) {
  const x = 17 + (i % 8) * 66,
    y = 38 + Math.floor(i / 8) * 78
  actors.save(x, y)
  portrait(actors, id, defaultParty(), 0)
  actors.end()
  text(actors, labels[i], x + 24, y + 54, IVORY, 1, 'center')
}
png(actors, 'docs/cast.png', 2)

png(guestCard(), 'docs/party-guide.png')
