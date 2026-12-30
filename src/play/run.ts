import { current } from './current.ts'
import { rain } from './rain.ts'
import { parade } from './parade.ts'
import { proof } from './proof.ts'
import { spillway, flood } from './spillway.ts'
import { amberBonus, Story, type Notice, type SceneId } from './story.ts'
import type { Outing } from '../arcade/trips.ts'
import { blank, K, type Input } from '../input.ts'
import type { Options } from '../settings.ts'
import { clamp, toward } from '../util.ts'
import { Crew } from './crew.ts'
import { laneName, type RoomDef } from './levels.ts'
import { physics, recover } from './motion.ts'
import {
  roomState,
  slab,
  top,
  spawnFX,
  type Hero,
  type World,
  type Body,
  type Platform,
  type FX,
  type Sound,
  type Spark,
} from './world.ts'
import { radio } from '../arcade/radio.ts'
import { climb } from '../arcade/climb.ts'
import { delivery } from '../arcade/delivery.ts'
import { Rule, type Round } from '../arcade/rules.ts'
import { cases, shutters, sorter, homeward, encore } from './gallery.ts'
import { ride as nightRide, signalRoom, echoes } from './night.ts'
import { balance, ledger, forkChoice, circuit } from './sorting.ts'
import { trail, pipes, cargo } from './terrain.ts'
import { fight } from './combat.ts'
import { junction, lens } from './junction.ts'
import type { Mechanism } from './logic.ts'
import { ratcheted, riverAction, riverGround, riverPrompt, riverTick, riverPing } from './river.ts'

import { makeRoom, Trail } from './follow.ts'
const river: Mechanism = {
  act: riverAction,
  tick: riverTick,
  ground: riverGround,
  prompt: riverPrompt,
  ping: riverPing,
}
const mechanisms: Partial<Record<RoomDef['kind'], Mechanism>> = {
  catch: river,
  water: river,
  ride: river,
  rail: junction,
  lens,
  delivery,
  basalt: climb,
  radio,
  send: cargo,
  trail,
  pipes,
  fight,
  balance,
  ledger,
  fork: forkChoice,
  circuit,
  cart: nightRide,
  signals: signalRoom,
  echo: echoes,
  cases,
  shutters,
  sorter,
  homeward,
  encore,
  spillway,
  flood,
  current,
  proof,
  rain,
  parade,
}
export class Run {
  logic: Mechanism
  arc?: Round
  outing?: Outing
  w: World
  opt: Options
  crew: Crew
  party: Hero[]
  def: RoomDef
  fxQueue: FX[] = []
  sparks: Spark[] = []
  origin = { x: 0, y: 0, t: 0 }
  railPass = { best: 0, stars: 0 }
  notice = ''
  noticeTime = 0
  next: string | null = null
  dirty = false
  story = new Story()
  split = false
  private prior: number[] = []
  private trail = new Trail()
  private switched = 0
  constructor(
    def: RoomDef,
    crew: Crew,
    party: Hero[],
    opt: Options,
    snapshot?: World,
    variant = 0,
    arc?: Round,
    route: World['route'] = '',
  ) {
    this.arc = arc
    this.def = def
    this.crew = crew
    this.party = party
    this.opt = opt
    this.w = snapshot || roomState(def, variant)
    this.logic = mechanisms[def.kind] || {}
    if (!snapshot) {
      this.w.route = route
      this.logic.setup?.(this)
      if (['circuit', 'lens', 'ledger'].includes(def.kind)) {
        for (const r of this.w.rocks) r.x = r.lastX = r.id < 2 ? 22 : 274
      }
      for (const r of this.w.rocks) if (party[r.id].perks.includes('Shell')) r.hp++
    }
    this.prior = [...crew.seats]
    this.setSplit()
  }
  private setSplit() {
    const { def, w, crew } = this
    const xs = w.rocks.map((r) => r.x),
      spread = Math.max(...xs) - Math.min(...xs)
    if (def.lanes > 1 || (spread > 337 && !this.logic.holdFormation) || (this.opt.split && crew.count > 1))
      this.split = true
    else if (spread < 262 || this.logic.holdFormation) this.split = false
  }
  active() {
    return this.crew.people.map((i) => this.w.rocks[this.crew.seats[i]])
  }
  lead() {
    return this.active()[0] || this.w.rocks[0]
  }
  fx(sound: Sound, r?: Body, note = 0, pulse = 0) {
    if (sound === 'job' || sound === 'release') this.dirty = true
    this.fxQueue.push({ sound, rock: r?.id ?? -1, note, pulse })
  }
  particles(r: Body, kind = 'dust', n = 6) {
    if (!this.opt.reduceMotion) this.sparks.push(...spawnFX(r.lane, r.x, r.y - 5, kind, n))
  }
  say(s: Notice, time = 134) {
    this.notice = this.story.notice(s)
    this.noticeTime = time
  }
  clearNotice() {
    this.noticeTime = 0
  }
  chat(scene: SceneId) {
    if (this.outing) return
    this.w.dialogue.push(...this.story.chat(scene, this.party, this.lead().id, !!this.w.variant))
    this.clearNotice()
    this.w.chatTime = 0
  }
  solve(message = 'Path open!', xp = 85) {
    const { w } = this
    if (w.solved) return
    w.solved = true
    w.xp += xp
    w.celebrate = 63
    this.unpin()
    w.reunion = this.def.lanes > 1 ? 115 : 0
    for (const r of w.rocks) {
      r.job = ''
      r.park = false
      r.hurt = 0
      r.hp = Math.max(r.hp, 1)
      this.particles(r, 'star', 12)
    }
    this.dirty = true
    this.fx('clear', undefined, 0, 1)
    this.say(message)
    if (this.def.outro && !w.variant) this.chat(this.def.outro)
  }
  go(id = this.def.next) {
    if (this.w.solved) this.next = id
  }
  release(r: Body) {
    r.job = ''
    this.fx('release', r)
    this.dirty = true
  }
  objective() {
    const { w, def } = this
    if (w.solved && this.outing) return 'All clear!'
    if (w.solved) return this.logic.after?.(this) || 'Exit to the right  →'
    if (def.kind === 'catch')
      return (
        [
          'Bat the seedpod with Pip',
          'Tap the riverbed beside Pip',
          'Play the river call',
          'A train overhead...',
          'Pick up the shipping tag',
        ][w.step] || def.goal
      )
    if (def.kind === 'water')
      return w.rocks.some((r) => r.job)
        ? 'Pull the far pin below'
        : ratcheted(this)
          ? 'Brace the piston above'
          : 'Jump onto the piston above'
    return this.logic.goal?.(this) || def.goal
  }
  ground(lane: number): Platform[] {
    const { def } = this
    return this.logic.ground?.(this, lane) || [slab(0, def.length)]
  }
  right(r: Body) {
    const { w, def } = this
    if (!w.solved && (['circuit', 'lens'].includes(def.kind) || (def.kind === 'ledger' && !r.lane)))
      return 292
    if (def.kind === 'catch' && !w.solved) return 376
    if (def.kind === 'water' && !r.lane && !w.solved) return 316
    if (!w.solved && def.kind === 'water' && r.lane && w.mill.level < 50 && r.x < 149) return 156
    return this.logic.right?.(this, r) ?? def.length
  }
  prompt(r: Body) {
    const { def, w } = this
    if (w.dialogue.length || r.hurt || w.track.time || (this.outing && w.solved)) return ''
    // Hide the default release action while all stations are locked.
    if (def.kind === 'sorter' && w.sorter.finale) return ''
    if ((def.kind === 'parade' && w.step && !w.solved) || (def.kind === 'proof' && w.delay)) return ''
    if (r.park) return '↓ + {b} Follow'
    if (w.solved && !this.logic.after && r.x > def.length - 84) return '{b} Continue'
    return this.logic.prompt?.(this, r) || (r.job ? '{b} Release' : '')
  }
  unpin() {
    this.w.ping.time = 0
    this.w.pin = ''
  }
  pin(id: number, symbol: number) {
    const { w, def } = this,
      r = w.rocks[id]
    this.origin = { x: r.x, y: r.y, t: w.t }
    this.clearNotice()
    const note = ['Look here', 'On my way', 'Hold here', 'Go!'][symbol]
    w.ping = {
      from: r.lane,
      to: (r.lane + 1) % def.lanes,
      time: this.party[id].perks.includes('Afterglow') ? 320 : 175,
      symbol,
      note,
    }
    w.pin = (symbol === 0 && this.logic.ping?.(this, r)) || laneName(def, r.lane) + '  •  ' + note
    this.fx('ping', r, r.id)
    this.particles(r, 'ping', 6)
  }
  hint() {
    const { w, def } = this
    if (!this.opt.hints || !def.hints.length || w.solved) return
    if (this.outing) this.outing.assisted = true
    const clue = w.hints++
    this.say(
      clue >= def.hints.length && this.logic.help
        ? this.logic.help(this)
        : def.hints[Math.min(def.hints.length - 1, clue)],
      350,
    )
  }
  tick(pads: Input[]) {
    const { w, crew, def } = this
    if (this.next !== null || this.arc?.finish || !this.crew.count) return
    if (w.dialogue.length) {
      w.chatTime++
      if (
        pads[crew.first]?.press & (K.a | K.b) ||
        (!this.opt.dialogue && w.chatTime > Math.max(230, w.dialogue[0].text.length * 4))
      ) {
        w.dialogue.shift()
        w.chatTime = 0
        this.fx('move')
        crew.cancel()
      }
      return
    }
    if (this.noticeTime > 0) this.noticeTime--
    w.t++
    if (w.ping.time > 0) w.ping.time--
    if (w.celebrate > 0) w.celebrate--
    if (w.reunion > 0) w.reunion--
    this.sparks = this.sparks.filter((s) => ++s.t < s.life)
    if (this.switched) this.switched--
    const controls = crew.resolve(pads, this.opt.toggle, (id, sym) => this.pin(id, sym))
    for (const seat of crew.people) {
      const id = crew.seats[seat]
      if (id !== this.prior[seat]) {
        this.fx('switch', w.rocks[id], id)
        this.particles(w.rocks[id], 'star', 8)
        this.switched = 36
      }
    }
    this.prior = [...crew.seats]
    if (this.logic.drive) {
      this.logic.drive(this, controls)
      return
    }
    const lanes = Array.from({ length: def.lanes }, (_, i) => this.ground(i))
    for (const r of w.rocks) {
      const f = controls[r.id] || blank
      const owner = crew.owner(r.id)
      if (r.hurt) {
        if (--r.hurt === 0) recover(r)
        continue
      }
      if (owner !== -1) this.trail.takeControl(r)
      if (owner === -1 && (r.ground || this.trail.inFlight(r)) && !r.job) {
        r.vx = 0
        r.hit = r.blink = r.inv = 0
        r.roll = r.brace = false
        if (r.land) r.land--
        if (!r.park && !this.arc && !this.logic.holdFormation) {
          if (def.lanes === 1) this.trail.follow(this, r, lanes[r.lane])
          else if (w.solved && w.reunion < 90) this.rideOut(r, lanes[r.lane])
          else if (!w.solved) makeRoom(this, r, lanes[r.lane])
        }
        continue
      }
      if (owner !== -1 && f.press & K.b && w.solved && !this.logic.after && r.x > def.length - 84) {
        this.go()
        return
      }
      if (r.job) {
        if (this.logic.work) this.logic.work(this, r, f)
        else if (f.press & K.b) this.release(r)
        continue
      }
      if (!this.arc && r.ground && f.held & K.down && f.press & K.b) {
        r.park = !r.park
        r.vx = 0
        this.fx(r.park ? 'job' : 'release', r)
        this.dirty = true
        this.say(
          r.park
            ? [
                'Waiting here.   ↓ + {b} Follow',
                'Holding this spot.   ↓ + {b} Follow',
                'I’ll wait.   ↓ + {b} Follow',
              ]
            : ['Following the trail.', 'Back with the crew!', 'Right behind you.'],
          88,
        )
        continue
      }
      if (f.x || f.press & (K.a | K.b | K.hit | K.roll)) r.park = false
      if (f.press & K.b || (r.roll && this.party[r.id].perks.includes('Rescue roll'))) {
        const buddy = w.rocks.find((a) => a !== r && a.hurt && a.lane === r.lane && Math.abs(a.x - r.x) < 44)
        if (buddy) {
          recover(buddy)
          w.xp += 5
          this.fx('rescue', r)
          this.particles(buddy, 'star', 8)
          continue
        }
      }
      if (!this.arc && def.lanes === 1) this.trail.before(this, r)
      const c = physics(
        r,
        owner === -1
          ? { ...blank, held: K.a | (r.roll ? K.roll : 0), x: clamp(r.vx / (r.roll ? 3.72 : 2.32), -1, 1) }
          : f,
        lanes[r.lane],
        this.right(r),
        this.opt,
        this.party[r.id].perks,
        this.arc?.twist === Rule.air && this.arc.family < 2,
      )
      if (c.jumped) this.fx('jump', r, r.id)
      if (c.roll) this.fx('roll', r, r.id)
      if (c.hit) this.fx('hit', r)
      if (c.landed) {
        this.trail.landed(this, r, lanes[r.lane])
        this.fx(c.slam ? 'thump' : 'land', r, r.id, c.slam ? 1 : 0)
        this.particles(r, c.slam ? 'star' : 'dust', c.slam ? 9 : 4)
      }
      if (c.fall) {
        this.fall(r)
        continue
      }
      if (r.roll && w.t % 6 === 0 && r.ground) this.particles(r, 'dust', 1)
      if (owner !== -1) {
        if (!this.arc && !this.outing) this.pickups(r)
        this.logic.act?.(this, r, f, c)
      }
    }
    this.logic.tick?.(this)
    this.setSplit()
    if (this.opt.hints === 2 && w.t % 2750 === 2600 && !w.dialogue.length && !this.noticeTime) this.hint()
  }
  pickups(r: Body) {
    const { w, def } = this
    const touches = ([x, y, lane = 0]: number[]) =>
      r.lane === lane && Math.abs(r.x - x) < 21 && Math.abs(r.y - 17 - y) < 23
    if (def.bar && !w.bar && touches(def.bar as number[])) {
      w.bar = true
      this.fx('call', r, 4, 1)
      this.particles(r, 'note', 13)
      this.dirty = true
      this.say('Camp tune  •  Bar ' + def.stage + ' found!   ♪', 182)
    }
    def.amber?.forEach((drop, i) => {
      if (!w.coins.includes(i) && touches(drop as number[])) {
        w.coins.push(i)
        this.dirty = true
        this.fx('tink', r, i % 4)
        this.particles(r, 'star', 5)
        if (w.coins.length === def.amber!.length) {
          this.fx('yes', r)
          this.say(amberBonus(def.id), 89)
        }
      }
    })
  }
  chip(r: Body) {
    if (r.job || r.park || r.inv || r.hurt || this.crew.owner(r.id) === -1) return
    this.fx('hurt', r, 0, 1)
    this.particles(r, 'dust', 12)
    r.hp--
    r.inv = 100
    if (r.hp <= 0) {
      r.hurt = this.opt.assist ? 41 : 108
      this.w.deaths++
      r.hp = this.party[r.id].perks.includes('Shell') ? 3 : 2
      this.say(
        [
          'Chipped!  A buddy can help with {b}.',
          'Need a hand? Use {b} beside the chipped rock.',
          'Quick rescue! Stand close and press {b}.',
        ],
        89,
      )
    } else {
      r.vx = -3 * r.face
      r.vy = -2.2
      r.ground = false
    }
  }
  fall(r: Body) {
    this.w.deaths++
    this.fx('splash', r)
    this.particles(r, 'drop', 8)
    r.vx = r.vy = 0
    r.hurt = this.opt.assist || this.party[r.id].perks.includes('Soft landing') ? 9 : 23
    if (this.crew.owner(r.id) < 0) recover(r)
  }
  private rideOut(r: Body, floor: Platform[]) {
    const peers = this.w.rocks.filter((a) => a.lane === r.lane && a.id < r.id)
    const dest = this.def.length - 56 - peers.length * 33
    let x = toward(r.x, dest, 3.8)
    const solids = floor.filter((p) => p.kind !== 'ledge' && p.kind !== 'key')
    const base = solids.find((p) => x >= p.x && x <= p.end)
    // Lift the cart before the front wheels reach a raised step. The
    // approach grade stays below the cart's 2.8 / 3.8 climbing speed.
    const y = solids.reduce(
      (height, p) => {
        const distance = Math.max(0, p.x - x - 17, x - p.end - 17)
        return Math.min(height, top(p, x) + distance * 0.7)
      },
      base ? top(base, x) : r.y,
    )
    if (r.y > y + 2.8) x = r.x
    r.face = Math.sign(x - r.x) || r.face
    r.vx = x - r.x
    r.roll = !!r.vx || r.y !== y
    r.stride += Math.abs(r.vx)
    r.x = x
    r.y = toward(r.y, y, 2.8)
    if (base?.safe && Math.abs(top(base, x) - r.y) < 1) {
      r.lastX = r.x
      r.lastY = r.y
    }
  }
}
