import { souvenirs } from '../collection.ts'
import { Ink, GOLD, IVORY, NIGHT, MINT, PALE, colors, gem, emblem } from '../art/ink.ts'
import { NameBox } from './name.ts'
import { joinPrompt, button, footer, ticket, backdrop, vertical, horizontal } from './panels.ts'
import { text, plate, fit } from '../art/type.ts'

import { rock, headroom, portraitScale, type Pose } from '../art/rock.ts'
import {
  categories,
  parts,
  pretty,
  shuffleLook,
  sets,
  preset,
  paint,
  type Part,
  type Look,
} from '../looks.ts'
import { K, directions, MenuRepeat, type Input } from '../input.ts'
import { wardrobeKey } from '../saves.ts'
import { four, copy, wrap } from '../util.ts'
import { body, pose, slab } from '../play/world.ts'
import { physics } from '../play/motion.ts'
import { platform } from '../art/backdrop.ts'
import type { App } from '../app.ts'
const actions = ['Preset', 'Name', 'Test slope', 'Favorites', 'Pose']
const options = [...actions, ...categories.map((k) => pretty[k])]
const poses: Pose[] = ['idle', 'wave', 'cheer', 'jump', 'roll', 'brace', 'hit']
const slope = [slab(0, 82, 105), slab(82, 164, 105, 'slope', 26), slab(164, 303, 131)]
const editor = (id: number) => ({
  id,
  repeat: new MenuRepeat(),
  row: 0,
  set: 0,
  fav: 0,
  pose: 0,
  locked: [] as Part[],
  undo: [] as { look: Look; set: number; favorite: boolean }[],
  preview: undefined as { look: Look; index: number; load: boolean } | undefined,
  name: undefined as NameBox | undefined,
  practice: false,
  dummy: body(id, 0, 49, 105),
})
export class Closet {
  from: App['mode'] = 'home'
  hats = souvenirs()
  editors = four((i) => editor(i))
  favorites: Look[] = []
  ready = new Set<number>()
  // A visit lends the editor, never the player's rock or gameplay seat.
  visiting = four(() => -1)
  private choice = four(() => -1)
  announcement = ''
  life = 0
  open(app: App, from: App['mode']) {
    this.from = from
    app.cue = 'tailor'
    app.enter('closet')
    this.ready.clear()
    this.visiting.fill(-1)
    this.choice.fill(-1)
    this.life = 0
    this.editors = four((i) => editor(i))
    this.hats = souvenirs(app.journey?.f)
    this.favorites = app.files.presets().favorites
  }
  available(a: App) {
    return [0, 1, 2, 3].filter((id) => a.crew.owner(id) < 0 && !this.visiting.includes(id))
  }
  private focus(a: App, seat: number) {
    return this.visiting[seat] >= 0 ? this.visiting[seat] : a.crew.seats[seat]
  }
  private menu(a: App, seat: number) {
    return [a.crew.seats[seat], ...this.available(a), ...(seat === a.crew.first ? [-1] : [])]
  }
  private visit(a: App, seat: number, id: number) {
    if (id === a.crew.seats[seat]) {
      this.ready.delete(seat)
      this.visiting[seat] = -1
    } else {
      this.ready.add(seat)
      this.visiting[seat] = id
    }
    a.ui('switch')
  }
  private reconcile(a: App) {
    // New arrivals get a free editor first. A full house always makes room
    // for a real player, even if the last spare was trying on a hat.
    for (let seat = 0; seat < 4; seat++) {
      const mine = a.crew.seats[seat]
      const id = this.visiting[seat]
      if (mine < 0) this.ready.delete(seat)
      if (id >= 0 && (mine < 0 || a.crew.owner(id) >= 0)) {
        this.visiting[seat] = -1
        this.choice[seat] = mine
        if (a.crew.owner(id) >= 0) {
          const e = this.editors[id]
          e.name = e.preview = undefined
          e.practice = false
          this.toast(a.party[id].name + ' has a new player')
        }
      }
      if (
        this.choice[seat] >= 0 &&
        this.choice[seat] !== mine &&
        (a.crew.owner(this.choice[seat]) >= 0 || this.visiting.includes(this.choice[seat]))
      )
        this.choice[seat] = mine
    }
    for (const e of this.editors) {
      if (a.crew.owner(e.id) < 0 && !this.visiting.includes(e.id)) {
        e.name = e.preview = undefined
        e.practice = false
      }
    }
  }
  type(app: App, v: string) {
    // Both keyboard seats share one text input. Give the open box the letters
    // even when its player joined with H, leaving other gamepads independent.
    const seat = app.crew.people.find(
      (i) => this.editors[this.focus(app, i)].name && (i === 0 || app.layouts[i] === 'second'),
    )
    if (seat === undefined) return false
    const id = this.focus(app, seat)
    const e = this.editors[id],
      box = e.name!
    if ((v === 'Enter' && box.cursor === 39) || v === 'Escape') {
      if (v === 'Enter') app.party[id].name = box.done()
      e.name = undefined
      app.gated = true
      return true
    }
    return box.type(v)
  }
  persist(a: App) {
    const party = a.journey ? a.files.presets().party : a.party
    a.files.write(wardrobeKey, JSON.stringify({ version: 1, party, favorites: this.favorites }))
    if (a.journey) a.save()
  }
  toast(s: string) {
    this.announcement = s
    this.life = 115
  }
  handle(a: App, pads: Input[]) {
    if (this.life) this.life--
    const { crew } = a
    this.reconcile(a)
    let finish = false
    for (const s of crew.people) {
      const mine = crew.seats[s],
        id = this.focus(a, s),
        e = this.editors[id],
        choosing = this.ready.has(s) && id === mine,
        f = e.repeat.read(pads[s], choosing || e.name || e.preview || e.practice ? 0 : directions),
        p = a.party[id],
        x = horizontal(f),
        y = vertical(f)
      if (e.name) {
        const reply = e.name.input(f)
        if (reply !== undefined) {
          if (reply) p.name = reply
          e.name = undefined
          a.gated = true
        }
        continue
      }
      if (e.practice) {
        if (f.press & (K.b | K.menu)) {
          e.practice = false
          a.ui('back')
          a.gated = true
          continue
        }
        const c = physics(e.dummy, f, slope, 303, a.opt, [])
        if (c.jumped) a.ui('jump')
        if (c.landed) a.ui('land')
        continue
      }
      if (!f.press) continue
      const put = (v: Look, favorite = false) => {
        e.undo.push({ look: copy(p.look), set: e.set, favorite })
        if (e.undo.length > 32) e.undo.shift()
        for (const k of e.locked) v[k] = p.look[k]
        p.look = v
        a.ui(favorite ? 'yes' : 'move')
      }
      if (e.preview) {
        const preview = e.preview
        if (f.press & (K.b | K.menu)) {
          e.preview = undefined
          a.ui('back')
        } else if (x || y) {
          preview.load = !preview.load
          a.ui('move')
        } else if (f.press & K.a) {
          if (preview.load) {
            put(preview.look, true)
            this.toast(p.name + '   •   Favorite loaded    ' + a.key('{roll} Undo', s))
          } else a.ui('back')
          e.preview = undefined
        }
        continue
      }
      if (f.press & K.menu && s === crew.first) {
        finish = true
        continue
      }
      if (f.press & K.roll) {
        const previous = e.undo.pop()
        if (previous) {
          p.look = previous.look
          e.set = previous.set
          if (previous.favorite) this.toast(p.name + '   •   Favorite undone')
          a.ui('back')
        }
        continue
      }
      if (f.press & (K.prev | K.next)) {
        const direction = f.press & K.prev ? -1 : 1
        const free = this.available(a)
        for (let step = 1; step < 4; step++) {
          const target = wrap(id + step * direction, 4)
          if (target === mine || free.includes(target)) {
            this.visit(a, s, target)
            break
          }
        }
        continue
      }
      if (choosing) {
        const menu = this.menu(a, s)
        const selected = this.choice[s]
        if (!menu.includes(selected)) {
          this.choice[s] = mine
          a.ui('no')
        } else if (f.press & K.b) this.visit(a, s, mine)
        else if (x || y) {
          this.choice[s] = menu[wrap(menu.indexOf(selected) + (x || y), menu.length)]
          a.ui('move')
        } else if (f.press & K.a) {
          if (selected < 0) finish = true
          else this.visit(a, s, selected)
        }
        continue
      }
      if (f.press & K.b) {
        this.ready.add(s)
        this.visiting[s] = -1
        this.choice[s] = mine
        a.ui('select')
        continue
      }
      if (f.press & K.hit) {
        const l = shuffleLook(p.look, e.locked)
        l.hat = this.hats[Math.floor(Math.random() * this.hats.length)]
        put(l)
        e.pose = 2
      }
      if (f.press & K.ping) {
        if (this.favorites.length === 6) this.favorites.shift()
        this.favorites.push(copy(p.look))
        e.fav = this.favorites.length - 1
        this.toast(p.name + ' saved favorite ' + this.favorites.length + ' of 6')
        a.ui('yes')
        this.persist(a)
      }
      if (y) {
        e.row = wrap(e.row + y, options.length)
        a.ui('move')
      }
      const k = categories[e.row - actions.length],
        confirm = !!(f.press & K.a)
      if (k) {
        if (x) {
          if (k === 'hat')
            put({
              ...p.look,
              hat: this.hats[wrap(Math.max(0, this.hats.indexOf(p.look.hat)) + x, this.hats.length)],
            })
          else put({ ...p.look, [k]: wrap(p.look[k] + x, parts[k].length) })
        }
        if (confirm) {
          if (e.locked.includes(k)) e.locked.splice(e.locked.indexOf(k), 1)
          else e.locked.push(k)
          a.ui('select')
        }
      } else if (confirm || x) {
        switch (e.row) {
          case 0:
            {
              const next = wrap(e.set + (x || 1), sets.length)
              put(preset(next, id))
              e.set = next
            }
            break
          case 1:
            if (confirm) e.name = new NameBox(p.name, p.name, 9)
            break
          case 2:
            if (confirm) {
              e.practice = true
              e.dummy = body(id, 0, 49, 105)
              a.ui('select')
            }
            break
          case 3:
            if (this.favorites.length) {
              e.fav = wrap(e.fav + x, this.favorites.length)
              if (confirm) {
                // Freeze the exact preview, even if a friend rotates the rack.
                const look = copy(this.favorites[e.fav])
                for (const part of e.locked) look[part] = p.look[part]
                e.preview = { look, index: e.fav, load: false }
              }
              a.ui('move')
            } else this.toast(a.key('{ping}  Save your first favorite', s))
            break
          case 4:
            e.pose = wrap(e.pose + (x || 1), poses.length)
            break
        }
      }
    }
    if (finish) this.done(a)
  }
  private done(a: App) {
    this.persist(a)
    a.cue = this.from === 'home' ? 'title' : 'camp'
    a.enter(this.from)
    a.ui('select')
  }
  draw(d: Ink, a: App) {
    const { crew } = a,
      t = a.opt.reduceMotion ? 0 : a.frames
    backdrop(d, t)
    const ids = crew.people.map((s) => crew.seats[s])
    ids.push(...[0, 1, 2, 3].filter((i) => !ids.includes(i)))
    ids.forEach((id, i) => {
      const visitor = this.visiting.indexOf(id),
        owner = visitor >= 0 ? visitor : crew.owner(id),
        on = owner !== -1,
        e = this.editors[id],
        p = a.party[id],
        c = colors[id]
      const key = (s: string) => a.key(s, on ? owner : crew.first)
      const x = 6 + (i % 2) * 317,
        y = 6 + Math.floor(i / 2) * 161
      d.save(x, y)
      ticket(d, 0, 0, 311, 156, on, c)
      if (e.name) {
        e.name.draw(d, 10, 10, 1)
        d.end()
        return
      }
      if (e.practice) {
        d.save(4, 0)
        d.clip(0, 5, 303, 146)
        d.gradient(0, 5, 303, 147, ['#211b40', '#573768', '#e67a66'], 3)
        // Follow high jumps inside the small card, below its fixed controls.
        const lift = Math.max(0, 28 + headroom(p.look) * 1.06 - e.dummy.y)
        d.save(0, lift)
        for (const s of slope) platform(d, s, 'river')
        for (const X of [16, 259, 269]) gem(d, X, X === 16 ? 105 : 131, 4, X % 2 ? 24 : 18, c, 3)
        rock(d, p.look, e.dummy.x, e.dummy.y, a.frames, pose(e.dummy), e.dummy.face, 1, a.opt.outlines)
        d.end()
        fit(d, key('Test slope    {a} Jump    {roll} Roll    {b} Back'), 15, 15, 284, IVORY)
        d.end()
        d.end()
        return
      }
      d.r(8, 8, 105, 139, NIGHT)
      d.halo(57, 78, 63, c, 0.27)
      d.oval(59, 124, 39, 7, '#52334e')
      d.oval(59, 121, 39, 6, '#b07658')
      d.oval(59, 120, 36, 5, '#6d4753')
      d.oval(59, 122, 30, 3, '#272344')
      const anim = poses[e.pose],
        dy = anim === 'jump' ? Math.abs(Math.sin(t * 0.068)) * 17 : 0
      const scale = portraitScale(p.look, anim === 'jump' ? 72 : 94, 1.88)
      rock(d, p.look, 59, 121 - dy, t + id * 34, anim, 1, scale, a.opt.outlines)
      emblem(d, id, 19, 19, 5, c)
      fit(d, on ? 'P' + (owner + 1) + '  /  ' + p.name : p.name, 32, 15, 76, c, 1)
      const ready = on && visitor < 0 && this.ready.has(owner)
      text(
        d,
        ready ? 'READY' : visitor >= 0 ? 'HELPING' : on ? 'FITTING' : 'OFF DUTY',
        60,
        134,
        on ? MINT : PALE,
        1,
        'center',
      )
      if (e.preview) {
        const { index, look, load } = e.preview
        fit(d, 'Load favorite ' + (index + 1) + '?', 210, 15, 179, GOLD, 1.5, 'center')
        d.halo(210, 73, 53, c, 0.2)
        d.oval(210, 96, 30, 4, NIGHT)
        const zoom = portraitScale(look, 65, 1.52)
        rock(d, look, 210, 96, t, 'idle', 1, zoom, a.opt.outlines)
        button(d, 121, 104, 85, 22, 'Keep', !load)
        button(d, 211, 104, 85, 22, 'Load', load)
        fit(d, key('← → Choose   {a} OK   {b} Back'), 210, 136, 179, IVORY, 1, 'center')
      } else if (ready) {
        const other = this.visiting[owner]
        if (other >= 0) {
          text(d, 'All set', 211, 38, MINT, 2, 'center')
          fit(d, 'Fitting ' + a.party[other].name, 211, 75, 178, IVORY, 1.5, 'center')
          fit(d, key('{b} Return here'), 211, 108, 175, PALE, 1, 'center')
        } else {
          const menu = this.menu(a, owner)
          const top = 73 - menu.length * 12
          menu.forEach((i, j) => {
            const label = i < 0 ? 'Done' : i === id ? 'Edit mine' : 'Fit ' + a.party[i].name
            button(d, 125, top + j * 24, 170, 21, label, this.choice[owner] === i, 1.5)
          })
          fit(
            d,
            owner === crew.first ? key('↑ ↓ Choose    {a} Select') : 'P' + (crew.first + 1) + ' selects Done',
            210,
            135,
            178,
            MINT,
            1,
            'center',
          )
        }
      } else if (on) {
        for (let j = -2; j <= 2; j++) {
          const idx = wrap(e.row + j, options.length),
            k = categories[idx - actions.length]
          const Y = 15 + (j + 2) * 23
          const value =
            idx === 0
              ? sets[e.set]
              : idx === 1
                ? p.name
                : idx === 2
                  ? 'Play'
                  : idx === 3
                    ? this.favorites.length
                      ? e.fav + 1 + ' / ' + this.favorites.length
                      : 'Empty'
                    : idx === 4
                      ? poses[e.pose]
                      : parts[k][p.look[k]]
          if (j === 0) plate(d, 117, Y - 6, 186, 21, '#583851', GOLD)
          fit(
            d,
            (k && e.locked.includes(k) ? '◆ ' : '') + options[idx],
            122,
            Y + 1,
            77,
            j === 0 ? GOLD : PALE,
          )
          fit(d, value, 292, Y, 87, j === 0 ? IVORY : PALE, j === 0 ? 1.5 : 1, 'right')
          if (k && ['base', 'vein', 'crystal', 'fabric'].includes(k)) d.r(204, Y, 7, 7, paint[p.look[k]])
        }
        const action =
          e.row >= 5
            ? e.locked.includes(categories[e.row - 5])
              ? 'Unlock'
              : 'Lock'
            : e.row === 3
              ? 'Preview'
              : 'Use'
        fit(
          d,
          key((e.row === 3 ? '← → Browse' : '← → Edit') + '   {a} ' + action + '   {roll} Undo'),
          122,
          137,
          178,
          IVORY,
        )
      } else {
        text(d, p.name, 211, 28, c, 2, 'center')
        fit(
          d,
          parts.mineral[p.look.mineral] + '  /  ' + parts.shape[p.look.shape],
          211,
          55,
          171,
          IVORY,
          1.5,
          'center',
        )
        text(d, parts.hat[p.look.hat], 211, 75, PALE, 1, 'center')
        text(d, key('{prev} {next} Fit this rock'), 211, 105, MINT, 1, 'center')
        fit(d, joinPrompt(a), 211, 122, 164, PALE, 1, 'center')
      }
      d.end()
    })
    const naming = crew.people.find((s) => this.editors[this.focus(a, s)].name)
    const tips = '{b} Ready    P' + (crew.first + 1) + ' {menu} Done'
    const prompt =
      naming === undefined
        ? a.key('{hit} Shuffle    {ping} Save favorite    {prev} {next} Fit crew    ' + tips)
        : a.key(
            this.editors[this.focus(a, naming)].name!.hint(['keys', 'second'].includes(a.layouts[naming])),
            naming,
          )
    footer(d, this.life && naming === undefined ? this.announcement : prompt)
  }
}
