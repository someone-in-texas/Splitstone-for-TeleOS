import { ABC, arrows, move, match, reflected, solve, type Plan, type State } from './machines.ts'
import { sets, plans, families, planId } from './plans.ts'
import { card, compact, rewind, finish, playHistory, type Album, type Card } from './album.ts'
import { K, type Input } from '../input.ts'
import { move as axis, horizontal, vertical, moveGrid } from '../ui/panels.ts'
import { four, wrap } from '../util.ts'
import type { App } from '../app.ts'

export const neighbors = (p: Plan, s: State) =>
  p.kind === 'train' ? p.stops.map((_, i) => i).filter((i) => move(p, s, i)) : []
export function describe(p: Plan, s: State, a: number) {
  switch (p.kind) {
    case 'locks':
      return a < 3
        ? 'Fill ' + ABC[a]
        : a < 6
          ? 'Pour ' + ABC[a - 3] + ' → ' + ABC[(a + 1) % 3]
          : 'Empty ' + ABC[a - 6]
    case 'organ':
      return 'Lift ' + ABC[Math.floor(a / p.pegs)] + ' → ' + ABC[a % p.pegs]
    case 'copies':
      return 'Left stamp ' + arrows[a] + '    Right stamp ' + arrows[reflected(p, a)]
    case 'loom':
      return a < p.wide ? 'Column ' + ABC[a] + ' ↓' : 'Row ' + (a - p.wide + 1) + ' →'
    case 'train':
      return 'Ride ' + ABC[s[0]] + ' → ' + ABC[a]
    case 'cases':
      return 'Case ' + ABC[a >> 1] + '  ' + (p.blocks[a >> 1][0] ? (a % 2 ? '↓' : '↑') : a % 2 ? '→' : '←')
  }
}
type Moment = { before: State; after: State; command: number; start: number; seat: number }
type Page = 'book' | 'play' | 'pause' | 'won' | 'restart'
export class Table {
  mode: Page = 'book'
  family = 0
  index = 0
  album: Album = { version: 1, selected: '', cards: {} }
  active: Card = card()
  s: State = []
  before?: Moment
  row = 0
  cursor = four(() => 0)
  hold = four(() => -1)
  captain = 0
  message = ''
  hint = -1
  result?: ReturnType<typeof finish>
  get plan() {
    return sets[this.family][this.index]
  }
  get n() {
    return this.active.history.length + this.active.older
  }
  get done() {
    return Object.values(this.album.cards).filter((c) => c.best).length
  }
  get stars() {
    return plans.filter((p) => this.album.cards[planId(p)]?.clean === p.par).length
  }
  get stamp() {
    return planId(this.plan)
  }
  open(a: App) {
    if (!a.journey?.f.finished) return
    this.album = a.journey.f.club
    const i = plans.findIndex((p) => planId(p) === this.album.selected)
    this.family = Math.floor(i / 8)
    this.index = i % 8
    a.cue = 'camp'
    this.mode = 'book'
    a.enter('club')
  }
  private newHands() {
    const p = this.plan
    this.hold.fill(-1)
    const start = p.kind === 'train' ? neighbors(p, this.s)[0] : p.kind === 'copies' ? 1 : 0
    this.cursor.fill(start)
  }
  start(a: App) {
    const p = this.plan
    this.album.selected = this.stamp
    this.active = this.album.cards[this.stamp] ??= card()
    this.s = playHistory(p, this.active.history)!
    this.mode = 'play'
    this.hint = -1
    this.message = ''
    this.before = undefined
    this.captain = a.crew.first
    this.newHands()
    a.cue = (['river', 'basalt', 'office', 'freight', 'night', 'gallery'] as const)[this.family]
    a.save()
    a.gated = true
    a.ui('select')
  }
  private book(a: App) {
    this.mode = 'book'
    a.cue = 'camp'
    a.gated = true
    a.save()
    a.ui('back')
  }
  pause() {
    if (this.mode === 'play') {
      this.mode = 'pause'
      this.row = 0
    }
  }
  choices(a: App) {
    return [
      'Continue',
      ...(a.opt.hints ? ['Show a move'] : []),
      'Restart plan',
      'Players',
      'Controls and options',
      'Plan book',
      'Back to camp',
    ]
  }
  private info(a: App, text: string) {
    this.message = text
    a.ui('no')
  }
  private guide(a: App, seat: number) {
    const p = this.plan,
      c = this.active
    if (!a.opt.hints) {
      this.info(a, 'Turn on hints in Options to ask Pip.')
      return
    }
    const help = solve(p, this.s)?.[0]
    this.hold.fill(-1)
    if (help === undefined) {
      this.info(a, 'No route from here. Undo a move and ask again.')
      return
    }
    this.hint = help
    this.captain = seat
    this.cursor[seat] = p.kind === 'organ' ? Math.floor(help / p.pegs) : p.kind === 'cases' ? help >> 1 : help
    c.guided = true
    this.message = 'Pip suggests    ' + describe(p, this.s, help)
    a.ui('chime')
    a.save()
  }
  private undo(a: App, seat: number) {
    const c = this.active,
      last = c.history.pop()
    if (last === undefined) {
      this.info(a, c.older ? 'At the oldest saved move. Menu to restart.' : 'At the start of the plan.')
      return
    }
    c.redo.push(last)
    const was = this.s
    this.s = playHistory(this.plan, c.history)!
    this.before = { before: was, after: this.s, command: last, start: a.frames, seat }
    this.newHands()
    this.hint = -1
    this.message = ''
    a.ui('back')
    a.save()
  }
  private play(a: App, seat: number, cmd: number, redo = false) {
    const p = this.plan,
      c = this.active,
      next = move(p, this.s, cmd)
    if (!next) {
      const why =
        p.kind === 'organ'
          ? 'Only smaller slabs fit on top.'
          : p.kind === 'cases'
            ? 'That side is blocked.'
            : p.kind === 'locks'
              ? 'No water will move.'
              : p.kind === 'copies'
                ? 'Both stamps are stopped.'
                : 'Try another lever.'
      this.info(a, why)
      return
    }
    if (!redo) c.redo.length = 0
    compact(p, c)
    c.history.push(cmd)
    this.before = { before: this.s, after: next, start: a.frames, command: cmd, seat }
    this.s = next
    if (p.kind === 'train') this.cursor.fill(neighbors(p, next)[0])
    if (p.kind === 'organ') {
      this.hold.fill(-1)
      this.cursor[seat] = cmd % p.pegs
    }
    this.message = ''
    this.hint = -1
    this.captain = seat
    a.ui((['splash', 'thump', 'job', 'tink', 'bell', 'roll'] as const)[this.family])
    if (match(this.s, p.goal)) {
      this.result = finish(c)
      this.mode = 'won'
      a.ui('clear')
      a.gated = true
    }
    a.save()
  }
  private turn(a: App, seat: number, f: Input) {
    const p = this.plan,
      k = f.press,
      x = horizontal(f),
      y = vertical(f),
      d = axis(f)
    const prev = this.cursor[seat],
      grab = this.hold[seat]
    this.captain = seat
    if (k & K.b) {
      if (grab >= 0) {
        this.hold[seat] = -1
        this.message = ''
        a.ui('back')
      } else this.book(a)
      return true
    }
    if (k & K.hit) {
      this.undo(a, seat)
      return true
    }
    if (k & K.roll) {
      const cmd = this.active.redo.pop()
      if (cmd !== undefined) this.play(a, seat, cmd, true)
      else this.info(a, 'No more moves to redo.')
      return true
    }
    if (k & K.ping) {
      this.guide(a, seat)
      return true
    }
    if (d) {
      this.message = ''
      this.hint = -1
      switch (p.kind) {
        case 'locks':
          this.cursor[seat] = moveGrid(prev, f, 3, 3)
          break
        case 'organ':
          this.cursor[seat] = wrap(prev + d, p.pegs)
          break
        case 'copies':
          this.cursor[seat] = y ? (y < 0 ? 0 : 2) : x < 0 ? 3 : 1
          break
        case 'loom':
          this.cursor[seat] = x
            ? prev >= p.wide
              ? x > 0
                ? 0
                : p.wide - 1
              : wrap(prev + x, p.wide)
            : p.wide + (prev < p.wide ? (y > 0 ? 0 : 2) : wrap(prev - p.wide + y, 3))
          break
        case 'train': {
          const options = neighbors(p, this.s)
          this.cursor[seat] = options[wrap(options.indexOf(prev) + d, options.length)]
          break
        }
        case 'cases':
          if (grab >= 0) {
            const dir = p.blocks[grab][0] ? y : x
            if (dir) this.play(a, seat, grab * 2 + Number(dir > 0))
            else
              this.info(a, p.blocks[grab][0] ? 'Move this case up or down.' : 'Move this case left or right.')
            return true
          }
          this.cursor[seat] = wrap(prev + d, p.blocks.length)
          break
      }
      a.ui('move')
    }
    if (!(k & K.a)) return false
    const pos = this.cursor[seat]
    if (p.kind === 'cases') {
      this.hold[seat] = grab >= 0 ? -1 : pos
      if (this.hint < 0) this.message = ''
      a.ui('select')
    } else if (p.kind === 'organ') {
      if (grab === pos) {
        this.hold[seat] = -1
        this.message = ''
        a.ui('back')
      } else if (grab < 0) {
        if (!this.s.includes(pos)) {
          this.info(a, 'Choose a post with slabs.')
          return true
        }
        this.hold[seat] = pos
        if (this.hint >= 0 && Math.floor(this.hint / p.pegs) === pos) this.cursor[seat] = this.hint % p.pegs
        a.ui('job')
      } else this.play(a, seat, grab * p.pegs + pos)
    } else this.play(a, seat, pos)
    return true
  }
  handle(a: App, pads: Input[], seat: number) {
    const f = pads[seat],
      k = f.press,
      m = axis(f),
      x = horizontal(f),
      y = vertical(f)
    if (!a.crew.people.includes(this.captain)) this.captain = a.crew.first
    if (this.mode === 'book') {
      if (k & K.b) {
        a.camp.open(a)
        a.ui('back')
        return
      }
      if (k & K.menu) {
        a.settings.open(a, 'club', 4)
        return
      }
      if (x || k & (K.prev | K.next)) {
        this.family = wrap(this.family + (x || (k & K.next ? 1 : -1)), families.length)
        this.index = Math.max(
          0,
          sets[this.family].findIndex((p) => !this.album.cards[planId(p)]?.best),
        )
        a.ui('move')
      }
      if (y) {
        this.index = wrap(this.index + y, 8)
        a.ui('move')
      }
      if (k & K.a) this.start(a)
      return
    }
    if (this.mode === 'won') {
      if (k & K.b) {
        this.book(a)
        return
      }
      if (k & K.a) {
        this.index = (this.index + 1) % 8
        if (!this.index) this.family = wrap(this.family + 1, 6)
        this.start(a)
      } else if (k & K.hit) this.start(a)
      return
    }
    if (this.mode === 'restart') {
      if (m && !(k & K.b)) {
        this.row = 1 - this.row
        a.ui('move')
        return
      }
      if (k & (K.b | K.a)) {
        if (!(k & K.b) && this.row) {
          rewind(this.active)
          this.start(a)
        } else {
          this.mode = 'play'
          a.ui('back')
        }
        this.row = 0
      }
      return
    }
    if (this.mode === 'pause') {
      if (k & (K.menu | K.b)) {
        this.mode = 'play'
        return
      }
      const list = this.choices(a)
      this.row = Math.min(this.row, list.length - 1)
      if (m) {
        this.row = wrap(this.row + m, list.length)
        a.ui('move')
        return
      }
      if (k & K.a)
        switch (list[this.row]) {
          case 'Continue':
            this.mode = 'play'
            break
          case 'Show a move':
            this.mode = 'play'
            this.guide(a, seat)
            break
          case 'Restart plan':
            this.mode = 'restart'
            this.row = 0
            break
          case 'Plan book':
            this.book(a)
            break
          case 'Back to camp':
            a.camp.open(a)
            a.ui('back')
            break
          case 'Players':
            a.settings.open(a, 'club', 4)
            break
          case 'Controls and options':
            a.settings.open(a, 'club')
            break
        }
      return
    }
    if (a.crew.people.some((i) => pads[i].press & K.menu)) {
      this.pause()
      a.ui('back')
      return
    }
    if (a.journey) a.journey.f.ticks++
    // Everyone can point independently. Resolve at most one change to the
    // common machine per tick, beginning after the last person who acted.
    const first = (this.captain + 1) % 4
    for (let n = 0; n < 4; n++) {
      const i = (n + first) % 4
      if (a.crew.seats[i] >= 0 && pads[i].press && this.turn(a, i, pads[i])) break
    }
  }
}
