import { sweeps } from './play/courses.ts'
import { PocketGuide } from './ui/guide.ts'
import { Lake, Dash } from './arcade/series.ts'
import { drawDash } from './ui/dash.ts'
import { drawLake } from './ui/lake.ts'
import { Table } from './club/table.ts'
import { drawClub } from './ui/club.ts'
import { flecks } from './collection.ts'
import { tripTick } from './arcade/trips.ts'
import { credits } from './art/home.ts'
import { TitleSequence } from './art/twilight.ts'
import { home, mainButtons, move, backdrop, button, joinPrompt } from './ui/panels.ts'
import { drawArcade } from './ui/arcade.ts'
import { ArcadeHub, arcadeKey, readBook } from './arcade/hub.ts'
import { Crew } from './play/crew.ts'
import { Run } from './play/run.ts'
import { findRoom } from './play/levels.ts'
import { GameView } from './ui/game.ts'
import { K, type Input, type Layout, replaceKeys, blank } from './input.ts'
import { copy, wrap } from './util.ts'
import { initialOptions } from './settings.ts'
import { Ink, IVORY, GOLD, NIGHT, MINT, PALE, ROSE } from './art/ink.ts'
import { text, plate, fit } from './art/type.ts'
import { Files, defaultParty, type Journey, type StorageLike } from './saves.ts'
import { Library } from './files-ui.ts'
import { drawFiles } from './ui/files.ts'
import { Camp } from './ui/camp.ts'
import { OptionsPanel } from './ui/options.ts'
import { Closet } from './ui/closet.ts'
import { Expedition, completeStory, canContinue } from './journey.ts'
import type { FX, Sound } from './play/world.ts'
import { stageCues, type Cue } from './sound/score.ts'
export type Mode =
  | 'title'
  | 'home'
  | 'arcade'
  | 'play'
  | 'pause'
  | 'lost'
  | 'credits'
  | 'files'
  | 'camp'
  | 'closet'
  | 'options'
  | 'club'
  | 'moon'
  | 'dash'
const storage: StorageLike = {
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
  removeItem: (k) => localStorage.removeItem(k),
}
export class App {
  opt = initialOptions()
  crew = new Crew()
  party = defaultParty()
  mode: Mode = 'title'
  hub: ArcadeHub
  files: Files
  library: Library
  journey?: Expedition
  camp = new Camp()
  club = new Table()
  lake = new Lake()
  dash = new Dash()
  series(mode = this.mode) {
    return mode === 'moon' ? this.lake : mode === 'dash' ? this.dash : undefined
  }
  guide = new PocketGuide()
  settings = new OptionsPanel()
  title = new TitleSequence()
  get onTitle() {
    return this.mode === 'title' || this.mode === 'home'
  }
  closet = new Closet()
  frames = 0
  index = 0
  private homeIndex = 0
  run?: Run
  view = new GameView()
  audio: FX[] = []
  gated = false
  trouble: number[] = []
  lostFrom: Mode = 'play'
  layouts: Layout[] = ['keys', 'second', 'standard', 'standard']
  connected = [false, false, false, false]
  cue: Cue = 'title'
  musicRevision = 0
  songTick = 0
  // Timed rail and lake games have an exact song length. A null position
  // holds that transport during menus while leaving the UI bus available.
  get musicFrame() {
    const session = this.series(this.mode === 'options' ? this.settings.from : this.mode)
    if (!session?.court || session.game !== this.cue || session.court.finish) return undefined
    if (session.mode !== 'rally' || session.countdown) return null
    if (session.court.practice) return undefined
    return 'ticks' in session.court ? session.court.ticks : session.court.frames
  }
  get musicLayer() {
    const arc = this.run?.arc
    if (arc) return arc.streak >= [5, 8, 2][arc.family] ? 2 : Number(arc.streak > 0)
    if (this.mode === 'moon') return this.lake.court?.songs ?? 0
    return this.run?.w.rocks.filter((r) => r.job).length ?? 0
  }
  get musicBars() {
    const bars = this.journey?.f.bars
    return this.cue === 'concert' ? bars?.filter((n) => !this.camp.muted.includes(n)) : bars
  }
  saved = 0
  constructor(io: StorageLike = storage) {
    this.files = new Files(io)
    this.library = new Library(this.files)
    this.opt = this.files.options()
    this.party = this.files.presets().party
    this.hub = new ArcadeHub(readBook(this.files.read(arcadeKey)))
  }
  persistArcade() {
    this.files.write(arcadeKey, JSON.stringify(this.hub.book))
  }
  ui(sound: Sound, note = 0) {
    this.audio.push({ sound, note, rock: -1, pulse: 0 })
  }
  key(s: string, seat = this.crew.first) {
    return replaceKeys(s, this.layouts[seat], this.opt.mapping)
  }
  enter(mode: Mode) {
    this.guide.active = false
    if (this.mode === 'home') this.homeIndex = this.index
    if (mode === 'title') this.homeIndex = 0
    this.mode = mode
    this.index = mode === 'home' ? this.homeIndex : 0
    this.gated = true
    this.crew.cancel()
  }
  choose(slot: number, f: Journey, newFile = false, camp = false) {
    const j = (this.journey = new Expedition(slot, f, this.files))
    this.party = j.f.party
    if (newFile || camp || f.atCamp || !canContinue(f)) this.camp.open(this)
    else this.depart()
  }
  depart() {
    const j = this.journey!
    j.replay = false
    j.startLetters()
    if (completeStory(j.f)) {
      j.beginReplay()
      this.level(j.f.node)
      return
    }
    j.f.atCamp = false
    this.level(j.f.node, true)
  }
  level(id: string, resume = false) {
    const def = findRoom(id)
    if (!def || !this.journey) return
    const j = this.journey
    const world = resume && j.f.world && j.f.world.id === id ? copy(j.f.world) : undefined
    const g = (this.run = new Run(
      def,
      this.crew,
      this.party,
      this.opt,
      world,
      j.replay ? j.variant : 0,
      undefined,
      j.route,
    ))
    g.story = j.story
    g.railPass = { best: j.f.lamps[id] ?? 0, stars: sweeps(j.f.lamps) }
    if (!world && def.amber) g.w.coins = flecks(j.f, def)
    if (!world && def.bar && j.f.bars.includes(def.stage)) g.w.bar = true
    if (!world && !j.replay && def.intro) g.chat(def.intro)
    if (j.prize) {
      g.say('New hat    •    ' + j.prize + '    •    Try it at camp!', 235)
      j.prize = ''
    }
    this.crew.overview = false
    this.enter('play')
    this.cue = def.kind === 'parade' ? 'parade' : def.scene === 'home' ? 'home' : stageCues[def.stage - 1]
    this.save()
  }
  finishRoom(g: Run) {
    const j = this.journey!
    const before = j.f.finished,
      second = completeStory(j.f)
    const next = j.complete(g)
    if (next) this.level(next)
    else {
      this.run = undefined
      this.crew.overview = false
      if ((!before && j.f.finished) || (!second && completeStory(j.f))) {
        this.enter('credits')
        this.cue = completeStory(j.f) ? 'parade' : 'home'
      } else this.camp.open(this)
    }
  }
  dress(from: Mode) {
    this.closet.open(this, from)
  }
  rosterChanged() {
    // A returning controller may now belong to a different player. Keep the
    // other votes, including those from seats that reconnected in place.
    this.crew.seats.forEach((id, seat) => {
      if (id < 0) this.hub.votes[seat] = -1
    })
    if (this.run?.arc) this.run.arc.changed = true
    if (this.run?.outing) this.run.outing.changed = true
    const mode = this.mode === 'lost' ? this.lostFrom : this.mode
    this.series(mode === 'options' ? this.settings.from : mode)?.changed()
  }
  pause() {
    if (this.mode === 'club') this.club.pause()
    this.series()?.pause()
    if (this.mode === 'play') {
      this.enter('pause')
      this.ui('back')
      this.save()
    }
  }
  disconnect(lost: number[]) {
    this.connected = this.connected.map((live, i) => live && !lost.includes(i))
    const missing = lost.filter((s) => this.crew.seats[s] >= 0 && !this.trouble.includes(s))
    if (!missing.length || this.mode === 'title') return
    if (this.mode === 'home') {
      for (const seat of missing) this.crew.leave(seat)
      if (!this.crew.count) this.crew.join(Math.max(0, this.connected.indexOf(true)), 0)
      return
    }
    if (this.mode === 'club') this.club.pause()
    this.series()?.pause()
    if (this.mode !== 'lost') this.lostFrom = this.run ? 'pause' : this.mode
    this.trouble.push(...missing)
    this.enter('lost')
    this.save()
  }
  private reconnect(pads: Input[]) {
    const { crew } = this
    const back = pads.findIndex((f) => f.press & K.b)
    if (back >= 0) {
      const missing = this.trouble.filter((i) => !this.connected[i])
      // Play on with the people who made it back. When the last pad goes
      // away, the keyboard can continue with the same rock and its job.
      const id = crew.seats[back] >= 0 ? crew.seats[back] : crew.seats[missing[0]]
      for (const seat of missing) crew.leave(seat)
      if (!crew.count) crew.join(back, id)
      if (missing.length) this.rosterChanged()
    } else {
      const ready = pads.flatMap((f, i) => (f.press & K.a ? [i] : []))
      if (!ready.length) return
      // Keyboard one and two share their respective controller seats.
      // Claim those in place before assigning any spare pads.
      this.trouble = this.trouble.filter((i) => !ready.includes(i))
      for (const seat of ready) {
        if (crew.seats[seat] >= 0) continue
        const vacancy = this.trouble.find((i) => !this.connected[i])
        if (vacancy === undefined) break
        const id = crew.seats[vacancy]
        crew.leave(vacancy)
        crew.join(seat, id)
        this.trouble = this.trouble.filter((i) => i !== vacancy)
        this.rosterChanged()
      }
      if (this.trouble.some((i) => !this.connected[i])) return
    }
    this.trouble = []
    this.enter(this.lostFrom)
  }
  save() {
    // No write path from Arcade into a campaign, including Home and pagehide.
    if (this.journey && !this.run?.arc && !this.run?.outing && this.mode !== 'arcade' && !this.series()) {
      if (this.journey.snapshot(this.run)) this.saved = this.frames
    }
  }
  type(v: string) {
    if (this.mode === 'files' && this.library.mode === 'name') return this.library.name?.type(v) || false
    if (this.mode === 'closet') return this.closet.type(this, v)
    return false
  }
  saving = false
  afterSave(index: number, success: () => void, failure: () => void) {
    const managed = this.files.managed
    if (!managed) return success()
    this.saving = true
    void managed.flush(index).then((ok) => {
      this.saving = false
      this.gated = true
      if (ok && !this.files.load(index).volatile) success()
      else failure()
    })
  }
  exit(showFiles = false) {
    this.save()
    if (!this.journey) return this.leave(showFiles)
    this.afterSave(
      this.journey.slot,
      () => this.leave(showFiles),
      () => {
        // Keep a failed snapshot available for a windowed emergency export.
        this.leave(true)
        this.library.problem = 'In memory only. Export before closing.'
      },
    )
  }
  private leave(showFiles: boolean) {
    this.journey = undefined
    this.run = undefined
    this.enter('home')
    this.party = this.files.presets().party
    this.cue = 'title'
    this.crew.overview = false
    if (showFiles) this.library.open(this)
  }
  tick(pads: Input[]) {
    if (this.saving || this.files.managed?.waiting) return
    this.frames++
    if (this.onTitle && !this.opt.reduceMotion) this.title.tick()
    const { crew, run } = this
    if (this.mode === 'lost') {
      this.reconnect(pads)
      return
    }
    if (this.mode === 'title') {
      // A browser may number its only pad 2 or 3. Keep keyboard one usable too.
      const i = pads[0].press ? 0 : Math.max(0, this.connected.indexOf(true))
      if (pads[i].press & (K.a | K.menu | K.b | K.hit)) {
        crew.join(i, 0)
        this.ui('select')
        this.enter('home')
      }
      return
    }
    if (this.mode === 'home') {
      const seat = crew.first
      const f = pads[seat],
        step = move(f)
      if (step) {
        this.index = wrap(this.index + step, mainButtons.length)
        this.ui('move')
      }
      if (f.press & K.b) {
        this.crew = new Crew()
        this.enter('title')
        return
      }
      if (!step && f.press & K.a) {
        this.crew = new Crew()
        this.crew.join(seat, 0)
        this.ui('select')
        if (this.index === 0) this.library.open(this)
        else if (this.index === 1) this.hub.start(this)
        else if (this.index === 2) this.dress('home')
        else this.settings.open(this, 'home')
      }
      return
    }
    if (this.mode === 'files') {
      this.library.handle(this, pads[crew.first])
      return
    }
    for (let i = 0; i < 4; i++) {
      if (crew.seats[i] !== -1 || !(pads[i].press & K.a)) continue
      // Prefer an unstaffed passage, including when seats 1 and 3 are the
      // only connected devices. Which controller is plugged in is independent.
      const preferred =
        this.mode === 'closet'
          ? (this.closet.available(this)[0] ?? 0)
          : (run?.w.rocks.find((r) => !run.active().some((q) => q.lane === r.lane))?.id ?? 0)
      if (crew.join(i, preferred)) {
        this.ui('select')
        pads[i] = { ...blank }
        this.rosterChanged()
      }
    }
    // Shared choices follow the first occupied seat, regardless of the rock it
    // controls. Keep every input for play, wardrobe work and independent votes.
    const seat = crew.first
    const f = pads[seat]
    if (this.guide.active) {
      this.guide.handle(this, f, seat)
      return
    }
    const guideHere =
      this.mode === 'pause' ||
      (this.mode === 'options' && this.settings.tab === 0) ||
      this.series()?.mode === 'pause' ||
      (this.mode === 'arcade' && this.hub.mode === 'demo')
    if (
      (guideHere && f.press & K.hit) ||
      (this.mode === 'camp' && this.camp.page === 'camp' && f.press & K.view)
    ) {
      this.guide.open(this, seat)
      return
    }
    if (this.mode === 'options') {
      this.settings.handle(this, pads, seat)
      return
    }
    if (this.mode === 'closet') {
      this.closet.handle(this, pads)
      return
    }
    const series = this.series()
    if (series) {
      series.handle(this, pads, seat)
      return
    }
    if (this.mode === 'club') {
      this.club.handle(this, pads, seat)
      return
    }
    if (this.mode === 'camp') {
      if (f.press & K.menu) this.settings.open(this, 'camp', 4)
      else this.camp.handle(this, f)
      return
    }
    if (this.mode === 'arcade') {
      this.hub.handle(this, pads, seat)
      return
    }
    if (this.mode === 'play' && run) {
      if (crew.people.some((i) => pads[i].press & K.menu)) {
        this.pause()
        return
      }
      run.tick(pads)
      this.audio.push(...run.fxQueue.splice(0))
      if (run.outing) {
        if (tripTick(run, this.hub.book)) this.hub.finishTrip(this)
        return
      }
      if (run.arc) {
        if (run.arc.finish) this.hub.finish(this)
        return
      }
      if (this.journey) this.journey.f.ticks++
      if (run.next !== null) this.finishRoom(run)
      else if (run.dirty || (run.w.t % 300 === 1 && !run.w.dialogue.length)) this.save()
      return
    }
    if (this.mode === 'pause' && run) {
      const step = move(f),
        list = this.pauseMenu()
      if (step) {
        this.index = wrap(this.index + step, list.length)
        this.ui('move')
      }
      if (f.press & (K.b | K.menu)) {
        this.enter('play')
        return
      }
      // A newly highlighted reset or exit needs its own confirmation.
      if (step || !(f.press & K.a)) return
      this.ui('select')
      switch (list[this.index]) {
        case 'Continue':
          this.enter('play')
          break
        case 'Ask for a clue':
          run.hint()
          this.enter('play')
          break
        case 'Finish round':
          this.hub.finish(this)
          break
        case 'Restart round':
          this.hub.launch(this)
          break
        case 'Retry trip':
          this.hub.launchTrip(this, true)
          break
        case 'Day Trips':
          this.hub.change(this, 'trips')
          break
        case 'Reset room':
          this.level(run.def.id)
          break
        case 'Earlier checkpoint': {
          const j = this.journey!
          j.beginReplay()
          this.level(j.f.previous)
          break
        }
        case 'Players':
          this.settings.open(this, 'pause', 4)
          break
        case 'Controls and options':
          this.settings.open(this, 'pause')
          break
        case 'Arcade lobby':
          this.hub.change(this, 'lobby')
          break
        case 'Back to camp': {
          this.save()
          this.run = undefined
          this.journey!.replay = false
          this.camp.open(this)
          break
        }
        case 'Save and quit':
          this.exit()
          break
      }
    } else if (this.mode === 'credits' && f.press & (K.b | K.a)) this.camp.open(this)
  }
  pauseMenu() {
    const common = ['Players', 'Controls and options']
    if (this.run?.outing)
      return [
        'Continue',
        ...(this.opt.hints && !this.run.w.solved ? ['Ask for a clue'] : []),
        'Retry trip',
        ...common,
        'Day Trips',
        'Arcade lobby',
      ]
    if (this.run?.arc) return ['Continue', 'Finish round', 'Restart round', ...common, 'Arcade lobby']
    return [
      'Continue',
      ...(this.opt.hints && !this.run?.w.solved ? ['Ask for a clue'] : []),
      'Reset room',
      ...(this.journey && this.journey.f.previous !== this.run?.def.id ? ['Earlier checkpoint'] : []),
      ...common,
      'Back to camp',
      'Save and quit',
    ]
  }
  render(d: Ink) {
    this.view.layouts = this.layouts
    if (this.guide.active) this.guide.draw(d, this)
    else this.draw(d)
    if (this.files.message && this.frames % 540 < 238) {
      d.r(0, 333, 640, 27, NIGHT)
      fit(d, this.files.message, 320, 340, 610, ROSE, 1.5, 'center')
    }
  }
  private draw(d: Ink) {
    if (this.onTitle) {
      home(d, this)
      return
    }
    if (this.mode === 'credits') {
      credits(d, this)
      return
    }
    if (this.mode === 'files') {
      drawFiles(d, this)
      return
    }
    if (this.mode === 'closet') {
      this.closet.draw(d, this)
      return
    }
    if (this.mode === 'options') {
      this.settings.draw(d, this)
      return
    }
    if (this.mode === 'moon') {
      drawLake(d, this)
      return
    }
    if (this.mode === 'dash') {
      drawDash(d, this)
      return
    }
    if (this.mode === 'club') {
      drawClub(d, this)
      return
    }
    if (this.mode === 'camp') {
      this.camp.draw(d, this)
      return
    }
    if (this.mode === 'arcade') {
      drawArcade(d, this)
      return
    }
    if (this.run) this.view.render(d, this.run)
    else backdrop(d, this.frames)
    if (this.mode === 'play') return
    d.r(0, 0, 640, 360, '#0a0a21c5')
    plate(d, 143, 24, 354, 312, '#171933', '#847099')
    if (this.mode === 'pause') {
      const lead = this.crew.count > 1 || this.crew.first ? '   /   P' + (this.crew.first + 1) + ' LEADS' : ''
      text(d, 'PAUSED' + lead, 320, 42, GOLD, 2, 'center')
      this.pauseMenu().forEach((s, i) => button(d, 175, 72 + 28 * i, 290, 24, s, i === this.index))
      const join = this.crew.count === 4 ? '' : '    ' + joinPrompt(this)
      fit(d, this.key('{a} Choose    {hit} Guide    {b} Resume') + join, 320, 311, 332, MINT, 1.5, 'center')
    } else {
      const missing = this.trouble.filter((i) => !this.connected[i])
      const waiting = missing.length > 0
      text(d, waiting ? 'CONTROLLER LOST' : 'RECONNECTED', 320, 42, GOLD, 2, 'center')
      text(
        d,
        waiting ? 'Waiting for  ' + missing.map((i) => 'P' + (i + 1)).join('  ') : 'Everyone is back.',
        320,
        84,
        IVORY,
        1.5,
        'center',
      )
      if (waiting) text(d, 'Reconnect or choose a replacement.', 320, 111, PALE, 1.5, 'center')
      text(d, 'Your rocks will hold their jobs.', 320, 130, PALE, 1.5, 'center')
      let row = 0
      for (let seat = 0; seat < 4; seat++) {
        const pad = this.connected[seat]
        const id = this.crew.seats[seat]
        if ((!pad && seat > 1) || (!waiting && id < 0)) continue
        const y = 168 + row++ * 27
        const key = (s: string) => (pad ? this.key(s, seat) : replaceKeys(s, seat === 0 ? 'keys' : 'second'))
        const action = !waiting
          ? '{a} Continue'
          : missing.includes(seat)
            ? '{a} Keep ' + this.party[id].name
            : id < 0
              ? '{a} Take ' + this.party[this.crew.seats[missing[0]]].name
              : 'Ready'
        text(d, 'P' + (seat + 1) + (pad ? '  Pad' : '  Keys'), 161, y, IVORY, 1.5)
        fit(d, key(action), 240, y, 148, MINT, 1.5)
        if (waiting) fit(d, key('{b} Play on'), 479, y, 86, GOLD, 1.5, 'right')
      }
      if (waiting) text(d, 'Play on continues without missing players.', 320, 291, PALE, 1, 'center')
    }
  }
}
