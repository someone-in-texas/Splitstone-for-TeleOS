import { currentScene, proofScene, rainScene } from '../art/letters.ts'
import { drawTrail, floodScene } from '../art/spillway.ts'
import { riverParty, launch } from '../art/parade.ts'
import { portrait, speakerRole } from '../art/cast.ts'
import { layout, frame, type Camera, type Pane } from './camera.ts'
import { drawTags, type Tag } from './tags.ts'
import { Signal } from '../art/signals.ts'
import { lapTime } from '../arcade/trips.ts'
import { type Layout, replaceKeys } from '../input.ts'
import { clamp } from '../util.ts'
import { Ink, NIGHT, IVORY, ROSE, GOLD, MINT, PALE, colors, emblem, gleam, round } from '../art/ink.ts'
import { plate, text, width, label, fit, block, lines } from '../art/type.ts'
import { headroom, portraitScale, rock } from '../art/rock.ts'
import { background, platform } from '../art/backdrop.ts'
import { arcadeBar, deliveryScene, deliveryFront, basaltScene, bubble, radioScene } from '../art/arcade.ts'
import { junctionScene, lantern, invoiceScene, diagram, office } from '../art/junction.ts'
import { galleryScene, galleryFront } from '../art/gallery.ts'
import { rideHome, riverHome, riverKnock } from '../art/home.ts'
import { nightScene, drawCart } from '../art/night.ts'
import { sortingScene } from '../art/sorting.ts'
import { terrainScene, treasures, parcelFront } from '../art/terrain.ts'
import { flag, riverScene } from '../art/river.ts'
import { pose } from '../play/world.ts'
import { laneName } from '../play/levels.ts'
import type { Run } from '../play/run.ts'

function clearance(g: Run, id: number) {
  return Math.max(55, headroom(g.party[id].look) + 19)
}
// The heads of the workers share a row with the clues on these boards.
// Keep badges and action prompts together below the playing surface.
const footBadges = new Set<Run['def']['kind']>([
  'cases',
  'shutters',
  'balance',
  'ledger',
  'lens',
  'circuit',
  'echo',
  'signals',
  'rail',
  'pipes',
  'send',
  'delivery',
  'current',
  'proof',
  'rain',
  'flood',
  'parade',
])
// The split divider has room for two enlarged lines between the upper
// player's controls and the lower player's name. Keep a pinned clue here
// with its objective so it never sits over either player's buttons.
function banner(d: Ink, rows: string[], cap: number, size: number, goal = false, single = false) {
  const step = 9 * size
  const h = Math.ceil(rows.length * step + (single || rows.length === 1 ? 8 : 2))
  const span = Math.min(cap - 12, Math.ceil(Math.max(...rows.map((r) => width(r, size))) + 20))
  const y = single ? 350 - h : round(179.5 - h / 2)
  plate(d, round((cap - span) / 2), y, span, h, '#171830', goal ? '#9e675b' : MINT)
  const top = y + (h - rows.length * step + size) / 2
  rows.forEach((row, i) =>
    fit(d, row, cap / 2, top + i * step, span - 12, goal ? (i ? MINT : GOLD) : IVORY, size, 'center'),
  )
}

export class GameView {
  layouts: Layout[] = ['keys', 'second', 'standard', 'standard']
  signal = new Signal()
  cams = new Map<number, Camera>()
  last = ''
  render(d: Ink, g: Run) {
    const { w, crew, def } = g
    if (def.kind === 'homeward') {
      rideHome(d, g)
      return
    }
    if (def.kind === 'cart') {
      drawCart(d, g, (s) => replaceKeys(s, this.layouts[crew.first], g.opt.mapping))
      return
    }
    const panes = layout(g)
    const key = def.id + panes.length + panes[0].w
    if (key !== this.last) {
      this.last = key
      this.cams.clear()
    }
    d.r(0, 0, 640, 360, NIGHT)
    this.signal.prepare(g)
    panes.forEach((p, i) => this.pane(d, g, p, i))
    this.signal.draw(d, g)
    const pad = this.layouts[crew.first]
    const keys = (s: string) => replaceKeys(s, pad, g.opt.mapping)
    const size = g.opt.large ? 1.5 : 1
    const single = panes[0].h === 360,
      right = single ? panes[0].w : 640
    const timed = g.outing && !g.outing.practice
    const message = g.noticeTime && !w.dialogue.length ? keys(g.notice) : ''
    // Borrow the portrait strip for a long two-player hint. A third row
    // would hide the upper player's controls and sometimes their rock.
    const narrow = timed ? 289 : 374
    const besideScore = !!g.arc && !single && !!message
    const portraits =
      panes.length === 2 && !besideScore && (!message || lines(message, narrow - 32, size).length <= 2)
    const statusWidth = besideScore ? 284 : portraits ? narrow : !single && timed ? 530 : right
    if (g.arc) arcadeBar(d, g, single, right, besideScore)
    if (g.outing && !g.outing.practice) {
      label(
        d,
        lapTime(g.outing.time || w.t),
        single ? right - 51 : portraits ? 332 : 579,
        single ? 51 : 176,
        GOLD,
      )
    }
    if (single && !g.arc) {
      const h = g.opt.large ? 44 : 36
      const s = g.objective(),
        a = def.name
      const hasNotes = (def.kind === 'catch' && w.step >= 2 && w.step < 5) || def.kind === 'encore'
      const reserved = hasNotes
        ? 124
        : panes[0].shared
          ? def.amber
            ? 88
            : 0
          : def.kind === 'rail'
            ? 65
            : width(laneName(def, w.rocks[panes[0].id].lane)) + 30
      const body = size + 0.5
      const tw = Math.min(right - 16 - reserved, Math.max(width(a.toUpperCase(), size), width(s, body)) + 47)
      plate(d, 8, 8, tw, h, '#13152e', '#806078')
      plate(d, 13, 13, 23, h - 10, '#463350', '#9f6854', 2)
      d.r(17, 15, 15, 1, '#c18961')
      d.r(17, h, 15, 1, '#714967')
      text(d, String(def.stage), 24, 8 + (h - 14) / 2, GOLD, 2, 'center', NIGHT)
      fit(d, a.toUpperCase(), 43, 14, tw - 42, GOLD, size)
      fit(d, s, 43, g.opt.large ? 31 : 27, tw - 42, IVORY, body)
      if (hasNotes) {
        for (let i = 0; i < 5; i++) {
          const X = right - 104 + i * 20
          d.oval(X, 23, 9, 9, NIGHT)
          text(
            d,
            ['D', 'A', 'F', 'E', 'D'][i],
            X,
            20,
            i < w.river.knocks ? colors[i] || GOLD : PALE,
            1,
            'center',
          )
          if (i < w.river.knocks) d.r(X - 4, 29, 9, 2, colors[i] || GOLD)
        }
      }
      if (!w.pin && !w.dialogue.length && !g.noticeTime && def.kind === 'catch' && w.step < 2) {
        const s = keys('← → Move    {a} Jump    {hit} Bat    {menu} Pause')
        const span = width(s, 1.5) + 23
        plate(d, (right - span) / 2, 319, span, 23, NIGHT, '#806078')
        text(d, s, right / 2, 325, IVORY, 1.5, 'center')
      }
    }
    if (single && !g.arc && !g.outing && def.amber?.length && (def.kind !== 'catch' || w.solved)) {
      const s = (w.bar ? '♪  ' : '') + '◆ ' + w.coins.length + '/' + def.amber.length
      if (!w.dialogue.length) label(d, s, right - 48, panes.length > 1 ? 42 : 16, GOLD)
    }
    if (portraits) {
      const free = w.rocks.filter((r) => crew.owner(r.id) < 0)
      free.forEach((r, i) => {
        const X = 378 + i * 100
        plate(d, X, 165, 99, 29, '#151431', '#4c4167')
        const look = g.party[r.id].look
        rock(d, look, X + 16, 190, w.t, pose(r), 1, portraitScale(look, 22, 0.58))
        fit(d, g.party[r.id].name, X + 34, 170, 60, colors[r.id])
        fit(d, r.job || laneName(def, r.lane), X + 34, 182, 60, IVORY)
      })
    }
    if (!g.arc && !single && !g.noticeTime && !w.dialogue.length && (!crew.overview || !w.pin)) {
      const collect = !g.outing && (def.kind !== 'catch' || w.solved) && def.amber?.length
      const progress = collect ? '    ' + (w.bar ? '♪  ' : '') + '◆ ' + w.coins.length + '/' + collect : ''
      const s = g.objective() + progress
      banner(d, w.pin ? [s, w.pin] : [s], statusWidth, size, true)
    } else if (w.pin && !w.dialogue.length && (!g.noticeTime || crew.overview))
      label(d, w.pin, right / 2, single ? 333 : g.arc || g.noticeTime ? 344 : 175, MINT)
    if (message) {
      // On split Arcade boards keep the clock, score and points popup on
      // the left. Brief notices can borrow the portrait space on the right.
      d.save(besideScore ? right - statusWidth : 0, 0)
      banner(d, lines(message, statusWidth - 32, size), statusWidth, size, false, single)
      d.end()
    }
    const signaling = crew.people.filter((s) => crew.pingTime[s] >= 18)
    for (const [row, s] of signaling.entries()) {
      const symbol = crew.symbol[s]
      const options = ['↓ Look', '← On my way', '↑ Hold', '→ Go!'].map((m, i) =>
        i === symbol ? '[' + m + ']' : m,
      )
      const send = crew.signaling[s] ? replaceKeys('   {ping} Send', this.layouts[s], g.opt.mapping) : ''
      label(
        d,
        'P' + (s + 1) + '    ' + options.join('    ') + send,
        right / 2,
        295 - 20 * row,
        colors[crew.seats[s]],
      )
    }
    // Use the spare strip below the split panes when it is available.
    // Keep simultaneous offers out of the signal wheel and larger hints.
    let messageY = single ? 302 : w.pin ? 307 : 348
    if (single && g.noticeTime) messageY = g.opt.large ? 279 : 293
    if (signaling.length) messageY = 294 - 20 * signaling.length
    const offers = crew.people.filter((s) => crew.want[s] >= 0 && crew.picker[crew.owner(crew.want[s])] < 0)
    for (const [i, s] of offers.entries()) {
      const mine = crew.seats[s],
        theirs = crew.want[s],
        other = crew.owner(theirs),
        step = (mine - theirs + 4) % 4
      const accept =
        crew.count === 4 && step !== 2
          ? (step === 1 ? '{next}' : '{prev}') + ' Accept'
          : (g.opt.toggle ? '↑ + {next}' : 'Hold {next}') + ' to pick'
      label(
        d,
        'P' +
          (s + 1) +
          ' offers ' +
          g.party[mine].name +
          '    •    P' +
          (other + 1) +
          '  ' +
          replaceKeys(accept, this.layouts[other], g.opt.mapping),
        offers.length === 1 ? 320 : 160 + 320 * (i % 2),
        messageY - 20 * Math.floor(i / 2),
        colors[mine],
      )
    }
    for (const seat of crew.people)
      if (crew.picker[seat] >= 0) this.picker(d, g, seat, panes.find((p) => p.seat === seat) || panes[0])
    const chat = w.dialogue[0]
    if (chat) {
      const role = speakerRole(chat, g.party),
        hero = typeof role === 'number' ? g.party[role] : undefined
      const body = g.opt.large ? 2 : 1.5,
        space = 462
      const h = Math.max(86, lines(chat.text, space, body).length * 11 * body + 38),
        y = 348 - h
      const accent = hero ? colors[hero.id] : GOLD
      plate(d, 32, y, 576, h, '#171732', accent)
      const top = y + round((h - 72) / 2)
      plate(d, 39, top - 1, 74, 74, NIGHT, '#6b5374')
      d.save(40, top, 1.5)
      portrait(d, role, g.party, g.opt.reduceMotion ? 0 : w.chatTime)
      d.end()
      fit(d, (hero?.name ?? chat.speaker).toUpperCase(), 126, y + 12, 348, accent, 1.5)
      block(d, chat.text, 126, y + 32, space, IVORY, body)
      text(
        d,
        (crew.count > 1 ? 'P' + (crew.first + 1) + '  ' : '') + keys('{a}  →'),
        590,
        y + 12,
        MINT,
        1,
        'right',
      )
    }
  }
  private picker(d: Ink, g: Run, seat: number, p: Pane) {
    const { w, crew, party } = g
    const mx = p.shared ? (seat % 2) * 320 : p.x + (p.w - 320) / 2,
      my = p.shared ? Math.floor(seat / 2) * 180 : p.y + (p.h - 180) / 2
    plate(d, mx + 5, my + 16, 310, 151, '#11132d', colors[crew.seats[seat]])
    text(d, 'P' + (seat + 1) + '   /   SWITCH ROCK', mx + 17, my + 26, IVORY)
    w.rocks.forEach((r, i) => {
      const x = mx + 12 + i * 75,
        id = crew.owner(i),
        active = crew.picker[seat] === i
      plate(d, x, my + 43, 71, 100, active ? '#443657' : '#212044', active ? GOLD : '#423858')
      const look = party[i].look
      rock(d, look, x + 35, my + 91, w.t, pose(r), 1, portraitScale(look, 40))
      text(d, id < 0 ? '•' : 'P' + (id + 1), x + 6, my + 48, colors[i])
      fit(d, party[i].name, x + 35, my + 101, 64, colors[i], 1, 'center')
      fit(d, laneName(g.def, r.lane), x + 35, my + 113, 64, IVORY, 1, 'center')
      const offered = id >= 0 && crew.want[id] === crew.seats[seat]
      const status = r.job || (r.park ? 'Parked' : id < 0 ? 'Free' : id === seat ? 'Yours' : 'Playing')
      fit(d, offered ? r.job || 'Swap?' : status, x + 35, my + 126, 64, offered ? GOLD : MINT, 1, 'center')
    })
    const owner = crew.owner(crew.picker[seat])
    const verb =
      owner < 0
        ? 'Take'
        : owner === seat
          ? 'Keep'
          : (crew.want[owner] === crew.seats[seat] ? 'Accept P' : 'Ask P') + (owner + 1)
    text(
      d,
      '← →  Choose    ' + replaceKeys('{a} ' + verb + '   {b} Cancel', this.layouts[seat], g.opt.mapping),
      mx + 160,
      my + 151,
      PALE,
      1,
      'center',
    )
  }
  private pane(d: Ink, g: Run, p: Pane, i: number) {
    const { w, def, crew } = g,
      r = w.rocks[p.id],
      seat = p.seat,
      focus = seat >= 0
    const worldW = p.w / p.s,
      worldH = p.h / p.s
    const cam = frame(g, p, this.cams.get(i))
    const { x, y, rise } = cam
    this.cams.set(i, cam)
    const t = g.opt.reduceMotion ? 0 : w.t,
      lane = r.lane
    this.signal.project(p, lane, x, y)
    d.save(p.x, p.y)
    d.clip(0, 0, p.w, p.h)
    d.save(0, 0, p.s)
    d.c.translate(-x, -y)
    d.save(0, -rise)
    background(d, def.scene, x, y + rise, worldW, worldH, t, lane)
    d.end()
    if (def.kind === 'spillway') drawTrail(d, g, x, worldW, t)
    if (def.kind === 'flood') floodScene(d, g, lane, t)
    if (def.kind === 'current') currentScene(d, g, lane, t)
    if (def.kind === 'rain') rainScene(d, g, lane, t)
    if (def.kind === 'proof') proofScene(d, g, lane, t)
    if (def.kind === 'parade') riverParty(d, g, t)
    if (def.scene === 'office') office(d, x, worldW)
    if (def.kind === 'encore') riverHome(d, g, t)
    if (def.scene === 'gallery') galleryScene(d, g, lane, t, p.id)
    if (def.kind === 'delivery') deliveryScene(d, g, lane, t)
    if (def.kind === 'rail') junctionScene(d, g, lane, t, p.w === 640)
    if (def.kind === 'lens') invoiceScene(d, g, lane, t)
    if (['water', 'catch', 'ride'].includes(def.kind)) riverScene(d, g, lane, t)
    if (!g.arc) {
      terrainScene(d, g, lane, t)
      sortingScene(d, g, lane, t)
      nightScene(d, g, lane, t)
    }
    if (def.kind === 'basalt') basaltScene(d, g, lane, t)
    else for (const q of g.ground(lane)) if (q.end > x - 8 && q.x < x + worldW + 8) platform(d, q, def.scene)
    if (def.kind === 'radio') radioScene(d, g, lane, p.mini)
    if (!g.arc && !g.outing) treasures(d, g, lane, t)
    if (w.solved && !g.logic.after) {
      const lastSurface = g.ground(lane).find((q) => q.end === def.length)
      flag(d, def.length - 36, lastSurface ? lastSurface.y + lastSurface.rise : 136, t)
    }
    const below = footBadges.has(def.kind)
    const floating = def.kind === 'parade' && !!w.step
    const tags: Tag[] = []
    // Draw a tight row from one side so two neighbors can't both cover
    // the middle companion. Keep the player for this view in front.
    const layer = (id: number) => (id === r.id ? 2 : crew.owner(id) >= 0 ? 1 : 0)
    const party = w.rocks
      .filter((a) => a.lane === lane && a.x > x - 28 && a.x < x + worldW + 28)
      .sort((a, b) => layer(a.id) - layer(b.id) || a.x - b.x)
    for (const q of party) {
      const owner = crew.owner(q.id),
        present = owner >= 0,
        glow = crew.glow[q.id]
      if (['circuit', 'lens', 'ledger'].includes(def.kind) && q.x > 38 && q.x < 193 && q.id !== r.id)
        d.alpha(0.31)
      if (g.arc?.family === 1 && !present && q.id !== r.id) d.alpha(0.65)
      const aboard = w.solved && def.lanes > 1 && !present && q.roll
      if (q.ground) d.oval(q.x, q.y + 1, 14, 2, '#160f29af')
      if (aboard) {
        d.r(q.x - 18, q.y - 6, 36, 6, NIGHT)
        d.r(q.x - 17, q.y - 5, 34, 3, GOLD)
        for (const offset of [-12, 12]) {
          d.oval(q.x + offset, q.y, 3, 3, NIGHT)
          d.oval(q.x + offset, q.y, 1, 1, PALE)
        }
      }
      if (glow || q.job) d.halo(q.x, q.y - 13, 27, colors[q.id], q.job ? 0.44 : 0.29)
      if (q.inv && !g.opt.reduceFlashes && w.t % 10 > 6) d.alpha(0.64)
      const act =
        w.celebrate > 0
          ? 'cheer'
          : aboard
            ? 'wave'
            : def.kind === 'catch' && w.t < q.id * 13
              ? 'sleep'
              : pose(q)
      const hop = w.celebrate ? Math.abs(Math.sin(w.celebrate * 0.117)) * 9 : 0
      rock(
        d,
        g.party[q.id].look,
        q.x,
        q.y - hop - (aboard ? 5 : 0),
        w.t + q.id * 23,
        act,
        q.face,
        1,
        g.opt.outlines,
      )
      d.alpha(1)
      if (g.arc?.bubbles[q.id]) bubble(d, q)
      const air = clearance(g, q.id)
      if (!floating && ((present && !p.mini) || q.job || glow)) {
        const top = below
          ? Math.min(q.y + 8, y + worldH - 14)
          : Math.max(y + (p.shared ? 32 : 24), q.y - air - hop)
        tags.push({ id: q.id, seat: owner, x: round(q.x), y: round(top) })
      }
      if (def.kind === 'fight' && present)
        for (let hp = 0; hp < q.hp; hp++) d.r(q.x - 7 + hp * 6, q.y + 6, 5, 3, ROSE)
      if (q.park) label(d, 'Stay', q.x, q.y - air - 12, MINT)
      if (q.job) d.r(q.x - 11, q.y + 4, 23, 2, MINT)
      if (glow && !p.mini) gleam(d, q.x - 18, q.y - 28, round(2 + 1.8 * Math.sin(t * 0.23)), IVORY)
    }
    if (def.kind === 'parade') launch(d, g, t)
    if (def.kind === 'send') parcelFront(d, g, lane, t)
    if (def.kind === 'encore') riverKnock(d, g)
    if (def.scene === 'gallery') galleryFront(d, g, lane, t)
    if (def.kind === 'delivery') deliveryFront(d, g, lane, t)
    for (const s of g.sparks) {
      if (s.lane !== lane) continue
      const k = s.t / s.life,
        X = s.x + s.dx * s.t * 0.58,
        Y = s.y + s.dy * s.t + 0.085 * s.t * s.t
      if (s.kind === 'star' || s.kind === 'note') gleam(d, X, Y, 2.4 * (1 - k), GOLD)
      else d.r(X, Y, 2, 2, s.kind === 'drop' ? '#83eaff' : IVORY)
    }
    if (def.kind === 'rail' && w.track.time) lantern(d, g, lane, t)
    drawTags(d, tags, x, x + worldW, below)
    d.end()
    if (!p.shared && p.h === 360) {
      const c = colors[r.id],
        name = laneName(def, lane)
      if (def.kind !== 'rail') label(d, name, p.w - width(name) / 2 - 17, 16, c)
    }
    if (!p.shared && p.h < 360) {
      const c = colors[r.id]
      d.r(0, 0, p.w, 2, NIGHT)
      d.r(0, p.h - 2, p.w, 2, NIGHT)
      d.r(0, 0, 2, p.h, NIGHT)
      d.r(p.w - 2, 0, 2, p.h, NIGHT)
      d.r(2, 2, p.w - 4, 1, focus ? c : '#56466f')
      const name = (focus ? 'P' + (seat + 1) + ' ' : '') + g.party[r.id].name
      const suffix =
        def.kind === 'rail' ? laneName(def, lane) + (r.job ? ' • Set' : '') : r.job || laneName(def, lane)
      const badge = Math.min(p.w - 14, width(name) + width(suffix) + 32)
      // The circuit title is directly under the left edge of a quarter
      // view. Keep its header on the opposite side, even during a hint.
      const headerY = p.y === 180 ? (g.arc || g.noticeTime || w.pin ? 16 : 12) : 5
      let corner = def.kind === 'circuit' && !p.mini ? p.w - 6 - badge : 6
      if (!p.mini && (def.kind === 'delivery' || def.kind === 'send' || def.kind === 'basalt')) {
        const nearTop = party.filter((q) => q.y - y < headerY + 14 + 86)
        // When a player jumps into a corner the header can use the
        // opposite one, or the space between two simultaneous jumps.
        const clear = (at: number) => nearTop.every((q) => q.x - x < at - 25 || q.x - x > at + badge + 25)
        corner = [6, p.w - 6 - badge, (p.w - badge) / 2].find(clear) ?? corner
      }
      d.save(corner, headerY)
      plate(d, 0, 0, badge, 14, NIGHT, focus ? c : '#51436f')
      emblem(d, r.id, 8, 7, 3, c)
      text(d, name, 15, 3, c)
      const divider = 19 + width(name)
      d.r(divider, 3, 1, 8, '#635775')
      fit(d, suffix, divider + 5, 3, badge - divider - 10, r.job ? MINT : IVORY)
      d.end()
    }
    if (def.kind === 'rail' && !p.mini)
      diagram(d, g, lane, p.w - 56, p.h === 360 ? 14 : p.y === 180 && (g.noticeTime || w.pin) ? 20 : 8)
    if (w.ping.time && (lane === w.ping.from || lane === w.ping.to)) {
      const glow = g.opt.reduceFlashes ? 1 : Math.sin(t / 7)
      d.r(3, 3, 2, p.h - 5, MINT)
      gleam(d, 5, p.h / 2, round(3 + glow), IVORY)
    }
    if (!p.mini && !w.dialogue.length) {
      const prompts: { x: number; y: number; half: number; hint: string }[] = []
      for (const q of party) {
        const owner = crew.owner(q.id)
        if (owner < 0 || (!p.shared && q !== r) || (floating && owner !== crew.first)) continue
        const hint = replaceKeys(g.prompt(q), this.layouts[owner], g.opt.mapping)
        if (hint) {
          let xx = floating
            ? p.w / 2
            : clamp((q.x - x) * p.s, width(hint) / 2 + 11, p.w - width(hint) / 2 - 11)
          const half = width(hint) / 2 + 7
          if (below && p.h === 180) {
            // This fourteen-pixel strip clears the badges at 139–149
            // and the off-duty crew portraits starting at 165.
            plate(d, xx - half + 2, 151, half * 2 - 4, 13, NIGHT, GOLD, 2)
            text(d, hint, xx, 154, GOLD, 1, 'center')
            continue
          }
          let row =
            floating && !g.noticeTime && !w.pin
              ? p.h - 24
              : below
                ? 300
                : g.arc || ['fork', 'sorter', 'encore'].includes(def.kind)
                  ? p.h === 360
                    ? 282
                    : 144
                  : Math.max(p.shared ? 57 : 30, (q.y - y - clearance(g, q.id) - 15) * p.s)
          if (def.kind === 'basalt') {
            // A teammate may still be one step below the rising camera.
            // Move the hint along the ledge instead of hiding their face.
            const low = party.filter((r) => (r.y - y) * p.s >= row - 8).map((r) => round((r.x - x) * p.s))
            const gap = half + 22 * p.s
            const clear = (at: number) => low.every((x) => Math.abs(x - at) >= gap)
            if (!clear(xx)) {
              const spots = low
                .flatMap((x) => [x - gap, x + gap])
                .filter((at) => at >= half + 6 && at <= p.w - half - 6 && clear(at))
                .sort((a, b) => Math.abs(a - xx) - Math.abs(b - xx))
              if (spots.length) xx = spots[0]
              else {
                // Both rocks are low and spread apart. Use the empty sky.
                xx = p.w - half - 7
                row = p.h === 360 ? 44 : p.y === 180 ? 20 : 9
              }
            }
          }
          const overlaps = (a: (typeof prompts)[number]) =>
            Math.abs(a.x - xx) < a.half + half && Math.abs(row - a.y) < 20
          if (prompts.some((a) => overlaps(a) && a.hint === hint)) continue
          const step = row > 126 ? -20 : 20
          while (prompts.some(overlaps)) row += step
          prompts.push({ x: xx, y: row, half, hint })
          label(d, hint, xx, row, GOLD)
        }
      }
    }
    d.end()
  }
}
