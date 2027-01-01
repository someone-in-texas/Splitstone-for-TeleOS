import { Devices } from './input.ts'
import { Ink } from './art/ink.ts'
import { Mixer } from './sound/mixer.ts'
import { App } from './app.ts'
import { Dissolve } from './ui/transition.ts'
import { openCampaigns } from './portable.ts'
import { cannotOpen, type Managed } from './managed.ts'
function start(managed: Managed | null) {
  const d = new Ink(1280, 720, document.querySelector('canvas')!)
  d.c.scale(2, 2)
  const app = new App(managed ?? undefined),
    transition = new Dissolve(),
    devices = new Devices(),
    sound = new Mixer()
  let last = 0,
    debt = 0,
    suspended = !!window.TeleOS?.suspended
  app.library.mount(app)
  managed?.checkpoint(() => app.save())
  devices.onInput = () => sound.open()
  devices.onText = (v) => app.type(v)
  function sleep() {
    suspended = true
    transition.reset()
    app.pause()
    app.save()
    devices.gate(true)
    sound.pause()
    last = debt = 0
  }
  function wake() {
    if (window.TeleOS?.suspended || document.hidden) return
    suspended = false
    devices.gate(true)
    last = debt = 0
    if (app.mode !== 'lost') sound.resume()
  }
  function flush() {
    if (app.gated) {
      devices.gate()
      app.gated = false
    }
    for (const f of app.audio) {
      sound.fx(f)
      if (f.pulse && app.opt.vibration) {
        const seat = app.crew.owner(f.rock)
        if (seat >= 0) devices.pulse(seat, f.pulse)
        else if (f.rock < 0) app.crew.people.forEach((i) => devices.pulse(i, f.pulse))
      }
    }
    app.audio.length = 0
  }
  function loop(now: number) {
    if (!suspended && !managed?.waiting && !app.saving) {
      // Wait for the first visible frame before starting the console score.
      // Browsers still unlock on a key, pad or click, with the full tune first.
      if (!last && window.TeleOS && app.onTitle && app.opt.music) sound.open()
      devices.poll(app.opt.mapping)
      app.layouts = devices.layouts
      app.connected = devices.connected
      if (devices.lost.length) {
        app.disconnect(devices.lost)
        if (app.mode === 'lost') {
          devices.gate(true)
          sound.pause()
        }
      }
      debt += last ? Math.min(83, Math.max(0, now - last)) : 1000 / 60
      last = now
      let changes = 0
      while (debt >= 1000 / 60 - 0.0001 && changes < 5 && !app.saving) {
        const inputs = devices.take()
        if (inputs.some((f) => f.press)) sound.open()
        const waiting = app.mode === 'lost'
        app.tick(inputs)
        if (waiting && app.mode !== 'lost') sound.resume()
        sound.update(
          app.opt,
          app.cue,
          app.musicLayer,
          app.musicBars,
          app.musicRevision,
          app.musicFrame,
          app.onTitle,
        )
        app.songTick = sound.position
        flush()
        changes++
        debt -= 1000 / 60
      }
      if (changes) {
        app.library.sync(app)
        transition.draw(app, d, now)
      }
    }
    if (managed?.waiting || app.saving) {
      last = debt = 0
      devices.gate(true)
    }
    requestAnimationFrame(loop)
  }
  window.addEventListener('blur', sleep)
  window.addEventListener('focus', wake)
  window.addEventListener('teleos:suspend', sleep)
  window.addEventListener('teleos:resume', wake)
  window.addEventListener('teleos:close', () => app.save())
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) app.save()
    else sleep()
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) wake()
  })
  document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()))
  document.addEventListener('pointerdown', () => {
    d.canvas.focus()
    sound.open()
  })
  devices.poll(app.opt.mapping)
  requestAnimationFrame(loop)
}
openCampaigns().then(start, cannotOpen)
