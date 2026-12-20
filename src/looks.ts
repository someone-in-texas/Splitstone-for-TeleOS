import { four, wrap } from './util.ts'

export const paint = [
  '#60dacb',
  '#ffad58',
  '#ff8293',
  '#a896f2',
  '#d9edf4',
  '#48517b',
  '#70b5ff',
  '#ddd271',
  '#72d27f',
  '#ba735b',
  '#1f2035',
  '#d04968',
  '#7e96ad',
  '#efb9ed',
  '#466db1',
  '#ffefbc',
]
const swatches = [
  'Lagoon',
  'Honey',
  'Melon',
  'Iris',
  'Frost',
  'Slate',
  'Sky',
  'Citrine',
  'Moss',
  'Copper',
  'Pitch',
  'Ruby',
  'Mist',
  'Lilac',
  'Denim',
  'Cream',
]
export const parts = {
  shape: ['Cobble', 'Skipper', 'Basalt', 'Shard', 'Geode', 'Block', 'Boulder', 'Tower'],
  mineral: [
    'Agate',
    'Granite',
    'Obsidian',
    'Malachite',
    'Quartz',
    'Pyrite',
    'Fossil',
    'Druzy',
    'Marble',
    'Sandstone',
    'Lava',
    'Gneiss',
  ],
  base: swatches,
  vein: swatches,
  crystal: swatches,
  eyes: [
    'Bright',
    'Button',
    'Dreamy',
    'Gleam',
    'Curious',
    'Big',
    'Content',
    'Intent',
    'Sleepy',
    'Wink',
    'Stargazer',
    'Round',
  ],
  mouth: ['Smile', 'Tiny', 'Amazed', 'Grin', 'Tooth', 'Cat', 'Crooked', 'Stern', 'Surprised', 'Laugh'],
  brows: ['None', 'Concern', 'Arched', 'Bold', 'Brave', 'Question'],
  cheeks: ['Blush', 'None', 'Freckles', 'Streak', 'Dimples', 'Stars', 'Whiskers'],
  chip: ['None', 'Nick', 'Scar', 'Crackle', 'Crater', 'Slice'],
  extra: ['None', 'Glasses', 'Moustache', 'Shades', 'Beard', 'Monocle', 'Handlebar', 'Readers'],
  outfit: [
    'None',
    'Scarf',
    'Survey vest',
    'Rain slicker',
    'Evening jacket',
    'Sailor',
    'Overalls',
    'Poncho',
    'Cape',
    'Jumper',
    'Pearls',
    'Duster',
    'Flight suit',
    'Waistcoat',
    'Bow tie',
    'Bandana',
  ],
  hat: [
    'None',
    'Headlamp',
    'Mushroom',
    'Alpine',
    'Observatory',
    'Top hat',
    'Beanie',
    'Sprout',
    'Rain hat',
    'Brass crown',
    'Cowboy',
    'Nightcap',
    'Chef',
    'Visor',
    'Sundae',
    'Conductor',
    'Propeller',
    'Earflaps',
    'Beret',
    'Tea cup',
    'Duckling',
    'Pipe organ',
    'Air mail',
    'Local No. 5',
    'Moon moth',
    'Snow globe',
    'Maestro',
    'Dewdrop',
    'Postmaster',
    'Paper boat',
  ],
  accessory: [
    'None',
    'Hiking pack',
    'Brass goggles',
    'Satchel',
    'Wings',
    'Earphones',
    'Rose',
    'Shell',
    'Spyglass',
    'Bow',
    'Leaf',
    'Pencil',
    'Flag',
    'Key',
    'Feather',
  ],
  fabric: swatches,
}
export type Part = keyof typeof parts
export const categories = Object.keys(parts) as Part[]
export type Look = Record<Part, number>
export const pretty: Record<Part, string> = {
  shape: 'Silhouette',
  mineral: 'Material',
  base: 'Stone',
  vein: 'Veins',
  crystal: 'Crystals',
  eyes: 'Eyes',
  mouth: 'Mouth',
  brows: 'Brows',
  cheeks: 'Cheeks',
  chip: 'Weathering',
  extra: 'Details',
  outfit: 'Outfit',
  hat: 'Hat',
  accessory: 'Accessory',
  fabric: 'Fabric',
}
export const names = ['Skim', 'Chip', 'Roo', 'Mica']
export const defaults: Look[] = four((i) => ({
  shape: [0, 5, 3, 6][i],
  mineral: [0, 5, 4, 7][i],
  base: i,
  vein: [6, 7, 13, 14][i],
  crystal: [4, 11, 15, 0][i],
  eyes: [0, 5, 11, 3][i],
  mouth: [0, 3, 5, 4][i],
  brows: [0, 3, 0, 0][i],
  cheeks: [0, 2, 0, 4][i],
  chip: [0, 1, 0, 0][i],
  extra: 0,
  outfit: [1, 2, 14, 4][i],
  hat: [1, 3, 2, 5][i],
  accessory: [1, 11, 0, 14][i],
  fabric: [11, 14, 11, 6][i],
}))
export const sets = [
  'River crew',
  'Star gazers',
  'Trail mix',
  'Gala night',
  'Sugar rush',
  'Cloud nine',
  'Track team',
  'Deep divers',
  'Berry jam',
  'Sun chasers',
]
export function preset(set: number, id: number): Look {
  const l = { ...defaults[id] }
  if (!set) return l
  l.shape = wrap(l.shape + set, 8)
  l.mineral = (id + set * 3) % 12
  l.base = [0, 5, 8, 10, 13, 4, 9, 14, 11, 1][set]
  l.vein = (id + set * 2) % 16
  l.crystal = [0, 6, 1, 7, 2, 6, 1, 0, 13, 15][set]
  l.hat = [0, 4, 3, 5, 14, 16, 15, 1, 2, 8][set]
  l.accessory = [0, 8, 1, 9, 6, 4, 11, 2, 10, 5][set]
  l.outfit = [0, 8, 7, 4, 14, 12, 6, 3, 15, 5][set]
  l.fabric = [0, 3, 9, 5, 11, 6, 14, 0, 11, 1][set]
  return l
}
export function shuffleLook(l: Look, locks: Part[] = [], rand = Math.random) {
  const out = { ...l }
  for (const k of categories) if (!locks.includes(k)) out[k] = Math.floor(rand() * parts[k].length)
  return out
}
export function isLook(o: unknown): o is Look {
  if (!o || typeof o !== 'object' || Array.isArray(o) || Object.keys(o).length !== categories.length)
    return false
  return categories.every((k) => {
    const v = (o as Look)[k]
    return Object.hasOwn(o, k) && Number.isInteger(v) && v >= 0 && v < parts[k].length
  })
}
export const pipLook: Look = {
  ...defaults[2],
  base: 7,
  vein: 1,
  crystal: 15,
  shape: 6,
  hat: 0,
  eyes: 0,
  mouth: 5,
  mineral: 5,
  outfit: 0,
  accessory: 0,
}
