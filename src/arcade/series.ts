import { K, type Input } from '../input.ts'
import { wrap } from '../util.ts'
import { move, horizontal, vertical } from '../ui/panels.ts'
import { Court, courts } from './moon.ts'
import type { App } from '../app.ts'
import { Roof, lines } from './dash.ts'

// Moonball and Trestle Dash share the court picker, pause menu, roster
// rules and one-button retry. All scoring and physics stay in each game.
abstract class Series<T extends Court | Roof> {
  protected abstract create(a: App, seed: number): T
  game: 'dash' | 'moon'
  constructor(game: 'dash' | 'moon') {
    this.game = game
  }
  get dash() {
    return this.game === 'dash'
  }
  get count() {
    return this.dash ? lines.length : courts.length
  }
  mode: 'choose' | 'rally' | 'pause' | 'results' = 'choose'
  index = 0
  row = 0
  countdown = 0
  clock = 0
  page = 0
  court?: T
  guest = false
  get choices() {
    const select = this.dash ? 'Choose route' : 'Choose court'
    return [
      'Resume',
      'Finish round',
      this.dash ? 'Same train' : 'Same serve',
      'Players',
      'Controls and options',
      ...(this.guest ? [] : [select]),
      'Arcade lobby',
    ]
  }
  open(a: App) {
    a.enter(this.game)
    this.guest = false
    this.mode = 'choose'
    this.page = this.clock = 0
    a.cue = 'arcade'
  }
  start(a: App, rematch = false) {
    this.guest = !!a.hub.night.guest
    const seed = this.guest
      ? a.hub.seed
      : rematch && this.court
        ? this.court.seed
        : Math.floor(Math.random() * 60000)
    this.countdown = 0
    this.court = this.create(a, seed)
    a.enter(this.game)
    this.mode = 'rally'
    a.cue = this.game
    a.musicRevision++
    a.ui('select')
  }
  pause() {
    if (this.mode === 'rally') {
      this.mode = 'pause'
      this.row = 0
    }
  }
  private resume(a: App) {
    this.mode = 'rally'
    this.countdown = this.dash && !a.hub.practice ? 72 : 0
    a.gated = true
  }
  changed() {
    if (this.court && ['rally', 'pause'].includes(this.mode)) this.court.changed = true
  }
  private finish(a: App) {
    const m = this.court!
    m.finish = true
    if (m instanceof Roof) m.bank(a.hub.book.dash)
    else m.bank(a.hub.book.moon)
    a.hub.book.played++
    a.persistArcade()
    a.ui('medal', m.medal)
    this.mode = 'results'
    this.clock = 0
    a.gated = true
    if (this.guest) a.hub.guestFinished(a, m)
  }
  handle(a: App, pads: Input[], seat: number) {
    const f = pads[seat],
      d = move(f),
      k = f.press
    this.clock++
    if (this.mode === 'choose') {
      if (k & K.b) {
        a.hub.change(a, 'lobby')
        a.ui('back')
        return
      }
      if (k & K.menu) {
        a.settings.open(a, this.game, 4)
        return
      }
      const y = vertical(f),
        x = horizontal(f)
      if (y) {
        this.index = wrap(this.index + y, this.count)
        this.page = 0
        a.ui('move')
        return
      }
      if (x) {
        this.page = wrap(this.page + x, 3)
        a.ui('move')
        return
      }
      if (k & K.hit) {
        a.hub.practice = !a.hub.practice
        a.ui('select')
        return
      }
      if (k & K.a) this.start(a)
      return
    }
    if (this.mode === 'pause') {
      if (k & (K.menu | K.b)) {
        this.resume(a)
        return
      }
      if (d) {
        this.row = wrap(this.row + d, this.choices.length)
        a.ui('move')
        return
      }
      if (k & K.a)
        switch (this.choices[this.row]) {
          case 'Resume':
            this.resume(a)
            break
          case 'Finish round':
            this.finish(a)
            break
          case 'Same train':
          case 'Same serve':
            this.start(a, true)
            break
          case 'Players':
            a.settings.open(a, this.game, 4)
            break
          case 'Controls and options':
            a.settings.open(a, this.game)
            break
          case 'Choose route':
          case 'Choose court':
            this.open(a)
            break
          case 'Arcade lobby':
            a.hub.change(a, 'lobby')
            break
        }
      return
    }
    if (this.mode === 'results') {
      if (k & K.b) {
        this.open(a)
        a.ui('back')
        return
      }
      if (this.clock < 18) return
      if (k & K.a) this.start(a, true)
      else if (k & K.hit) {
        this.index = wrap(this.index + 1, this.count)
        this.start(a)
      }
      return
    }
    if (a.crew.people.some((i) => pads[i].press & K.menu)) {
      this.pause()
      a.ui('back')
      return
    }
    if (this.countdown) {
      this.countdown--
      return
    }
    const m = this.court!
    m.tick(pads, a.crew, a.opt)
    a.audio.push(...m.fx.splice(0))
    if (m.finish) this.finish(a)
  }
}

export class Lake extends Series<Court> {
  constructor() {
    super('moon')
  }
  protected create(a: App, seed: number) {
    return new Court(this.index, seed, a.hub.practice, a.crew, a.opt)
  }
}
export class Dash extends Series<Roof> {
  constructor() {
    super('dash')
  }
  protected create(a: App, seed: number) {
    return new Roof(this.index, seed, a.hub.practice, a.crew, a.opt)
  }
}
