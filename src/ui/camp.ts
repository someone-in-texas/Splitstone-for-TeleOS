import { chapterReady, canContinue, completeStory } from '../journey.ts'
import { firstLetter, lastLetter } from '../play/letters.ts'
import { railway, rideCount, sweeps } from '../play/courses.ts'
import { sides } from '../sound/records.ts'
import { Journal } from './journal.ts'
import { collection, flecks } from '../collection.ts'
import { beat, loop, stageCues, trackTitles, tuneVoices, type Cue } from '../sound/score.ts'
import { Ink, GOLD, IVORY, PALE, MINT, NIGHT, colors, gem, gleam } from '../art/ink.ts'
import { plate, text, fit } from '../art/type.ts'
import { rock, pip, portraitScale } from '../art/rock.ts'
import { lamp } from '../art/scenery.ts'
import { level, perks, xpGates } from '../saves.ts'
import {
  footer,
  button,
  heading,
  crewStrip,
  backdrop,
  ticket,
  horizontal,
  vertical,
  move,
  moveGrid,
} from './panels.ts'
import { K, directions, MenuRepeat, type Input } from '../input.ts'
import { chapters, rooms, findRoom } from '../play/levels.ts'
import { duration, wrap, pad } from '../util.ts'
import type { App } from '../app.ts'
const how = [
  'One more point of armor.',
  'A wider window for a beetle parry.',
  'A hard landing sends a short pulse.',
  'Roll past a chipped buddy to rescue them.',
  'Start a roll a little faster.',
  'Recover from falls sooner.',
  'Earn a bonus for discovering a bar.',
  'Your pings glow a little longer.',
]
export class Camp {
  private repeat = new MenuRepeat()
  page: 'camp' | 'map' | 'notes' | 'perks' | 'music' = 'camp'
  muted: number[] = []
  selection = 0
  track = 0
  bar = 1
  playlist(a: App) {
    const f = a.journey!.f
    const list: Cue[] = ['concert', 'camp', 'title', 'arcade', 'moon', 'dash', ...sides]
    const stages = new Set(f.reached.map((id) => findRoom(id)?.stage))
    for (const [i, cue] of stageCues.entries()) {
      if (stages.has(i + 1)) list.push(cue)
      if (cue === 'gallery' && f.finished) list.push('home')
    }
    if (f.reached.includes(lastLetter)) list.push('parade')
    return list
  }
  stage = 1
  node = 0
  hero = 0
  perk = 0
  journal = new Journal()
  award = ''
  showUntil = 0
  alternate = false
  open(a: App) {
    this.page = 'camp'
    this.selection = 0
    const j = a.journey!
    this.award = j.prize
    this.showUntil = a.frames + 380
    j.prize = ''
    a.enter('camp')
    a.cue = 'camp'
  }
  choices(a: App) {
    const f = a.journey!.f
    return [
      chapterReady(f) ? 'Start Chapter 2' : completeStory(f) ? 'Replay Lantern Run' : 'Continue',
      'Wardrobe',
      'Route map',
      'Field notes',
      'Party perks',
      'Save and quit',
    ]
  }
  handle(a: App, raw: Input) {
    const scroll = this.page === 'map' || this.page === 'notes' || this.page === 'perks',
      f = this.repeat.read(raw, scroll ? directions : 0),
      j = a.journey!,
      p = j.f,
      m = move(f),
      x = horizontal(f),
      y = vertical(f)
    if (m) a.ui('move')
    if (f.press & K.b) {
      if (this.page === 'music') a.cue = 'camp'
      if (this.page === 'camp') {
        a.exit(true)
      } else this.page = 'camp'
      a.ui('back')
      return
    }
    if (this.page === 'camp') {
      if (p.finished && f.press & K.roll) {
        a.club.open(a)
        a.ui('select')
        return
      }
      if (f.press & K.hit) {
        this.page = 'music'
        this.muted = []
        this.track = 0
        this.bar = p.bars[0] || 1
        a.cue = 'concert'
        a.ui('select')
        return
      }
      this.selection = moveGrid(this.selection, f, 2, 3, 'columns')
      if (m) return
      if (f.press & K.a) {
        a.ui('select')
        switch (this.selection) {
          case 0:
            a.depart()
            break
          case 1:
            a.dress('camp')
            break
          case 2:
            this.page = 'map'
            this.stage = findRoom(p.node)!.stage
            this.node = rooms.filter((r) => r.stage === this.stage).findIndex((r) => r.id === p.node)
            this.alternate = false
            break
          case 3:
            this.page = 'notes'
            this.journal.open()
            break
          case 4:
            this.page = 'perks'
            this.hero = 0
            this.perk = 0
            break
          case 5:
            a.exit()
            break
        }
      }
      return
    }
    if (this.page === 'music') {
      const list = this.playlist(a)
      const change = f.press & K.next ? 1 : f.press & K.prev ? -1 : this.track ? m : y
      if (change) {
        this.track = wrap(this.track + change, list.length)
        a.cue = list[this.track]
        if (!m) a.ui('move')
      } else if (!this.track) this.bar = wrap(this.bar - 1 + x, 6) + 1
      if (f.press & K.hit) {
        a.musicRevision++
        a.ui('select')
      }
      if (f.press & K.a) {
        if (this.track || !p.bars.includes(this.bar)) {
          a.ui('no')
          return
        }
        if (this.muted.includes(this.bar)) this.muted = this.muted.filter((i) => i !== this.bar)
        else this.muted.push(this.bar)
        a.ui('move')
      }
      return
    }
    if (this.page === 'map') {
      if (x) {
        this.stage = wrap(this.stage - 1 + x, chapters.length) + 1
        this.node = 0
        this.alternate = false
      }
      if (this.stage === 6 && this.otherRoute(a) && f.press & (K.prev | K.next)) {
        this.alternate = !this.alternate
        a.ui('move')
      }
      const list = rooms.filter((d) => d.stage === this.stage)
      if (!list.length) return
      this.node = wrap(this.node + y, list.length)
      if (m) return
      const def = list[this.node]
      if (f.press & K.a) {
        if (!this.canVisit(a, def.id)) {
          a.ui('no')
          return
        }
        if ((p.node === def.id && canContinue(p)) || (def.id === firstLetter && chapterReady(p))) a.depart()
        else {
          j.beginReplay()
          if (this.stage === 6 && this.alternate && this.otherRoute(a))
            j.replayRoute = p.route === 'graphite' ? 'diamond' : 'graphite'
          if (def.id === 'carbon.prism') j.replayRoute = 'diamond'
          if (def.id === 'carbon.soot') j.replayRoute = 'graphite'
          a.level(def.id)
        }
      }
    } else if (this.page === 'perks') {
      if (f.press & (K.prev | K.next)) {
        this.hero = wrap(this.hero + (f.press & K.next ? 1 : -1), 4)
        a.ui('move')
      } else this.perk = moveGrid(this.perk, f, 2, 4, 'columns')
      if (m || f.press & (K.prev | K.next)) return
      if (f.press & K.a) {
        if (this.perk >= level(p.xp)) {
          a.ui('no')
          return
        }
        const r = p.party[this.hero],
          id = perks[this.perk]
        if (r.perks.includes(id)) r.perks.splice(r.perks.indexOf(id), 1)
        else {
          if (r.perks.length >= 2) r.perks.shift()
          r.perks.push(id)
        }
        a.save()
        a.ui('select')
      }
    } else if (this.page === 'notes') this.journal.handle(a, f)
  }
  otherRoute(a: App) {
    const f = a.journey!.f
    return f.finished && f.flags.includes('found.rubbing') && f.flags.includes('found.chute')
  }
  canVisit(a: App, id: string) {
    const f = a.journey!.f
    return (
      (id === firstLetter && chapterReady(f)) ||
      f.reached.includes(id) ||
      f.cleared.includes(id) ||
      (!!f.route && ['carbon.soot', 'carbon.prism'].includes(id))
    )
  }
  draw(d: Ink, a: App) {
    const j = a.journey!,
      f = j.f,
      t = a.opt.reduceMotion ? 0 : a.frames,
      def = findRoom(f.node)!
    const lv = level(f.xp)
    const key = (s: string) => a.key(s)
    backdrop(d, t)
    if (this.page === 'camp') {
      heading(d, 'File ' + (j.slot + 1) + '   /   ' + f.name + '    •    Party level ' + lv, 'Riverside camp')
      crewStrip(d, a, t, 60)
      const titles = this.choices(a)
      ticket(d, 61, 128, 518, 66)
      const prize = this.award && a.frames < this.showUntil
      const stage = chapterReady(f)
        ? 'New story    •    The Knock Below'
        : completeStory(f)
          ? 'Both stories complete    •    ' + f.cleared.length + ' / ' + rooms.length + ' rooms'
          : def.stage + '   /   ' + chapters[def.stage - 1] + '    •    ' + def.name
      fit(
        d,
        prize ? 'New hat    •    ' + this.award + '    •    See Wardrobe' : stage,
        320,
        140,
        485,
        prize ? MINT : GOLD,
        1.5,
        'center',
      )
      text(d, f.xp + ' XP' + (lv < 8 ? '   /   ' + xpGates[lv] : '   MAX'), 83, 167, PALE, 1)
      d.r(81, 179, 135, 4, '#3d4264')
      d.r(81, 179, 135 * (lv < 8 ? (f.xp - xpGates[lv - 1]) / (xpGates[lv] - xpGates[lv - 1]) : 1), 4, MINT)
      for (let i = 0; i < 6; i++) {
        const X = 265 + i * 23
        text(d, '♪', X, 166, f.bars.includes(i + 1) ? GOLD : '#454872', 2, 'center')
        if (f.bars.includes(i + 1)) gleam(d, X + 7, 165, 2, MINT)
      }
      text(d, f.route ? f.route.toUpperCase() : 'RIVER CREW', 556, 167, IVORY, 1, 'right')
      text(d, duration(f.ticks / 60) + ' played', 556, 179, PALE, 1, 'right')
      titles.forEach((s, i) =>
        button(d, 63 + 262 * Math.floor(i / 3), 207 + 37 * (i % 3), 251, 30, s, this.selection === i),
      )
      footer(
        d,
        key(
          '{a} Choose   {hit} Concert   ' +
            (f.finished ? '{roll} Puzzle Club   ' : '') +
            '{view} Guide   {menu} Players   {b} Files',
        ),
      )
    } else if (this.page === 'music') {
      this.concert(d, a)
    } else if (this.page === 'map') {
      heading(
        d,
        (this.stage > 6 ? 'The Knock Below' : 'The Fifth Note') + '  /  Route map',
        'Stage ' + this.stage + '   ' + chapters[this.stage - 1],
      )
      d.r(84, 81, 470, 4, '#626187')
      for (let i = 0; i < chapters.length; i++) {
        const x = 85 + Math.round((470 * i) / (chapters.length - 1)),
          open = rooms.some((r) => r.stage === i + 1 && this.canVisit(a, r.id))
        d.oval(x, 82, 17, 17, NIGHT)
        d.oval(x, 82, 15, 15, this.stage === i + 1 ? GOLD : open ? MINT : '#4e4860')
        text(d, String(i + 1), x, 75, NIGHT, 2, 'center')
        if (f.bars.includes(i + 1)) text(d, '♪', x + 20, 65, GOLD, 1.5)
      }
      const prize = collection(f, this.stage)
      const list = rooms.filter((r) => r.stage === this.stage)
      const begin = Math.max(0, Math.min(list.length - 7, this.node - 3))
      list.slice(begin, begin + 7).forEach((r, i) => {
        const id = begin + i,
          on = id === this.node,
          open = this.canVisit(a, r.id)
        const y = 110 + i * 26
        if (on) plate(d, 60, y - 5, 520, 22, '#4b3854', GOLD)
        text(d, pad(id + 1), 70, y, PALE, 1.5)
        fit(d, open ? r.name : '???', 103, y, 204, open ? (on ? GOLD : IVORY) : PALE, 1.5)
        if (open && r.bar) text(d, '♪', 323, y, f.bars.includes(r.stage) ? GOLD : '#625d78', 1.5)
        if (open && r.kind === 'cart') {
          const n = f.lamps[r.id] ?? 0,
            all = railway(r.id).lights.length
          text(d, '★ ' + n + '/' + all, 347, y, n === all ? GOLD : PALE, 1.5)
        }
        if (open && r.amber) {
          const n = flecks(f, r).length
          text(d, '◆ ' + n + '/' + r.amber.length, 347, y, n === r.amber.length ? GOLD : PALE, 1.5)
        }
        text(
          d,
          !open
            ? 'Locked'
            : r.id === firstLetter && chapterReady(f)
              ? 'New story'
              : r.id === f.node && canContinue(f)
                ? 'Continue'
                : f.best[r.id]
                  ? '✓  ' + duration(f.best[r.id] / 60)
                  : 'Replay',
          568,
          y,
          on ? MINT : PALE,
          1.5,
          'right',
        )
      })
      const switches = this.stage === 6 && this.otherRoute(a)
      const route = this.alternate ? (f.route === 'diamond' ? 'graphite' : 'diamond') : f.route
      const selected = list[this.node]
      const lamps = selected.kind === 'cart' && this.canVisit(a, selected.id)
      const stars = sweeps(f.lamps)
      const hint = lamps
        ? stars === rideCount
          ? '★ Gold cart trim ✓'
          : 'All lamps in one ride  •  ' + stars + '/' + rideCount + ' for gold trim'
        : switches
          ? key('{prev} {next} Replay via ') + route
          : this.stage > 6
            ? completeStory(f)
              ? 'Lantern Run ✓'
              : 'The Knock Below'
            : this.stage === 4
              ? 'Either branch counts'
              : f.bars.length === 6
                ? 'Maestro hat ✓'
                : 'Six bars unlock Maestro'
      if (begin) text(d, '↑', 48, 107, GOLD, 1.5, 'center')
      if (begin + 7 < list.length) text(d, '↓', 48, 263, GOLD, 1.5, 'center')
      d.r(62, 290, 516, 1, '#62577b')
      fit(
        d,
        'Amber ' +
          prize.found +
          '/' +
          prize.total +
          '    •    ' +
          prize.prize +
          ' hat' +
          (prize.complete ? ' ✓' : ''),
        64,
        301,
        270,
        prize.complete ? GOLD : IVORY,
        1.5,
      )
      fit(d, hint, 576, 301, 228, MINT, 1.5, 'right')
      footer(d, key('← → Stage   ↑ ↓ Room   {a} Play   {b} Camp'))
    } else if (this.page === 'perks') {
      heading(d, 'Party level ' + lv + '  /  Equip up to two per rock', 'Trail perks')
      const hero = a.party[this.hero]
      for (let i = 0; i < 4; i++) {
        const X = 90 + i * 149
        const look = a.party[i].look
        rock(d, look, X, 109, t, 'idle', 1, portraitScale(look, 58, 1.28))
        text(d, a.party[i].name, X, 118, this.hero === i ? GOLD : PALE, 1.5, 'center')
        if (this.hero === i) d.r(X - 41, 134, 82, 2, colors[i])
      }
      for (let i = 0; i < 8; i++) {
        const X = i >= 4 ? 336 : 71,
          Y = 147 + (i % 4) * 33
        button(
          d,
          X,
          Y,
          231,
          27,
          (hero.perks.includes(perks[i]) ? '✓  ' : '') + (i >= lv ? 'Lv ' + (i + 1) + '  ' : '') + perks[i],
          this.perk === i,
          1.5,
          i >= lv,
        )
      }
      fit(d, how[this.perk], 320, 296, 572, PALE, 1.5, 'center')
      footer(d, key('← → ↑ ↓ Perk   {prev} {next} Rock   {a} Toggle    {b} Back'))
    } else this.journal.draw(d, a)
  }
  private concert(d: Ink, a: App) {
    const f = a.journey!.f,
      track = a.cue,
      key = (s: string) => a.key(s)
    heading(
      d,
      'Camp concert    /    ' + (this.track + 1) + ' of ' + this.playlist(a).length,
      trackTitles[track],
      MINT,
    )
    const t = a.opt.reduceMotion ? 0 : a.frames
    const tick = a.songTick,
      bar = 1 + Math.floor(tick / 6)
    const span = loop(track)
    for (let i = 0; i < 6; i++) {
      const x = 51 + i * 91,
        k = i + 1
      const found = f.bars.includes(k),
        live = found && !this.muted.includes(k)
      const on = track === 'concert' && bar === k && live
      const c = found ? (live ? colors[i % 4] : PALE) : '#756b83'
      ticket(d, x, 82, 83, 99, track === 'concert' && k === this.bar)
      if (on) d.halo(x + 42, 125, 44, c, 0.5)
      text(d, pad(k), x + 42, 92, c, 1.5, 'center')
      if (found) {
        gem(d, x + 41, 151, 10, 32 + (on && !a.opt.reduceMotion ? 4 : 0), c, -3)
        gem(d, x + 28, 151, 6, 22, c, -5)
        gem(d, x + 52, 151, 7, 26, c, 6)
        if (live) gleam(d, x + 44, 119, 2 + Math.sin(t * 0.08 + i), GOLD)
      } else text(d, '?', x + 41, 124, PALE, 2, 'center')
      text(
        d,
        !found ? 'Hidden' : live ? tuneVoices[i] : 'Rest',
        x + 42,
        161,
        found ? IVORY : PALE,
        1,
        'center',
      )
      for (let n = 0; n < 6; n++)
        d.r(x + n * 14, 190, 11, 3, track === 'concert' && tick === i * 6 + n ? GOLD : '#5a5070')
    }
    if (track !== 'concert') {
      d.r(51, 190, 538, 3, '#5a5070')
      d.r(51, 190, (538 * tick) / span, 3, GOLD)
    }
    for (let i = 0; i < 5; i++) {
      const x = 170 + i * 75
      d.oval(x, 260, 26, 4, NIGHT)
      const playing = !a.opt.reduceMotion && tick % 5 === i
      if (i === 4) {
        if (f.flags.includes('found.pip')) pip(d, x, 259, t, playing ? 'cheer' : 'idle', 1.45)
        else lamp(d, x, 242, true)
      } else {
        const look = f.party[i].look
        rock(
          d,
          look,
          x,
          259,
          t + 19 * i,
          playing ? 'wave' : 'idle',
          i < 2 ? 1 : -1,
          portraitScale(look, 59, 1.28),
        )
      }
    }
    const s =
      track !== 'concert'
        ? Math.round(span * beat(track)) + ' seconds   /   Loop'
        : chapters[this.bar - 1] +
          '    •    ' +
          (f.bars.includes(this.bar)
            ? key('{a} ' + (this.muted.includes(this.bar) ? 'Bring back' : 'Mute this bar'))
            : 'Find the hidden bar')
    fit(d, a.opt.music ? s : 'Music is muted in Audio options.', 320, 287, 580, IVORY, 1.5, 'center')
    footer(
      d,
      key('↑ ↓ or {prev} {next} Track    ' + (this.track ? '' : '← → Bar    ') + '{hit} Restart    {b} Camp'),
    )
  }
}
