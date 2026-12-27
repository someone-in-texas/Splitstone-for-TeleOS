import { Files, journey, decode, maxBytes, type Journey, type Slot } from './saves.ts'
import { type Input, K } from './input.ts'
import { NameBox } from './ui/name.ts'
import { move, horizontal, vertical } from './ui/panels.ts'
import { wrap } from './util.ts'
import type { App } from './app.ts'
export type LibraryMode = 'grid' | 'name' | 'manage' | 'erase' | 'preview' | 'eraseAgain'
export function windowed() {
  return (
    typeof window === 'undefined' ||
    !(
      window.TeleOS?.fullscreen ||
      document.fullscreenElement ||
      document.documentElement.hasAttribute('data-teleos-fullscreen')
    )
  )
}
export class Library {
  files: Files
  rows: Slot[] = []
  slot = 0
  name?: NameBox
  mode: LibraryMode = 'grid'
  choice = 0
  incoming?: Journey
  problem = ''
  private request?: { slot: number }
  private modeStamp = ''
  constructor(files: Files) {
    this.files = files
  }

  // Click targets over the two canvas rows keep a native user gesture for
  // browsers that restrict file choosers and downloads to a pointer event.
  mount(app: App) {
    const el = document.getElementById('import') as HTMLInputElement
    el.addEventListener('cancel', () => {
      this.request = undefined
    })
    el.addEventListener('change', async () => {
      const file = el.files?.[0],
        request = this.request
      el.value = ''
      if (!file || !request) return
      const valid = () =>
        this.request === request &&
        request.slot === this.slot &&
        app.mode === 'files' &&
        this.mode === 'manage' &&
        windowed()
      try {
        if (file.size > maxBytes * 2) throw new Error()
        const text = await file.text()
        if (valid()) this.inspect(text)
      } catch {
        if (valid()) this.problem = 'Unreadable file. No changes made.'
      }
      if (this.request === request) this.request = undefined
    })
    for (const [id, label] of this.targets) {
      document.getElementById(id)!.addEventListener('click', () => {
        if (
          app.saving ||
          this.files.managed?.waiting ||
          app.mode !== 'files' ||
          this.mode !== 'manage' ||
          !windowed()
        )
          return
        const row = this.options().indexOf(label)
        if (row === -1) return
        this.choice = row
        app.ui('select')
        this.transferFile(label)
      })
    }
    const change = () => {
      this.request = undefined
      if (!windowed() && this.mode === 'preview') {
        this.mode = 'grid'
        this.incoming = undefined
        this.problem = 'Import cancelled in full screen. No changes made.'
      }
      this.sync(app)
    }
    window.addEventListener('teleos:fullscreenchange', change)
    document.addEventListener('fullscreenchange', change)
  }
  private targets = [
    ['read-file', 'Import here'],
    ['write-file', 'Export'],
  ] as const
  sync(app: App) {
    const active = app.mode === 'files' && this.mode === 'manage' && windowed()
    const stamp = active ? 'open' + this.slot : ''
    if (this.modeStamp === stamp) return
    this.modeStamp = stamp
    this.request = undefined
    for (const [id, label] of this.targets) {
      const button = document.getElementById(id)!
      const row = active ? this.options().indexOf(label) : -1
      button.hidden = row < 0
      if (row >= 0) button.style.top = (100 * (69 + row * 37)) / 360 + '%'
    }
  }
  private transferFile(label: string) {
    this.problem = ''
    if (!windowed()) {
      this.problem = 'Return to a window to transfer files.'
      return
    }
    const data = this.rows[this.slot].data
    if (label === 'Import here') {
      this.request = { slot: this.slot }
      document.getElementById('import')?.click()
    } else if (data) this.export(data)
  }
  inspect(data: string) {
    const v = decode(data)
    if (!v) {
      this.problem = 'Invalid Splitstone file. No changes made.'
      return false
    }
    if (!windowed() || (this.files.managed && (this.rows[this.slot]?.data || this.rows[this.slot]?.damaged)))
      return false
    this.incoming = v
    this.problem = ''
    this.mode = 'preview'
    this.choice = 0
    return true
  }
  open(app: App) {
    this.rows = this.files.readAll()
    this.incoming = undefined
    this.request = undefined
    this.problem = ''
    this.mode = 'grid'
    app.enter('files')
  }
  options() {
    const row = this.rows[this.slot]
    if (this.files.managed && row.damaged) return ['Protected in Save Data']
    if (this.files.managed && row.data)
      return ['Continue', 'Camp and route map', 'Rename', 'Export', 'Erase file']
    return row.data
      ? ['Continue', 'Camp and route map', 'Rename', 'Export', 'Import here', 'Erase file']
      : row.damaged
        ? ['Import here', 'Erase file']
        : ['New campaign', 'Import here']
  }
  export(f: Journey) {
    if (!windowed()) return
    try {
      const a = document.getElementById('download') as HTMLAnchorElement
      const url = URL.createObjectURL(new Blob([JSON.stringify(f)], { type: 'application/json' }))
      a.href = url
      a.download = 'Splitstone-' + f.name.replace(/[^a-zA-Z0-9-]/g, '-') + '.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch {
      this.problem = 'Export unavailable in this window.'
    }
  }
  handle(app: App, f: Input) {
    const m = move(f),
      data = this.rows[this.slot].data
    const desktop = () => {
      if (
        windowed() &&
        (f.keyboardConfirm ||
          (f.keyboardConfirm === undefined && !this.files.managed && !globalThis.window?.TeleOS))
      )
        return true
      this.problem = 'Use a keyboard or mouse in a window.'
      return false
    }
    const failed = () => {
      this.mode = 'grid'
      this.rows = this.files.readAll()
      this.problem = 'Could not confirm the save. Export before closing.'
    }
    if (f.press) this.problem = ''
    if (m) app.ui('move')
    if (this.mode === 'name') {
      const reply = this.name!.input(f)
      if (reply === undefined) return
      this.name = undefined
      if (reply === false) {
        this.mode = 'grid'
        return
      }
      const v = data ? { ...data, name: reply } : journey(reply, app.party)
      if (this.files.store(this.slot, v, !data, !data) || (!data && this.files.load(this.slot).volatile)) {
        this.mode = 'grid'
        app.afterSave(
          this.slot,
          () => {
            this.rows[this.slot] = this.files.load(this.slot)
            if (!data) app.choose(this.slot, v, true)
            else app.ui('yes')
          },
          failed,
        )
      } else {
        this.mode = 'grid'
        this.problem = this.files.message
        this.rows[this.slot] = this.files.load(this.slot)
      }
      return
    }
    if (f.press & K.b) {
      this.request = undefined
      this.incoming = undefined
      if (this.mode === 'grid') app.exit()
      else this.mode = 'grid'
      app.ui('back')
      return
    }
    if (this.mode === 'grid') {
      this.slot =
        wrap((this.slot % 3) + horizontal(f), 3) + 3 * wrap(Math.floor(this.slot / 3) + vertical(f), 2)
      if (f.press & (K.a | K.hit)) {
        if (f.press & K.a && !this.rows[this.slot].data && !this.rows[this.slot].damaged) {
          this.mode = 'name'
          this.name = new NameBox('', 'Party ' + (this.slot + 1))
        } else {
          this.mode = 'manage'
          this.choice = 0
        }
        app.ui('select')
      }
      return
    }
    if (this.mode === 'manage') {
      const opts = this.options()
      this.choice = wrap(this.choice + m, opts.length)
      if (!(f.press & K.a)) return
      const opt = opts[this.choice]
      app.ui('select')
      if (opt === 'Rename' || opt === 'New campaign') {
        this.mode = 'name'
        this.name = new NameBox(data?.name || '', data?.name || 'Party ' + (this.slot + 1))
      }
      if (data && (opt === 'Continue' || opt === 'Camp and route map'))
        app.choose(this.slot, data, false, opt !== 'Continue')
      if (['Erase file', 'Export', 'Import here'].includes(opt) && !desktop()) return
      if (opt === 'Protected in Save Data')
        this.problem = 'This file is protected. Check Settings → Save Data.'
      if (opt === 'Erase file') {
        this.mode = 'erase'
        this.choice = 0
      }
      if (opt === 'Export' || opt === 'Import here') this.transferFile(opt)
      return
    }
    // The destination must be visible for a separate press before a destructive choice.
    if (m) {
      this.choice = 1 - this.choice
      return
    }
    if (!(f.press & K.a)) return
    if (this.choice === 0) {
      this.incoming = undefined
      this.mode = 'grid'
      return
    }
    if (!desktop()) return
    if (this.mode === 'erase' && !this.files.managed) {
      this.mode = 'eraseAgain'
      this.choice = 0
      return
    }
    if (this.mode === 'erase' && this.files.managed) {
      app.saving = true
      void this.files.eraseManaged(this.slot).then((ok) => {
        app.saving = false
        app.gated = true
        this.mode = 'grid'
        this.rows = this.files.readAll()
        if (!ok) this.problem = 'Removal cancelled or unavailable.'
      })
      return
    }
    if (this.mode === 'eraseAgain') {
      if (!this.files.erase(this.slot)) this.problem = this.files.message
    } else if (this.mode === 'preview' && this.incoming) {
      if (!windowed()) {
        this.problem = 'Windowed mode required.'
        return
      }
      if (this.files.managed && (data || this.rows[this.slot].damaged)) return
      if (!this.files.store(this.slot, this.incoming)) {
        this.problem = this.files.message
        this.rows = this.files.readAll()
        this.choice = 0
        return
      }
      this.incoming = undefined
    }
    this.mode = 'grid'
    app.afterSave(
      this.slot,
      () => {
        this.rows = this.files.readAll()
        app.ui('select')
      },
      failed,
    )
  }
}
