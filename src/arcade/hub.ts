import { boardCues } from '../sound/records.ts'
import { Night, boardResult, guestResult } from './night.ts'
import type { Roof } from './dash.ts'
import type { Court } from './moon.ts'
import { ledger } from './dash.ts'
import { scores } from './moon.ts'
import { tripInfo, tripRoom, trips, type Outing } from './trips.ts'
import { K, menuDirection, type Input } from '../input.ts'
import { four, pick, seq, wrap } from '../util.ts'
import { categories, preset, sets, type Look } from '../looks.ts'
import { coreHats } from '../collection.ts'
import { Run } from '../play/run.ts'
import {
  arcState,
  award,
  board,
  bankResult,
  defaultBook,
  twists,
  unlocked,
  type Book,
  type Round,
} from './rules.ts'
import type { App } from '../app.ts'
import { horizontal, vertical, move, moveGrid } from '../ui/panels.ts'
type Costume = { name: string; look: Look }
const same = (a: Look, b: Look) => categories.every((k) => a[k] === b[k])
function shuffled(boards: number[]) {
  const remaining = boards.slice()
  return boards.map(() => {
    const selected = pick(remaining)
    remaining.splice(remaining.indexOf(selected), 1)
    return selected
  })
}
export const arcadeKey = 'splitstone.arcade.v1'
export function readBook(raw: string | null): Book {
  const out = defaultBook()
  try {
    if (!raw) return out
    const v = JSON.parse(raw)
    if (v.version !== 1 || !Array.isArray(v.medals) || v.medals.length !== 9) return out
    out.moon = scores(v.moon)
    out.dash = ledger(v.dash)
    out.medals = v.medals.map((n: unknown) =>
      typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 3 ? n : 0,
    )
    out.stars = out.medals.reduce((x, y) => x + y, 0)
    out.played = Number.isSafeInteger(v.played) && v.played > 0 ? v.played : 0
    for (const [k, val] of Object.entries(v.times || {}))
      if (
        /^[0-6]\/(classic|remix)\/(standard|assist|practice)\/(mixed|[1-4]p)$/.test(k) &&
        typeof val === 'number' &&
        Number.isSafeInteger(val) &&
        val > 0
      )
        out.times[k] = val
    for (const [k, val] of Object.entries(v.marks || {}))
      if (
        /^[0-8]\/[0-8]$/.test(k) &&
        typeof val === 'number' &&
        Number.isInteger(val) &&
        val >= 0 &&
        val <= 3
      )
        out.marks[k] = val
    for (const [k, val] of Object.entries(v.bests || {}))
      if (
        /^[0-8]\/(standard|assist|practice)\/[0-8]\/(mixed|[1-4]p)$/.test(k) &&
        typeof val === 'number' &&
        Number.isSafeInteger(val) &&
        val >= 0
      )
        out.bests[k] = val
  } catch {}
  return out
}
export type Playlist = 'mix' | 'party' | 'single'
export type HubMode = 'lobby' | 'picker' | 'shelf' | 'demo' | 'results' | 'trips' | 'postcard' | 'recap'
export class ArcadeHub {
  mode: HubMode = 'lobby'
  choice = 0
  board = 0
  twist = 0
  preview = 0
  private selects = four(() => 0)
  private rack = four<Costume[]>(() => [])
  private changed = four(() => 0)
  practice = false
  queue: number[] = []
  playlist: Playlist = 'mix'
  turn = 0
  total = 0
  ready?: Round
  last?: Round
  book: Book
  clock = 0
  announced = false
  seed = 0
  night = new Night()
  votes = four(() => -1)
  offers: { board: number; twist: number }[] = []
  private used = seq(9, () => [] as number[])
  recordPage = 0
  trip = 0
  remix = false
  postcard?: Outing
  constructor(book: Book) {
    this.book = book
  }
  start(app: App) {
    app.enter('arcade')
    app.cue = 'arcade'
    this.mode = 'lobby'
    this.choice = 0
    this.clock = 0
    this.last = undefined
    this.night = new Night()
    // Only the title wardrobe is shared. Do not even read a campaign slot.
    // Prepend personal looks so that earning a new Arcade preset in the
    // middle of the evening cannot renumber anyone's selection.
    const { party, favorites } = app.files.presets()
    this.changed.fill(0)
    app.party = party.map(({ id, name, look }) => {
      const river = preset(0, id)
      const personal = look.hat < coreHats && !same(river, look)
      const extras: Costume[] = []
      this.rack[id] = extras
      favorites.forEach((saved, i) => {
        if (
          saved.hat >= coreHats ||
          same(saved, river) ||
          same(saved, look) ||
          extras.some((f) => same(f.look, saved))
        )
          return
        extras.push({ name: 'Favorite ' + (i + 1), look: saved })
      })
      this.selects[id] = extras.length
      if (personal) extras.push({ name: 'Wardrobe', look })
      return { id, name, look: { ...(personal ? look : river) }, perks: [] }
    })
  }
  change(app: App, to: HubMode) {
    if (to === 'lobby') {
      this.night.guest = undefined
      this.changed.fill(0)
    }
    this.mode = to
    this.clock = 0
    app.enter('arcade')
    app.cue = 'arcade'
    app.run = undefined
  }
  get setsOpen() {
    return Math.min(sets.length, 4 + Math.floor(this.book.medals.filter((m) => m > 0).length / 1.5))
  }
  getLookName(id: number) {
    const i = this.selects[id]
    return this.rack[id][i]?.name ?? sets[i - this.rack[id].length]
  }
  tag(id: number, lead = false) {
    return this.clock < this.changed[id] ? this.getLookName(id) : lead ? 'HOST' : 'READY'
  }
  spin(app: App, id: number, step: number | 'shuffle') {
    const rack = this.rack[id]
    const options = seq(this.setsOpen + rack.length, (i) => i).filter(
      (i) => i < rack.length || !rack.some((c) => same(c.look, preset(i - rack.length, id))),
    )
    const offset = step === 'shuffle' ? 1 + Math.floor(Math.random() * (options.length - 1)) : step
    const i = (this.selects[id] = options[wrap(options.indexOf(this.selects[id]) + offset, options.length)])
    app.party[id].look = i < rack.length ? { ...rack[i].look } : preset(i - rack.length, id)
    this.changed[id] = this.clock + 150
    app.ui('move')
  }
  next(app: App, playlist: Playlist) {
    this.night = new Night()
    this.playlist = playlist
    this.turn = 0
    this.total = 0
    this.queue = []
    this.offers = []
    this.used = seq(9, () => [])
    if (playlist === 'mix') {
      const unlockedList = seq(9, (i) => i).filter((i) => unlocked(this.book, i))
      this.queue = shuffled(seq(3, (k) => pick(unlockedList.filter((i) => Math.floor(i / 3) === k))))
    }
    this.advance(app)
  }
  advance(app: App) {
    if (this.playlist === 'mix') {
      if (!this.queue.length) {
        this.change(app, 'lobby')
        return
      }
      this.board = this.queue.shift()!
    }
    if (this.playlist === 'party') {
      if (!this.offers.length) this.planParty()
      const index = this.winner(app)
      this.night.next(this.turn === 0, index === 2)
      if (!this.night.guest) {
        const winner = this.offers[index]
        this.board = winner.board
        this.twist = this.turn ? winner.twist : 0
        this.used[this.board].push(this.twist)
        this.queue.splice(this.queue.indexOf(this.board), 1)
      }
      this.offers = []
    }
    this.turn++
    this.seed = Math.floor(Math.random() * 91001)
    this.demo(app)
  }
  private planParty() {
    this.votes.fill(-1)
    if (this.offers.length) return
    if (!this.queue.length) {
      const open = seq(9, (i) => i).filter((i) => unlocked(this.book, i))
      this.queue = shuffled(open)
    }
    const eligible = this.queue.filter((i) => this.turn === 0 || i !== this.board)
    this.offers = seq(2, (i) => {
      const board = eligible[i] ?? eligible[0] ?? this.queue[0]
      if (this.used[board].length >= twists.length) this.used[board] = []
      const choices = seq(twists.length, (i) => i).filter((k) => !this.used[board].includes(k))
      const unplayed = choices.filter((k) => !this.book.marks[board + '/' + k])
      return { board, twist: pick(unplayed.length ? unplayed : choices) }
    })
    const [a, b] = this.offers
    if (a.board === b.board && a.twist === b.twist) {
      const choice = twists.findIndex((_, i) => i !== a.twist && !this.used[b.board].includes(i))
      if (choice !== -1) b.twist = choice
      else this.offers.pop()
    }
  }
  ballot(app: App) {
    const totals = [0, 0, 0]
    for (const i of app.crew.people) if (this.votes[i] >= 0) totals[this.votes[i]]++
    const high = Math.max(...totals)
    if (!high) return { count: 0, tied: false, winner: this.night.sinceGuest >= 3 ? 2 : 0 }
    const tied = totals.flatMap((n, i) => (n === high ? [i] : []))
    return {
      count: totals.reduce((sum, n) => sum + n, 0),
      tied: tied.length > 1,
      winner: tied[this.turn % tied.length],
    }
  }
  winner(app: App) {
    return this.ballot(app).winner
  }
  demo(app: App) {
    this.change(app, 'demo')
    this.ready = this.night.guest
      ? undefined
      : arcState(this.board, app.crew.count, this.practice, this.seed, this.twist)
  }
  launch(app: App) {
    const guest = this.night.guest
    if (guest) {
      const h = guest.game === 'moon' ? app.lake : app.dash
      h.index = guest.index
      h.start(app)
      return
    }
    const a = arcState(this.board, app.crew.count, this.practice, this.seed, this.twist)
    a.assisted = !!app.opt.assist || this.practice
    app.cue = boardCues[a.id]
    app.musicRevision++
    app.run = new Run(board(a.id), app.crew, app.party, app.opt, undefined, this.seed, a)
    app.crew.overview = false
    app.enter('play')
    this.clock = 0
    this.announced = false
  }
  launchTrip(app: App, repeat = false) {
    if (!repeat) this.seed = this.remix ? 1 + Math.floor(Math.random() * 8486) : 0
    const def = tripRoom(this.trip),
      g = (app.run = new Run(def, app.crew, app.party, app.opt, undefined, this.seed))
    g.outing = tripInfo(this.trip, app.crew.count, this.seed, this.practice, app.opt.assist)
    app.cue = (['title', 'river', 'basalt', 'office', 'freight', 'night', 'gallery'] as const)[def.stage]
    app.crew.overview = false
    app.enter('play')
  }
  finishTrip(app: App) {
    this.postcard = app.run!.outing
    this.change(app, 'postcard')
    app.persistArcade()
    app.ui('clear')
  }
  finish(app: App) {
    const a = app.run!.arc!
    if (!a || this.announced) return
    this.announced = true
    a.finish = true
    const was = unlocked(this.book, a.id + 1)
    bankResult(a, this.book)
    app.persistArcade()
    this.preview = !was && unlocked(this.book, a.id + 1) ? a.id + 1 : -1
    if (this.playlist === 'party') {
      this.night.record(this.turn, boardResult(a))
      this.planParty()
      this.total = this.night.total
    } else this.total += a.score
    this.last = a
    this.change(app, 'results')
    app.ui('medal', award(a))
  }
  guestFinished(app: App, m: Roof | Court) {
    this.night.record(this.turn, guestResult(this.night.guest!, m))
    this.total = this.night.total
    this.planParty()
    this.change(app, 'results')
  }
  handle(app: App, pads: Input[], seat: number) {
    const f = pads[seat],
      x = horizontal(f),
      y = vertical(f),
      m = move(f)
    const crew = app.crew
    this.clock++
    if (this.mode === 'demo') {
      if (this.ready) this.ready.players = crew.count
      if (f.press & K.b) {
        this.change(app, 'lobby')
        return
      }
      if (f.press & K.a || this.clock > 300) this.launch(app)
      return
    }
    if (this.mode === 'recap') {
      if (m) {
        this.night.page = wrap(this.night.page + m, this.night.pages)
        app.ui('move')
      }
      if (f.press & K.b) {
        this.change(app, 'lobby')
        app.ui('back')
      } else if (f.press & (K.a | K.view)) {
        this.change(app, 'results')
        this.clock = 22
        app.ui('select')
      }
      return
    }
    if (
      this.mode === 'results' &&
      this.playlist === 'party' &&
      (f.press & K.view || (f.press & K.b && this.turn > 1))
    ) {
      this.night.page = this.night.pages - 1
      this.change(app, 'recap')
      app.ui('move')
      return
    }
    if (f.press & K.b) {
      if (this.mode === 'lobby') app.exit()
      else if (this.mode === 'postcard') this.change(app, 'trips')
      else this.change(app, 'lobby')
      app.ui('back')
      return
    }
    if (this.mode === 'postcard') {
      if (this.clock < 16) return
      if (f.press & K.a) this.launchTrip(app, true)
      else if (f.press & K.hit) {
        this.remix = true
        this.launchTrip(app)
      }
      return
    }
    if (this.mode === 'results') {
      if (this.playlist === 'party') {
        for (const i of crew.people) {
          const k = pads[i].press
          const direction = menuDirection(pads[i])
          if (k & K.menu && crew.count > 1) {
            this.votes[i] = -1
            crew.leave(i)
            app.ui('back')
          } else if (direction) {
            const vote =
              direction === K.down
                ? -1
                : direction === K.up
                  ? 2
                  : direction === K.left
                    ? 0
                    : this.offers.length === 2
                      ? 1
                      : 2
            if (vote === this.votes[i]) continue
            this.votes[i] = vote
            if (vote < 0) app.ui('back')
            else app.ui('vote', crew.seats[i])
          }
        }
        // Show the result of the host's vote before accepting Start or Rematch.
        if (m || crew.seats[seat] < 0) return
      }
      if (this.clock < 21) return
      if (f.press & K.hit) {
        if (this.playlist === 'single') {
          if (this.preview >= 0) this.board = this.preview
          this.change(app, 'picker')
          app.ui('select')
          return
        }
        if (this.playlist === 'mix') this.total -= this.last!.score
        this.launch(app)
        return
      }
      if (f.press & K.a) {
        if (this.playlist === 'single') {
          this.total = 0
          this.launch(app)
        } else this.advance(app)
      }
      return
    }
    // Give the host a chance to see the new card, rule or practice setting
    // before starting. Other players can still choose a look on the same frame.
    const start = !m && (f.press & (K.a | K.hit | K.prev | K.next | K.roll)) === K.a
    if (this.mode === 'shelf') {
      if (x) {
        this.board = wrap(this.board + x, 9)
        this.recordPage = 0
        app.ui('move')
      }
      const count = Object.keys(this.book.bests).filter((k) => k.startsWith(this.board + '/')).length
      if (y && count > 4) {
        this.recordPage = wrap(this.recordPage + y, Math.ceil(count / 4))
        app.ui('move')
      }
      if (start) {
        if (this.practice || unlocked(this.book, this.board)) {
          this.twist = 0
          this.next(app, 'single')
        } else app.ui('no')
      }
      return
    }
    if (!m && f.press & K.hit) {
      this.practice = !this.practice
      app.ui('select')
    }
    if (this.mode === 'trips') {
      if (y) {
        this.trip = wrap(this.trip + y, trips.length)
        app.ui('move')
      } else if (x || f.press & (K.prev | K.next)) {
        this.remix = !this.remix
        app.ui('move')
      } else if (start) this.launchTrip(app)
      return
    }
    if (this.mode === 'picker') {
      if (m) {
        this.board = moveGrid(this.board, f, 3, 3, 'columns')
        app.ui('move')
      } else if (f.press & (K.prev | K.next)) {
        this.twist = wrap(this.twist + (f.press & K.prev ? -1 : 1), twists.length)
        app.ui('move')
      } else if (start) {
        if (unlocked(this.book, this.board) || this.practice) {
          app.ui('select')
          this.next(app, 'single')
        } else app.ui('no')
      }
      return
    }
    for (const i of crew.people) {
      const key = pads[i].press
      if (key & (K.prev | K.next)) this.spin(app, crew.seats[i], key & K.prev ? -1 : 1)
      if (key & K.roll) this.spin(app, crew.seats[i], 'shuffle')
      if (key & K.menu && crew.count > 1) {
        crew.leave(i)
        app.ui('back')
        return
      }
    }
    if (m) {
      this.choice = wrap(this.choice + m, 7)
      app.ui('move')
    } else if (start) {
      this.twist = 0
      app.ui('select')
      if (this.choice === 0) this.next(app, 'mix')
      if (this.choice === 1) this.change(app, 'picker')
      if (this.choice === 2) this.next(app, 'party')
      if (this.choice === 4) app.dash.open(app)
      if (this.choice === 5) app.lake.open(app)
      if (this.choice === 6) this.change(app, 'trips')
      if (this.choice === 3) {
        this.recordPage = 0
        this.change(app, 'shelf')
      }
    }
  }
}
