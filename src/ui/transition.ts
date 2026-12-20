import type { App } from '../app.ts'
import { Ink, NIGHT } from '../art/ink.ts'

// A new room can replace a run without changing the enclosing play mode.
// Cursor movement, dialogue, votes and individual fittings are deliberately live.
function scene(a: App) {
  if (a.guide.active) return 'guide'
  switch (a.mode) {
    case 'play':
      return a.run
    case 'files':
      return 'files/' + a.library.mode
    case 'camp':
      return 'camp/' + a.camp.page
    case 'club':
      return 'club/' + a.club.mode
    case 'arcade':
      return 'arcade/' + a.hub.mode
    case 'moon':
    case 'dash':
      return a.mode + '/' + a.series()!.mode
    case 'options':
      return 'options/' + a.settings.tab
    default:
      return a.mode
  }
}

export class Dissolve {
  private previous?: ReturnType<typeof scene>
  private still?: Ink
  private started = -Infinity
  private duration = 1
  reset() {
    this.started = -Infinity
    this.previous = undefined
  }
  draw(a: App, d: Ink, now: number) {
    const next = scene(a)
    if (a.opt.reduceMotion || a.mode === 'lost') this.reset()
    if (this.previous !== undefined && this.previous !== next) {
      // Snapshot only on a cut. A quick second change starts at the visible
      // composite, so paging quickly never flashes a half-rendered screen.
      this.still ??= new Ink(d.w, d.h)
      this.still.blit(d, 0, 0)
      this.duration =
        now < this.started + this.duration
          ? 105
          : a.mode === 'play' || typeof this.previous === 'object'
            ? 225
            : 165
      this.started = now
    }
    this.previous = next
    a.render(d)
    const t = (now - this.started) / this.duration
    if (t < 0 || t >= 1 || !this.still) return
    // Ease through a touch of midnight ink to soften overlapping type.
    const mix = t * t * (3 - 2 * t)
    d.save()
    d.alpha(1 - mix)
    d.blit(this.still, 0, 0, 640, 360)
    d.alpha(0.58 * mix * (1 - mix))
    d.r(0, 0, 640, 360, NIGHT)
    d.end()
  }
}
