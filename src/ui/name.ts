import { K, MenuRepeat, type Input } from '../input.ts'
import { cleanName } from '../saves.ts'
import { wrap } from '../util.ts'
import { Ink, IVORY, MINT, NIGHT } from '../art/ink.ts'
import { plate, fit, width } from '../art/type.ts'
import { button } from './panels.ts'
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
export class NameBox {
  private repeat = new MenuRepeat()
  value = ''
  limit = 14
  fallback = ''
  cursor = 39
  lower = false
  overwrite = true
  constructor(value: string, fallback: string, limit = 14) {
    // Start with the whole suggestion selected. The fallback only comes
    // back on confirmation, so erasing down to an empty field stays visible.
    this.value = value || fallback
    this.limit = limit
    this.fallback = fallback
  }
  // Physical typing returns Enter to OK. Picking letters and erasing with
  // a controller keep the cursor on the current key for the next press.
  type(key: string) {
    const typed = this.put(key)
    if (typed && key !== 'Shift') this.cursor = 39
    return typed
  }
  put(key: string) {
    if (key === 'Shift') return true
    if (key === 'Backspace') {
      this.value = this.overwrite ? '' : this.value.slice(0, -1)
      this.overwrite = false
      return true
    }
    if (key.length !== 1 || !cleanName(key, 1)) return false
    const v = cleanName((this.overwrite ? '' : this.value) + key, this.limit).trimStart()
    this.value = v
    this.overwrite = false
    return true
  }
  input(raw: Input) {
    const f = this.repeat.read(raw)
    if (f.press & K.menu) return false
    if (f.press & K.b) return false
    if (f.press & K.hit) this.put('Backspace')
    if (f.press & K.roll) this.lower = !this.lower
    if (f.press & K.next) this.cursor = 39
    if (f.press & K.prev) this.cursor = 0
    const x = this.cursor % 10,
      y = Math.floor(this.cursor / 10)
    if (f.press & 15)
      this.cursor =
        10 * wrap(y + (f.press & K.up ? -1 : f.press & K.down ? 1 : 0), 4) +
        wrap(x + (f.press & K.left ? -1 : f.press & K.right ? 1 : 0), 10)
    if (f.press & K.a) {
      if (this.cursor === 39) return this.done()
      if (this.cursor === 38) this.put('Backspace')
      else if (this.cursor === 37) this.lower = !this.lower
      else if (this.cursor === 36) this.put(' ')
      else {
        const k = letters[this.cursor]
        this.put(this.lower ? k.toLowerCase() : k)
        if (this.value.length === 1) this.lower = true
      }
    }
    return undefined
  }
  done() {
    return this.value.trim() || this.fallback
  }
  hint(keyboard: boolean) {
    if (!this.value)
      return keyboard
        ? 'Type a name    Enter Keep default    Esc Cancel'
        : '{a} Pick    OK keeps default    {b} Cancel'
    const erase = this.overwrite ? 'Clear' : 'Erase'
    if (keyboard)
      return (
        (this.overwrite ? 'Type to replace' : 'Type a name') +
        '    Backspace ' +
        erase +
        '    Enter OK    Esc Cancel'
      )
    return '{a} Pick    {next} OK    {hit} ' + erase + '    {roll} Case    {b} Cancel'
  }
  draw(d: Ink, x: number, y: number, scale = 1) {
    d.save(x, y, scale)
    plate(d, 0, 0, 292, 138, '#171932', '#6c5a82')
    if (this.overwrite) {
      const w = Math.min(260, width(this.value, 1.5)) + 8
      d.r(146 - w / 2, 6, w, 20, MINT)
      fit(d, this.value, 146, 10, 260, NIGHT, 1.5, 'center')
    } else {
      const caret = this.value.length < this.limit ? '_' : ''
      fit(d, this.value + caret, 146, 10, 260, IVORY, 1.5, 'center')
    }
    for (let i = 0; i < 40; i++) {
      const X = 7 + (i % 10) * 28,
        Y = 33 + Math.floor(i / 10) * 25
      const name =
        i < 36 ? (this.lower ? letters[i].toLowerCase() : letters[i]) : ['Sp', 'Aa', '←', 'OK'][i - 36]
      button(d, X, Y, 25, 21, name, this.cursor === i, 1.5)
    }
    d.end()
  }
}
