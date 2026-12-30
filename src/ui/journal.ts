import { Ink, MINT } from '../art/ink.ts'
import { block, fit } from '../art/type.ts'
import { book, sepia, sketch } from '../art/notebook.ts'
import { K, type Input } from '../input.ts'
import { chapters, findRoom } from '../play/levels.ts'
import { heading, footer, move } from './panels.ts'
import { pad, wrap } from '../util.ts'
import type { App } from '../app.ts'
import type { Journey } from '../saves.ts'
export const notes = [
  {
    title: 'The wet line',
    id: 'river.mill',
    clue: 'Watch the wall beside the floating bridge. What does the water leave behind?',
    action: 'Move piston',
    sound: 'splash',
    body: 'The piston pushes water into the lower chamber. The floating bridge rises with the water. After the piston springs back, the wet line on the wall shows us how high the lake reached.',
  },
  {
    title: 'Corner count',
    id: 'pipes.quarry',
    clue: 'Look down at the tops of the stone columns. Do they all have the same number of corners?',
    action: 'Count corners',
    sound: 'thump',
    body: 'Lava shrinks as it cools. Cracks meet and spread into the rock, leaving a forest of stone columns. Count the corners on top. Plenty have six. The next one over has five.',
  },
  {
    title: 'One ink spot',
    id: 'invoice.double',
    clue: 'Find the clerk’s ink spot. Keep one eye on the paper while you turn the crystal.',
    action: 'Turn',
    sound: 'tink',
    body: 'Clear calcite can split light into two rays. In our window, one image of the ink stays still. The other moves when we turn the crystal. Slide it aside to see the single dot on the paper.',
  },
  {
    title: 'Carbon twins',
    id: 'carbon.soot',
    clue: 'Two stones, one motor. Try both samples and listen for the one that starts it.',
    action: 'Swap sample',
    sound: 'spark',
    body: 'Diamond and graphite are both carbon. In graphite, some electrons can move along sheets of atoms. In diamond they are tied up in bonds. Our pencil mark carried the signal that started the motor.',
  },
  {
    title: 'A traveling tap',
    id: 'night.echo',
    clue: 'Tap a rail and listen at the far end. What travels all that way?',
    action: 'Knock',
    sound: 'job',
    body: 'Tap the rail. Its atoms vibrate and set their neighbors moving. The vibration can travel a long way while each atom stays close to home. We drew the wave in slow motion.',
  },
  {
    title: 'The fifth note',
    id: 'gallery.sorter',
    clue: 'Listen to the cases in the gallery. Who answers after all four have rung?',
    action: 'Next note',
    sound: 'call',
    body: 'A resonator responds most strongly near one of its natural frequencies. Each of the four cases rang to a different note. Pip answered with a high D, one octave above our first tap.',
  },
  {
    title: 'A hidden stream',
    id: 'karst.rafts',
    clue: 'Follow the water under the hill. Where might a lost tuning fork come back to the surface?',
    action: 'Trace stream',
    sound: 'splash',
    body: 'Mildly acidic water can dissolve limestone. Over time, cracks widen into caves. Trace a stream through the rock. Where it flows back out onto the surface, we have a spring.',
  },
  {
    title: 'The backward F',
    id: 'post.address',
    clue: 'Compare a stamp with its print. A letter with a long arm makes a good test.',
    action: 'Print',
    sound: 'thump',
    body: 'An inked block prints a mirror image when we lay it face down. Purl carved a backward F to print a forward F. Turn the block and see which way the print turns.',
  },
  {
    title: 'Round the bend',
    id: 'spring.moss',
    clue: 'Look for a sharp corner on a river pebble. Where did all the missing chips go?',
    action: 'Tumble',
    sound: 'roll',
    body: 'Weathering breaks rocks into pieces. Erosion carries them away. As pebbles bump into each other in a stream, chips break off. This wear, called abrasion, can round sharp corners.',
  },
] as const

export function discovered(f: Journey, index: number) {
  const note = notes[index]
  if (index === 3) return f.flags.includes('found.conductor')
  if (index === 5) return f.flags.includes('found.pip')
  return f.cleared.includes(note.id)
}
export class Journal {
  page = 0
  step = 0
  alternate = false
  since = 0
  open(page = 0) {
    this.page = page
    this.step = 0
    this.alternate = false
    this.since = 0
  }
  handle(a: App, f: Input) {
    const n = move(f)
    if (n) {
      this.open(wrap(this.page + n, notes.length))
      return
    }
    if (!discovered(a.journey!.f, this.page)) return
    if ((this.page === 2 || this.page === 7) && f.press & K.hit) {
      this.alternate = !this.alternate
      a.ui('select')
      return
    }
    if (!(f.press & K.a)) return
    const note = notes[this.page]
    this.since = a.frames
    this.step = this.page === 5 ? (this.step % 5) + 1 : this.step + 1
    if (this.page === 2) this.alternate = false
    if (this.page === 5) a.audio.push({ sound: 'call', note: this.step - 1, rock: this.step - 1, pulse: 0 })
    else a.ui(note.sound)
  }
  draw(d: Ink, a: App) {
    const f = a.journey!.f,
      n = this.page,
      note = notes[n],
      got = discovered(f, n)
    const stage = chapters[n],
      id = n === 3 && f.route === 'diamond' ? 'carbon.prism' : note.id
    const room = findRoom(id)!
    const still = a.opt.reduceMotion || a.opt.reduceFlashes
    heading(d, 'Field notes    /    ' + pad(n + 1) + ' of ' + pad(notes.length), stage, MINT)
    book(d)
    sketch(
      d,
      f,
      {
        page: n,
        t: still ? 0 : a.frames,
        step: this.step,
        age: a.frames - this.since,
        alternate: this.alternate,
        still,
      },
      got,
    )
    fit(d, got ? room.name : 'Unexplored', 178, 250, 231, sepia, 1.5, 'center')
    fit(d, got ? note.title : 'Page reserved', 464, 85, 219, sepia, 2, 'center')
    d.r(357, 107, 214, 2, '#b48459')
    const clue = f.reached.includes(id)
      ? 'Complete ' + room.name + ' to finish this sketch.'
      : 'Stage ' + (n + 1) + '   •   ' + note.clue
    block(d, got ? note.body : clue, 357, 124, 213, sepia, 1.5, 'left', 11.35)
    const cap = got ? f.name.toUpperCase() + '   /   ' + pad(n + 1) : 'IN THE FIELD'
    fit(d, cap, 357, 256, 178, '#865042', 1)
    footer(
      d,
      a.key(
        '← → Browse' +
          (got ? '     {a} ' + note.action : '') +
          (got && n === 2 ? '     {hit} Slide' : '') +
          (got && n === 7 ? '     {hit} Turn block' : '') +
          '     {b} Camp',
      ),
    )
  }
}
