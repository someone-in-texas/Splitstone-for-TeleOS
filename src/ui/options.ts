import type { App } from '../app.ts'
import { K, commandNames, padActions, keyName, directions, MenuRepeat, type Input } from '../input.ts'
import { initialOptions, type Options } from '../settings.ts'
import { prefKey } from '../saves.ts'
import { Ink, PALE, GOLD, IVORY, MINT, colors } from '../art/ink.ts'
import { text, fit, block, plate } from '../art/type.ts'
import { wrap, clamp } from '../util.ts'
import { backdrop, heading, vertical, horizontal, move, footer, button, onOff, ticket } from './panels.ts'
import { portraitScale, rock } from '../art/rock.ts'
type Tab = 'Controls' | 'Audio' | 'Access' | 'Remap' | 'Players'
const pages: Tab[] = ['Controls', 'Audio', 'Access', 'Remap', 'Players']
const alternate = [
  'I J K L move',
  'H jump',
  'Y use',
  'U strike',
  'O roll',
  'N M switch',
  'P ping',
  '[ view',
  '] menu',
]
const assist = ['Standard', 'Gentle', 'Generous'],
  hints = ['Off', 'On request', 'Auto + manual']
type Setting = [Exclude<keyof Options, 'mapping'>, string, string]
const audio: Setting[] = [
  ['music', 'Music', 'One score for the whole TV.'],
  ['effects', 'Effects', 'Impacts, machinery and puzzle clues.'],
  ['ui', 'Menus', 'Sounds for menu choices.'],
  ['vibration', 'Vibration', 'Short, gentle pulses on supported pads.'],
]
const access: Setting[] = [
  ['outlines', 'Strong outlines', 'Add a light edge around every rock.'],
  ['large', 'Larger text', 'Enlarge objectives and hints.'],
  ['reduceMotion', 'Reduced motion', 'Limit background motion, jumping effects and camera drift.'],
  ['reduceFlashes', 'Reduced flashes', 'Limit flicker after impacts and pings.'],
  ['dialogue', 'Wait for dialogue', 'Wait for a button before closing each speech bubble.'],
  ['assist', 'Platform assist', 'Extra time after a ledge and higher jumps. Separate Arcade records.'],
  ['hints', 'Hints', 'Choose Ask for a clue from Pause. Auto adds hints after a wait.'],
  ['split', 'Always split', 'Keep multiplayer views separate on open ground.'],
  ['toggle', 'Toggle holds', 'Tap to roll. Tap again to stop. Up + shoulder opens the picker.'],
]
const settingsFor = (tab: Tab) => (tab === 'Audio' ? audio : tab === 'Access' ? access : [])
const resetLabel = 'Reset to defaults'
export class OptionsPanel {
  private repeat = new MenuRepeat()
  tab = 0
  // The strip owns left/right until a deliberate Down enters the page.
  row = -1
  from: App['mode'] = 'home'
  selected = -1
  private reset?: 'Cancel' | 'Reset'
  open(a: App, from: App['mode'], tab = 0) {
    this.from = from
    this.tab = tab
    // The direct Players shortcut opens its action row on Return.
    this.row = pages[tab] === 'Players' ? 0 : -1
    this.selected = -1
    this.reset = undefined
    a.enter('options')
  }
  private playerMenu(a: App) {
    const overview =
      this.from === 'pause' && a.run && !a.run.logic.drive
        ? [a.crew.overview ? 'Normal view' : 'Four views']
        : []
    return ['Return', 'Leave my rock', ...overview, 'TeleOS controllers']
  }
  private enabled(a: App, item: string) {
    if (item === 'Leave my rock') return a.crew.count > 1
    if (item === 'TeleOS controllers') return !!globalThis.window?.TeleOS?.showControllers
    return true
  }
  private save(a: App) {
    a.files.write(prefKey, JSON.stringify({ version: 1, ...a.opt }))
  }
  private confirmReset(a: App, f: Input, tab: Tab) {
    if (f.press & K.b) {
      this.reset = undefined
      a.ui('back')
    } else if (horizontal(f)) {
      this.reset = this.reset === 'Cancel' ? 'Reset' : 'Cancel'
      a.ui('move')
    } else if (f.press & K.a && !(f.held & directions)) {
      if (this.reset === 'Reset') {
        const defaults = initialOptions()
        // The paused run also holds this options object.
        if (tab === 'Remap') a.opt.mapping = defaults.mapping
        else for (const [k] of settingsFor(tab)) Object.assign(a.opt, { [k]: defaults[k] })
        this.save(a)
        this.row = -1
        a.gated = true
        a.ui('select')
      } else a.ui('back')
      this.reset = undefined
    }
  }
  handle(a: App, pads: Input[], seat: number) {
    const tab = pages[this.tab],
      scroll =
        this.row < 0 || this.reset || tab === 'Players'
          ? 0
          : tab === 'Audio' && this.row < 3
            ? directions
            : K.up | K.down,
      f = this.repeat.read(pads[seat], scroll),
      key = f.press,
      o = a.opt
    if (this.reset) return this.confirmReset(a, f, tab)
    if (key & K.b) {
      if (this.selected >= 0) {
        this.selected = -1
        return
      }
      a.enter(this.from)
      a.ui('back')
      return
    }
    const x = horizontal(f),
      y = vertical(f)
    const stepTab = key & K.prev ? -1 : key & K.next ? 1 : this.row < 0 ? x : 0
    if (stepTab) {
      this.tab = wrap(this.tab + stepTab, pages.length)
      this.row = -1
      this.selected = -1
      a.ui('move')
      return
    }
    if (tab === 'Controls') return
    if (tab === 'Players') {
      for (const guest of a.crew.people) {
        if (guest !== seat && pads[guest].press & K.menu) {
          a.crew.leave(guest)
          a.rosterChanged()
          a.ui('back')
        }
      }
    }
    if (this.row < 0) {
      if (y > 0) {
        this.row = 0
        a.ui('move')
      }
      return
    }
    if (tab === 'Players') {
      if (y < 0) {
        this.row = -1
        a.ui('move')
        return
      }
      const menu = this.playerMenu(a)
      const step = move(f)
      if (step) {
        const start = this.row
        do this.row = wrap(this.row + step, menu.length)
        while (!this.enabled(a, menu[this.row]))
        if (this.row !== start) a.ui('move')
        return
      } else if (!this.enabled(a, menu[this.row])) {
        this.row = 0
        return
      }
      if (key & K.a) {
        const item = menu[this.row]
        if (item === 'Return') a.enter(this.from)
        else if (item === 'Leave my rock') {
          a.crew.leave(seat)
          a.rosterChanged()
          this.row = 0
        } else if (item === 'TeleOS controllers') globalThis.window?.TeleOS?.showControllers?.()
        else a.crew.overview = !a.crew.overview
        a.ui('select')
      }
      return
    }
    const rows = settingsFor(tab),
      end = tab === 'Remap' ? padActions.length : rows.length
    if (y) {
      this.row = this.row === end && y > 0 ? -1 : this.row + y
      if (this.row < 0) this.selected = -1
      a.ui('move')
      return
    }
    if (this.row === end) {
      if (key & K.a && !(f.held & directions)) {
        this.selected = -1
        this.reset = 'Cancel'
        a.ui('select')
      }
      return
    }
    if (tab === 'Remap') {
      if (key & K.a) {
        if (this.selected < 0) this.selected = this.row
        else {
          const s = this.selected,
            i = this.row
          ;[o.mapping[i], o.mapping[s]] = [o.mapping[s], o.mapping[i]]
          this.selected = -1
          this.save(a)
        }
        a.gated = true
        a.ui('select')
      }
    } else {
      const [k] = rows[this.row]
      const step = x || Number(!!(f.press & K.a))
      if (step) {
        if (k === 'music' || k === 'effects' || k === 'ui') {
          const next = key & K.a ? wrap(o[k] + 1, 11) : clamp(o[k] + step, 0, 10)
          if (next === o[k]) return
          o[k] = next
        } else if (k === 'vibration') o.vibration = 1 - o.vibration
        else if (k === 'hints' || k === 'assist') o[k] = wrap(o[k] + step, 3)
        else o[k] = !o[k]
        this.save(a)
        a.ui('select')
      }
    }
  }
  draw(d: Ink, a: App) {
    const t = a.opt.reduceMotion ? 0 : a.frames,
      o = a.opt,
      key = (s: string) => a.key(s),
      tab = pages[this.tab],
      inTabs = this.row < 0,
      rows = settingsFor(tab),
      onReset = this.row === (tab === 'Remap' ? padActions.length : rows.length) && tab !== 'Players'
    backdrop(d, t)
    heading(d, 'Splitstone  /  Options', tab)
    pages.forEach((s, i) => {
      const x = 53 + i * 108
      button(d, x, 57, 102, 24, s, this.tab === i && inTabs, 1.5)
      if (this.tab === i && !inTabs) d.r(x + 4, 78, 94, 3, MINT)
    })
    if (tab === 'Controls') {
      const list = [
        ['← →  ↑ ↓', 'Move and aim'],
        ['{a}', 'Jump / confirm'],
        ['{b}', 'Interact / release / back'],
        ['{hit}', 'Strike or pound in the air'],
        ['{roll}', 'Roll or brace'],
        ['{prev}  {next}', 'Tap to switch rocks'],
        ['{ping}', 'Ping and pin a clue'],
        ['{view}', 'All four views'],
        ['{menu}', 'Pause / reset / join'],
      ]
      ticket(d, 54, 95, 319, 214)
      list.forEach(([k, v], i) => {
        fit(d, key(k), 69, 109 + i * 22, 69, GOLD, 1.5)
        fit(d, v, 148, 109 + i * 22, 216, IVORY, 1.5)
      })
      text(d, 'LOCAL CO-OP', 396, 109, MINT, 1.5)
      block(
        d,
        'P' +
          (a.crew.first + 1) +
          ' leads menus and dialogue. Join on a free pad. ' +
          (o.toggle ? 'Up + shoulder to pick a rock.' : 'Hold a shoulder to pick a rock.') +
          ' Pick each other to swap.',
        396,
        131,
        185,
        IVORY,
        1,
      )
      text(d, 'KEYBOARD TWO', 396, 206, MINT, 1.5)
      block(d, alternate.join('   /   '), 396, 227, 185, PALE, 1)
    } else if (tab === 'Players') {
      for (let i = 0; i < 4; i++) {
        const x = 50 + 137 * i,
          id = a.crew.seats[i],
          on = id >= 0
        ticket(d, x, 99, 126, 105, on, colors[id] || GOLD)
        if (on) {
          const look = a.party[id].look
          rock(d, look, x + 63, 157, t, 'idle', 1, portraitScale(look, 52, 1.24))
          fit(d, 'P' + (i + 1) + '   ' + a.party[id].name, x + 63, 165, 107, colors[id], 1.5, 'center')
        } else text(d, 'Seat ' + (i + 1), x + 63, 135, PALE, 1.5, 'center')
        fit(
          d,
          on
            ? i === a.crew.first
              ? 'Leads menus'
              : 'Playing'
            : a.connected[i] || i < 2
              ? a.key('Press {a}', i)
              : 'Available',
          x + 63,
          186,
          106,
          on ? MINT : PALE,
          1,
          'center',
        )
      }
      const menu = this.playerMenu(a)
      menu.forEach((s, i) =>
        button(
          d,
          320 - (137 * menu.length) / 2 + 137 * i,
          224,
          132,
          30,
          s,
          this.row === i,
          1.5,
          !this.enabled(a, s),
        ),
      )
      text(d, 'Confirm to join. Guests can press Menu to leave.', 320, 280, PALE, 1.5, 'center')
    } else if (tab === 'Remap') {
      text(d, 'Select two actions to swap their pad buttons.', 320, 102, IVORY, 1.5, 'center')
      for (let i = 0; i <= padActions.length; i++) {
        const k = a.layouts[a.crew.first]
        const map = k === 'keys' || k === 'second' ? 'standard' : k
        const s =
          i === padActions.length
            ? resetLabel
            : (this.selected === i ? '◆ ' : '') +
              commandNames[i] +
              '    ' +
              keyName(padActions[i], map, o.mapping)
        button(d, 156, 120 + 22 * i, 328, 21, s, i === this.row, 1.5)
      }
      text(d, 'Keyboard shortcuts stay the same.', 320, 304, PALE, 1, 'center')
    } else {
      const sound = tab === 'Audio',
        off = sound ? 112 : 92,
        step = sound ? 36 : 20
      rows.forEach(([k, s], i) => {
        const y = off + i * step,
          v = o[k],
          on = i === this.row
        if (on) plate(d, 123, y - 4, 394, 19, '#433052', GOLD)
        text(d, s, 134, y, on ? GOLD : IVORY, 1.5)
        const show =
          k === 'assist'
            ? assist[o.assist]
            : k === 'hints'
              ? hints[o.hints]
              : typeof v === 'boolean' || k === 'vibration'
                ? onOff(!!v)
                : String(v)
        text(d, on ? '← ' + show + ' →' : show, 501, y, on ? MINT : PALE, 1.5, 'right')
        if (sound && i < 3)
          for (let n = 0; n < 10; n++) d.r(299 + n * 12, y + 3, 10, 5, n < Number(v) ? MINT : '#414267')
      })
      button(d, 208, sound ? 255 : 270, 224, 22, resetLabel, onReset)
      const hint = inTabs
        ? sound
          ? 'Set the volume and controller vibration.'
          : 'Adjust the view, controls and assists.'
        : onReset
          ? 'Restore only the settings on this page.'
          : rows[this.row][2]
      fit(d, hint, 320, 304, 582, PALE, 1.5, 'center')
    }
    if (this.reset) {
      d.r(0, 0, 640, 360, '#090c22d9')
      ticket(d, 114, 109, 412, 142, true)
      const page = tab === 'Remap' ? 'pad buttons' : tab
      text(d, 'Reset ' + page + ' to defaults?', 320, 131, GOLD, 2, 'center')
      const detail =
        tab === 'Remap' ? 'Keyboard controls stay the same.' : 'Other pages stay as you set them.'
      text(d, detail, 320, 163, IVORY, 1.5, 'center')
      button(d, 167, 196, 144, 30, 'Cancel', this.reset === 'Cancel')
      button(d, 329, 196, 144, 30, 'Reset', this.reset === 'Reset')
      footer(d, key('← → Choose    {a} Confirm    {b} Cancel'))
      return
    }
    footer(
      d,
      key(
        tab === 'Controls'
          ? '← → or {prev} {next} Tabs    {hit} Pocket guide    {b} Back'
          : inTabs
            ? '← → or {prev} {next} Tabs    ↓ Select a row    {b} Back'
            : tab === 'Players'
              ? '↑ Tabs    ← → Select    {a} Choose    {b} Back'
              : (this.row === 0 ? '↑ or {prev} {next} Tabs    ↓ Next' : '{prev} {next} Tabs    ↑ ↓ Select') +
                (tab === 'Remap' || onReset ? '    {a} Choose' : '    ← → Change') +
                '    {b} Back',
      ),
    )
  }
}
