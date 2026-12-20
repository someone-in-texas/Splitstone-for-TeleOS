import { letters, letterStages } from './letters.ts'
import type { SceneId } from './story.ts'
import { branches } from './junction.ts'
export const chapters = [
  'The Gravel Bar',
  'The Organ Pipes',
  'The Double Invoice',
  'The Carbon Line',
  'Night Shift',
  'The Private Collection',
  ...letterStages,
]
export const chapterID = 'fifth-note'
export type Scene =
  | 'river'
  | 'basalt'
  | 'office'
  | 'graphite'
  | 'diamond'
  | 'mine'
  | 'night'
  | 'gallery'
  | 'home'
  | 'karst'
  | 'post'
  | 'spring'
export type Kind =
  | 'catch'
  | 'water'
  | 'ride'
  | 'rail'
  | 'lens'
  | 'trail'
  | 'send'
  | 'pipes'
  | 'fight'
  | 'cart'
  | 'signals'
  | 'echo'
  | 'cases'
  | 'shutters'
  | 'sorter'
  | 'homeward'
  | 'encore'
  | 'ledger'
  | 'balance'
  | 'fork'
  | 'circuit'
  | 'delivery'
  | 'basalt'
  | 'radio'
  | 'spillway'
  | 'flood'
  | 'current'
  | 'proof'
  | 'rain'
  | 'parade'
type Drop = [number, number, number?]
export type RoomDef = {
  id: string
  stage: number
  kind: Kind
  name: string
  scene: Scene
  length: number
  lanes: number
  next: string
  goal: string
  hints: string[]
  subtitle?: string[]
  bar?: Drop
  amber?: Drop[]
  intro?: SceneId
  outro?: SceneId
  elite?: boolean
}
export const rooms: RoomDef[] = [
  {
    id: 'river.catch',
    stage: 1,
    kind: 'catch',
    name: 'A game of catch',
    scene: 'river',
    length: 840,
    lanes: 1,
    next: 'river.skips',
    goal: 'Meet Pip by the river',
    hints: [
      'Move right to the golden stone.',
      'Run into the seedpod. Jump or strike to bat it back.',
      'Tap the riverbed near Pip with {b}, then look for the tag.',
    ],
    amber: [
      [460, 118],
      [529, 133],
      [653, 91],
      [709, 115],
    ],
  },
  {
    id: 'river.skips',
    stage: 1,
    kind: 'trail',
    name: 'Skipping School',
    scene: 'river',
    length: 1210,
    lanes: 1,
    next: 'river.mill',
    goal: 'Tuck and roll under both roots',
    hints: [
      'The train left a trail of amber.',
      'Move right and hold {roll} under the roots.',
      'For the tune, take the two little shelves above the reeds. Hold {a} for a high jump.',
    ],
    amber: [
      [288, 130],
      [346, 120],
      [481, 81],
      [620, 111],
      [712, 75],
      [832, 98],
      [1039, 66],
    ],
    bar: [788, 29],
  },
  {
    id: 'river.mill',
    stage: 1,
    kind: 'water',
    name: 'High Water',
    scene: 'river',
    length: 522,
    lanes: 2,
    next: 'river.sluice',
    goal: 'Turn the broken wheel',
    hints: [
      'Try landing on the brass piston. Watch the wet mark below.',
      'The ratchet can hold a rock in place. Try {b} on the piston.',
      'Brace above. Use {next} to switch, cross the bridge below and pull the pin.',
    ],
    amber: [
      [154, 86],
      [286, 96],
      [205, 113, 1],
      [292, 87, 1],
    ],
  },
  {
    id: 'river.sluice',
    stage: 1,
    kind: 'send',
    name: 'The long way down',
    scene: 'river',
    length: 532,
    lanes: 2,
    next: 'river.wagon',
    subtitle: ['Seed chute', 'Millstones'],
    goal: 'Get two seedpods to the ducks',
    hints: [
      'The brass spout changes where the seedpod falls below.',
      'Check which nest has an open beak. Set its shape at the spout.',
      'Send with {a}. Catch it downstairs and take it to the duck with the same symbol.',
    ],
    intro: 'intro.river.sluice',
  },
  {
    id: 'river.wagon',
    stage: 1,
    kind: 'ride',
    name: 'Last wagon',
    scene: 'river',
    length: 920,
    lanes: 1,
    next: 'pipes.quarry',
    goal: 'Catch the last freight wagon',
    hints: [
      'Roll downhill to pick up speed.',
      'Jump when the wheels hit the stripes.',
      'Stay to the right and take the wagon with {b}.',
    ],
    amber: [
      [240, 123],
      [345, 141],
      [470, 95],
      [557, 117],
      [680, 84],
      [755, 93],
    ],
  },
  {
    id: 'pipes.quarry',
    stage: 2,
    kind: 'trail',
    name: 'The first seams',
    scene: 'basalt',
    length: 1348,
    lanes: 1,
    next: 'pipes.lift',
    goal: 'Find the surveyor’s tuning fork',
    hints: [
      'Hold jump to soar. Let go for a little hop.',
      'Use the amber trail as a guide.',
      'Look for the fork on the top shelf over the last crossing.',
    ],
    intro: 'intro.pipes.quarry',
    amber: [
      [226, 78],
      [341, 76],
      [466, 54],
      [649, 75],
      [746, 52],
      [906, 98],
      [1124, 86],
    ],
  },
  {
    id: 'pipes.lift',
    stage: 2,
    kind: 'pipes',
    name: 'The organ grinder',
    scene: 'basalt',
    length: 508,
    lanes: 2,
    next: 'pipes.beetle',
    subtitle: ['Key bed', 'Lift shaft'],
    goal: 'Pound each key to build a staircase',
    hints: [
      'Look at the cuts on the pillars. The same cuts appear below.',
      'Jump over each brass key and press {hit} to pound it.',
      'Play all three keys, then take the stairs below to the handwheel.',
    ],
  },
  {
    id: 'pipes.beetle',
    stage: 2,
    kind: 'fight',
    name: 'Wind-up call',
    scene: 'basalt',
    length: 576,
    lanes: 1,
    next: 'pipes.hollow',
    goal: 'Deflect the survey beetle',
    hints: [
      'The beetle winds its spring before a charge.',
      'Stand in its path. Strike as the beetle gets close.',
      'Knock it toward the cracked wall twice.',
    ],
  },
  {
    id: 'pipes.hollow',
    stage: 2,
    kind: 'pipes',
    name: 'A hollow sound',
    scene: 'basalt',
    length: 524,
    lanes: 2,
    next: 'pipes.reeds',
    subtitle: ['Echo keys', 'Fracture wall'],
    goal: 'Follow the cuts on the shaft wall',
    hints: [
      'Only the hollow column plays the next note.',
      'Read the lit fracture downstairs. Pin it with {ping}.',
      'Pound the matching symbol upstairs. The lower wall shows the next one.',
    ],
    amber: [
      [196, 77],
      [262, 70],
      [335, 86],
      [471, 45, 1],
    ],
    bar: [322, 29, 1],
  },
  {
    id: 'pipes.reeds',
    stage: 2,
    kind: 'pipes',
    name: 'Two organists',
    scene: 'basalt',
    length: 536,
    lanes: 2,
    next: 'pipes.gantry',
    subtitle: ['Bellows', 'Reeds'],
    goal: 'Play the answering pipes',
    hints: [
      'Each shaft shows the other player’s next note.',
      'Watch the arrow. The active bank alternates.',
      'Read the symbol across the gap, then pound that key in the active shaft.',
    ],
  },
  {
    id: 'pipes.gantry',
    stage: 2,
    kind: 'fight',
    name: 'Gantry patrol',
    scene: 'basalt',
    length: 644,
    lanes: 1,
    next: 'invoice.press',
    goal: 'Bounce onto the survey drone',
    hints: [
      'A braced rock makes a good ramp.',
      'Interact at the ramp marker. Switch rocks and roll into your teammate.',
      'The ramp launches you high. Strike the drone or pound it from above.',
    ],
  },
  {
    id: 'invoice.press',
    stage: 3,
    kind: 'fight',
    name: 'The rubber stamp',
    scene: 'office',
    length: 640,
    lanes: 1,
    next: 'invoice.convey',
    goal: 'Roll under each stamp',
    hints: [
      'Watch the shadow before the stamp falls.',
      'Roll all the way under the stamp to loosen its spring.',
      'Strike the exposed coil to the right. It stays open for you.',
    ],
    intro: 'intro.invoice.press',
  },
  {
    id: 'invoice.convey',
    stage: 3,
    kind: 'send',
    name: 'Labels in the post',
    scene: 'office',
    length: 549,
    lanes: 2,
    next: 'invoice.double',
    subtitle: ['Mail tube', 'Conveyor'],
    goal: 'Restore three labels',
    hints: [
      'A missing label lights up below.',
      'Set its symbol at the mail tube. Send with {a}.',
      'Catch it downstairs and deliver with {b}. Use {hit} to return an incorrect parcel.',
    ],
    amber: [
      [123, 79],
      [191, 101],
      [243, 77, 1],
      [354, 84, 1],
    ],
  },
  {
    id: 'invoice.double',
    stage: 3,
    kind: 'lens',
    name: 'The Double Invoice',
    scene: 'office',
    length: 435,
    lanes: 2,
    next: 'invoice.copies',
    goal: 'Find the true shipment',
    hints: [
      'Turn the calcite upstairs. Watch both dots.',
      'Slide the lens with {roll}. The real dot stays put.',
      'Stamp the fixed dot downstairs. Rotate the moving one onto the star and read the arrow.',
    ],
  },
  {
    id: 'invoice.copies',
    stage: 3,
    kind: 'ledger',
    name: 'Counterfeit carbon',
    scene: 'office',
    length: 407,
    lanes: 2,
    next: 'invoice.scales',
    subtitle: ['Twin windows', 'Mail bins'],
    goal: 'Reject both forged labels',
    hints: [
      'Rotate both windows. Watch which two ink spots stay put.',
      'The missing crate has a pair of stamps. Compare their fixed positions to the bins.',
      'Stand at the matching pair downstairs and use {b}. Do this for both crates.',
    ],
    intro: 'intro.invoice.copies',
  },
  {
    id: 'invoice.scales',
    stage: 3,
    kind: 'balance',
    name: 'A ton of feathers',
    scene: 'office',
    length: 430,
    lanes: 2,
    next: 'invoice.archive',
    subtitle: ['Scale A', 'Scale B'],
    goal: 'Balance the two freight scales',
    hints: [
      'Each parcel has a weight. Read both scales.',
      'Interact beside a parcel to pass it to the other scale.',
      'Make both totals equal. A big parcel can balance several small ones.',
    ],
  },
  {
    id: 'invoice.archive',
    stage: 3,
    kind: 'trail',
    name: 'The passenger list',
    scene: 'office',
    length: 1256,
    lanes: 1,
    next: 'carbon.fork',
    goal: 'Recover Pip’s copy',
    hints: [
      'Climb the shelves over the conveyor.',
      'Look for a loose page near the far lamp.',
      'Take the passenger list on the second shelf with {b}.',
    ],
    amber: [
      [258, 99],
      [349, 75],
      [446, 34],
      [709, 77],
      [944, 113],
      [1162, 93],
    ],
    bar: [454, 27],
  },
  {
    id: 'carbon.fork',
    stage: 4,
    kind: 'fork',
    name: 'Two kinds of carbon',
    scene: 'mine',
    length: 497,
    lanes: 1,
    next: 'carbon.soot',
    goal: 'Choose a route together',
    hints: [
      'The black arch goes to the graphite workshop.',
      'The blue arch leads to the diamond line.',
      'Interact at a door, then confirm to travel. Replay from camp to explore the other path.',
    ],
  },
  {
    id: 'carbon.soot',
    stage: 4,
    kind: 'circuit',
    name: 'A penny for a pencil',
    scene: 'graphite',
    length: 398,
    lanes: 2,
    next: 'carbon.dies',
    subtitle: ['Workbench', 'Motor room'],
    goal: 'Complete a signal circuit',
    hints: [
      'Test a diamond and graphite at the workbench.',
      'After the relay clicks, follow the diagram downstairs with a graphite trace.',
      'Draw the line on the upper board. Then switch to the motor room and use its lever.',
    ],
    intro: 'intro.carbon.soot',
  },
  {
    id: 'carbon.dies',
    stage: 4,
    kind: 'fight',
    name: 'Pressing business',
    scene: 'graphite',
    length: 682,
    lanes: 1,
    next: 'carbon.print',
    goal: 'Pound both springs',
    hints: [
      'Start a roll before the first press.',
      'The graphite press needs a hit from above. Watch which side the spring pops out on.',
      'Roll under each die. Jump and pound with {hit} on the right spring, then the left one.',
    ],
  },
  {
    id: 'carbon.print',
    stage: 4,
    kind: 'trail',
    name: 'A perfect impression',
    scene: 'graphite',
    length: 1290,
    lanes: 1,
    next: 'carbon.interchange',
    goal: 'Take Nell’s conductive rubbing',
    hints: [
      'If you meet an ink roller, tuck and roll under it. The coat of ink will stay on.',
      'For the tune, climb from the lower shelf. The same trick works at the last high shelf.',
      'Read the sheet with {b}. The rubbing makes a shortcut in the gallery.',
    ],
    amber: [
      [271, 101],
      [434, 42],
      [704, 69],
      [866, 104],
    ],
    bar: [454, 27],
  },
  {
    id: 'carbon.prism',
    stage: 4,
    kind: 'circuit',
    name: 'The sorting floor',
    scene: 'diamond',
    length: 398,
    lanes: 2,
    next: 'carbon.facets',
    subtitle: ['Gem bench', 'Chute motor'],
    goal: 'Test both carbon samples',
    hints: [
      'Try both materials with the test leads.',
      'Trace the path shown by the gem cutter in the other view.',
      'Once the relay clicks, run the chute motor downstairs.',
    ],
    intro: 'intro.carbon.prism',
  },
  {
    id: 'carbon.facets',
    stage: 4,
    kind: 'ledger',
    name: 'A flaw in the cut',
    scene: 'diamond',
    length: 427,
    lanes: 2,
    next: 'carbon.offcut',
    subtitle: ['Inspection', 'Cut gems'],
    goal: 'Find the mirrored chips',
    hints: [
      'The cutter flips each mark. Look at the arrows under the windows.',
      'Turn the windows or slide them aside with {roll}. Keep the stones in order.',
      'Flip each fixed dot left to right on the first pair, top to bottom on the second.',
    ],
  },
  {
    id: 'carbon.offcut',
    stage: 4,
    kind: 'trail',
    name: 'The return chute',
    scene: 'diamond',
    length: 1290,
    lanes: 1,
    next: 'carbon.interchange',
    goal: 'Take Pella’s chute key',
    hints: [
      'Run right before you jump to clear the gaps in the cutting floor.',
      'Jump back from a higher step for the tune. If you miss the key, climb from the far side.',
      'Take the key with {b} to activate the chute in the gallery.',
    ],
    amber: [
      [271, 101],
      [434, 42],
      [704, 69],
      [866, 104],
    ],
    bar: [454, 27],
  },
  {
    id: 'carbon.interchange',
    stage: 4,
    kind: 'circuit',
    name: 'Live wire',
    scene: 'mine',
    length: 420,
    lanes: 2,
    next: 'carbon.midnight',
    subtitle: ['Freight relay', 'Freight motor'],
    goal: 'Connect every contact',
    hints: [
      'Find a single path through all the bright contacts. Save the gold one for last.',
      'Start with the corners. Backtrack to erase. Pin with {ping} for the next move.',
      'Follow the full blueprint downstairs. Draw with the arrows upstairs, then run the motor below.',
    ],
  },
  {
    id: 'carbon.midnight',
    stage: 4,
    kind: 'rail',
    name: 'The Midnight Local',
    scene: 'mine',
    length: 346,
    lanes: 4,
    next: 'carbon.descent',
    goal: 'Match the rails',
    hints: [
      'Each branch shows the end of its neighbor’s rail.',
      'Look clockwise. B shows how high to send A. Pin a socket with {ping}.',
      'Brace all four. Set each rail to the height shown at the next branch. Use {a} to test.',
    ],
  },
  {
    id: 'carbon.descent',
    stage: 4,
    kind: 'cart',
    name: 'Downhill all the way',
    scene: 'mine',
    length: 2240,
    lanes: 1,
    next: 'night.first',
    goal: 'Jump for the lanterns',
    hints: [
      'Everyone rides one cart. Anyone can jump.',
      'Jump with {a} to take the high line of lanterns.',
      'A lantern is a bonus. Enjoy the ride.',
    ],
  },
  {
    id: 'night.first',
    stage: 5,
    kind: 'signals',
    name: 'Red light, green light',
    scene: 'night',
    length: 351,
    lanes: 4,
    next: 'night.run',
    goal: 'Route the night trains',
    hints: [
      'Each pair has a brake lever and a points lever. Brace both.',
      'Read the illuminated branch on the brake panel. Set it at the points lever.',
      'Release the brake with {a}. A missed signal returns only the last section. Both pairs must arrive.',
    ],
    intro: 'intro.night.first',
  },
  {
    id: 'night.run',
    stage: 5,
    kind: 'cart',
    name: 'The crystal express',
    scene: 'night',
    length: 3890,
    lanes: 1,
    next: 'night.platform',
    goal: 'Clear crates, duck under signs',
    hints: [
      'Crates have up arrows. Low signs have down arrows.',
      'Jump over crates and hold {roll} to duck under the signs.',
      'A knock slows the cart briefly. Follow the lights to the station.',
    ],
  },
  {
    id: 'night.platform',
    stage: 5,
    kind: 'trail',
    name: 'Platform Zero',
    scene: 'night',
    length: 1530,
    lanes: 1,
    next: 'night.echo',
    goal: 'Ring the old departure bell',
    hints: [
      'The quiet platform has a bell at the far end.',
      'Two ledges above the signal lead to the music.',
      'Jump back from the tall plinth to reach the hidden bar.',
    ],
    amber: [
      [273, 79],
      [430, 88],
      [706, 83],
      [905, 35],
      [1041, 104],
      [1278, 72],
      [1398, 108],
    ],
    bar: [804, 22],
  },
  {
    id: 'night.echo',
    stage: 5,
    kind: 'echo',
    name: 'What the rails remember',
    scene: 'night',
    length: 468,
    lanes: 2,
    next: 'night.relief',
    subtitle: ['Near cavern', 'Far cavern'],
    goal: 'Answer the rail echoes',
    hints: [
      'The glowing shards show the whole tune. Use the shapes, not the rhythm.',
      'Strike crystals in the other cavern to play the matching row. The first row starts downstairs.',
      'Read left to right. After a correct row the two caverns trade roles. All previous notes stay lit.',
    ],
  },
  {
    id: 'night.relief',
    stage: 5,
    kind: 'signals',
    name: 'Changing the guard',
    scene: 'night',
    length: 351,
    lanes: 4,
    next: 'night.rooftops',
    goal: 'Trade jobs halfway across',
    hints: [
      'Look for the matching pair number. Brace both jobs.',
      'The brake crew can stop the lantern to give the points crew time.',
      'After arrival the jobs reverse. Set the points where the signals glow, then release the brakes.',
    ],
  },
  {
    id: 'night.rooftops',
    stage: 5,
    kind: 'cart',
    name: 'Catch the survey train',
    scene: 'night',
    length: 5260,
    lanes: 1,
    next: 'gallery.cases',
    goal: 'Catch Venn before sunrise',
    hints: [
      'Jump crates and duck under signs.',
      'Lean right for extra speed, or left to slow down.',
      'Lanterns mark safe jumps. A collision only costs a moment.',
    ],
  },
  {
    id: 'gallery.cases',
    stage: 6,
    kind: 'cases',
    name: 'The Private Collection',
    scene: 'gallery',
    length: 422,
    lanes: 4,
    next: 'gallery.shutters',
    subtitle: ['Case A', 'Case B', 'Case C', 'Case D'],
    goal: 'Escape all four cases',
    hints: [
      'Turn the little calcite window. See which dot stays still.',
      'Turn the lens with {b} to unlatch another case. Pin its fixed mark with {ping}.',
      'Stand by the matching shape in that other case. Strike its panel with {hit}.',
    ],
    intro: 'intro.gallery.cases',
  },
  {
    id: 'gallery.shutters',
    stage: 6,
    kind: 'shutters',
    name: 'A short circuit',
    scene: 'gallery',
    length: 685,
    lanes: 2,
    next: 'gallery.sorter',
    subtitle: ['Upper relay', 'Lower relay'],
    goal: 'Light every contact',
    hints: [
      'Stand over a switch. The dotted outlines show the contacts it will change.',
      'Each switch flips its own light and the ones connected by a short wire. A lit contact can go dark.',
      'Tap one highlighted switch at a time. The gold contact is fixed by a friend.',
    ],
    bar: [494, 29, 1],
    amber: [
      [81, 99],
      [145, 83, 1],
      [298, 78],
      [438, 88],
      [554, 69, 1],
    ],
  },
  {
    id: 'gallery.sorter',
    stage: 6,
    kind: 'sorter',
    name: 'Handle with care',
    scene: 'gallery',
    length: 426,
    lanes: 1,
    next: 'gallery.ride',
    goal: 'Trick the sorting machine',
    hints: [
      'Stand in an unlit ring to attract the claw.',
      'Wait for the red warning, then move away. The claw drops a graphite contact when it misses.',
      'Seat each rock with {b}. Match D A F E to the arrows, or tap {a} when it’s your note.',
    ],
    intro: 'intro.gallery.sorter',
  },
  {
    id: 'gallery.ride',
    stage: 6,
    kind: 'homeward',
    name: 'The long way home',
    scene: 'home',
    length: 426,
    lanes: 1,
    next: 'river.encore',
    goal: 'Take in the view',
    hints: [],
  },
  {
    id: 'river.encore',
    stage: 6,
    kind: 'encore',
    name: 'The fifth note',
    scene: 'home',
    length: 426,
    lanes: 1,
    next: '',
    goal: 'Play for Pip',
    hints: [
      'Listen for the high D.',
      'Use {next} to change rocks. Each member has a different note.',
      'Play with {b} as the light reaches each rock. There is no time limit.',
    ],
  },
  ...letters,
]
export const findRoom = (id: string) => rooms.find((p) => p.id === id)
export const firstRoom = rooms[0].id
export function laneName(s: RoomDef, i: number) {
  if (s.subtitle) return s.subtitle[i]
  if (s.kind === 'signals') return 'Local ' + (i < 2 ? '1' : '2') + ' / ' + 'ABCD'[i]
  if (s.kind === 'delivery') return 'Deck ' + 'ABCD'[i]
  if (s.kind === 'basalt') return 'Ridge ' + 'ABCD'[i]
  if (s.kind === 'radio') return 'Tower ' + 'ABCD'[i]
  if (s.lanes === 1) return s.name
  if (s.kind === 'rail') return 'ABCD'[i] + ' / ' + branches[i]
  if (s.kind === 'lens') return i ? 'Crate room' : 'Shipping office'
  if (s.kind === 'water') return ['Mill race', 'Underground lake'][i]
  return 'Branch ' + 'ABCD'[i]
}
