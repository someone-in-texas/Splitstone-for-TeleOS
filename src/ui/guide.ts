import { dashCard } from '../art/dash.ts'
import type { App } from '../app.ts'
import { K, MenuRepeat, type Input } from '../input.ts'
import { Ink, GOLD, PALE, MINT, IVORY, NIGHT, SURF, colors, emblem, gleam } from '../art/ink.ts'
import { plate, text, fit, block, lines } from '../art/type.ts'
import { rock, pip } from '../art/rock.ts'
import { wheel, pine, lamp, moon, skyDots } from '../art/scenery.ts'
import { backdrop, button, footer, heading, ticket, move } from './panels.ts'
import { demoArt } from './arcade.ts'
import { moonCard } from './lake.ts'
import { wrap, clamp, lerp, pad } from '../util.ts'
import { families } from '../arcade/rules.ts'

export const pages = [
  'First steps',
  'Hold a job',
  'Switch rocks',
  'Send a signal',
  'Couch co-op',
  ...families,
  'Moonball',
  'Trestle Dash',
]
type Tip = [string, string]
export function guideRows(page: number, toggle: boolean): Tip[] {
  switch (page) {
    case 0:
      return [
        ['{a}', 'Tap for a hop. Hold to reach a high ledge.'],
        [
          '{roll}',
          (toggle ? 'Tap to roll, again to stop.' : 'Hold to roll downhill.') + ' Stand still to brace.',
        ],
        ['{hit}', 'Strike on the ground. In the air, pound straight down.'],
      ]
    case 1:
      return [
        ['{b}', 'Take a job at a station. Tap again to leave.'],
        ['{prev}   {next}', 'Tap to change rocks. The first rock stays on duty.'],
        ['{view}', 'Compare all four views, even alone. Tap again to return.'],
      ]
    case 2:
      return [
        [
          toggle ? '↑ + {next}' : 'Hold {next}',
          toggle
            ? 'Open the picker. Choose a portrait with the arrows.'
            : 'Pick a portrait with the arrows. Release to take over.',
        ],
        ['{a}', 'Confirm a pick. Pick each other’s portraits to trade rocks.'],
        ['↓ + {b}', 'Park a free rock or let it follow your trail. Friends wait at forks.'],
      ]
    case 3:
      return [
        ['{ping}', 'Tap to pin a clue. Follow the pulse to its other end.'],
        [
          toggle ? '↓ + {ping}' : 'Hold {ping}',
          toggle
            ? 'Choose a signal with the arrows. Tap again to send.'
            : 'Choose a signal with the arrows. Release to send.',
        ],
        ['{b}', 'Stand beside a chipped friend and help them up.'],
      ]
    case 4:
      return [
        ['{a}', 'Use a free pad to join. Two on one keyboard? Press H.'],
        ['{menu}', 'Open Players to leave. A rock on a job stays put.'],
        ['Menus', 'The lowest player number leads menus and advances dialogue.'],
      ]
    case 5:
      return [
        ['{b}', 'Touch a geode to catch it. Load at the matching cart.'],
        ['{hit}', 'Pass to the other deck. With two chutes, use the nearer one.'],
        ['{b}   {next}', 'Park an empty rock at a chute. Switch back to collect its catch.'],
      ]
    case 6:
      return [
        ['{a}', 'Jump to the gold pillar. Watch the other lane rise.'],
        ['{hit}', 'Pound from above for a quick landing. Gold moves between lanes.'],
        ['{b}', 'Playing solo? Pass control to the next lane after a landing.'],
      ]
    case 7:
      return [
        ['{b}   {next}', 'Arm a tower. Switch rocks to reach all four consoles.'],
        ['← →   ↑', 'Pick a mirror, then turn it. Connect both ends of the beam.'],
        ['{a}', 'Send from an armed tower. A stopped pulse waits for a fix.'],
      ]
    case 9:
      return [
        ['{a}', 'Jump the baskets. Tap as the sign reaches your rock.'],
        ['{roll} or ↓', 'Duck the hanging gates. Each player gets a turn.'],
        ['{hit}', 'Ring the pink bells. Half the crew earns a light. All earn a bonus.'],
      ]
    default:
      return [
        ['← →', 'Stand under the landing mark. Lean toward an unlit bell to aim.'],
        ['{a}', 'Tap just before a catch to reach the high bells.'],
        ['{roll}', 'Dash for a wide shot. Let a friend take the next pod for a bonus.'],
      ]
  }
}
const span = (t: number, start: number, length: number) => clamp((t - start) / length, 0, 1)
// Short, seekable films run on a separate clock. They never update the board,
// change a score, sample live physics or issue an audio/haptic cue.
function strip(d: Ink, a: App, page: number, t: number) {
  if (page >= 5 && page < 8) {
    demoArt(d, a, page - 5, 0, 0, 390, 110, t)
    return
  }
  if (page === 9) {
    dashCard(d, a, 4, 0, 0, 390, 110, t)
    return
  }
  if (page === 8) {
    moonCard(d, a, a.mode === 'moon' ? a.lake.index : 2, 0, 0, 390, 110, t)
    return
  }
  const heroes = a.party,
    key = (s: string) => a.key(s, a.guide.seat)
  const u = t % 240
  d.gradient(0, 0, 390, 110, ['#121632', '#313968', '#965078'], 3)
  skyDots(d, 390, 76, 91)
  moon(d, 315, 38, 20)
  for (let j = 0; j < 25; j++) pine(d, j * 17, 98, 21 + ((11 * j) % 41), '#252549')
  d.r(0, 91, 390, 20, '#292240')
  d.r(0, 91, 390, 2, '#fed98c')
  d.r(0, 93, 390, 3, '#b96761')
  for (let j = 0; j < 33; j++) d.r(j * 12, 96 + (j % 3) * 3, 4 + (j % 4), 2, '#644460')
  if (page === 0) {
    const jump = span(u, 36, 54),
      roll = span(u, 94, 59),
      pound = span(u, 158, 41)
    const x = 27 + Math.min(45, u * 1.25) + jump * 91 + roll * 113 + pound * 64
    const height = 4 * jump * (1 - jump) * 39 + Math.min(pound * 2.2, 1, (1 - pound) * 3) * 38
    d.r(102, 69, 35, 22, NIGHT)
    d.r(102, 69, 35, 2, GOLD)
    d.r(318, 86, 44, 5, '#b75053')
    d.r(318, 84, 44, 3, GOLD)
    if (u >= 199 && u < 228)
      for (const i of [-1, 1])
        gleam(d, x + i * (u - 178), 87 - Math.sin(((u - 199) / 29) * Math.PI) * 18, 3, GOLD)
    rock(
      d,
      heroes[0].look,
      x,
      91 - height - pound * 7,
      t,
      u < 36
        ? 'step'
        : u < 90
          ? 'jump'
          : u < 94
            ? 'land'
            : u < 153
              ? 'roll'
              : u < 158
                ? 'step'
                : u < 181
                  ? 'jump'
                  : u < 199
                    ? 'pound'
                    : u < 204
                      ? 'land'
                      : 'cheer',
    )
    text(
      d,
      key(u < 90 ? '↑  {a}' : u < 153 ? '→  {roll}' : u < 180 ? '↑  {a}' : '↓  {hit}'),
      x,
      9,
      GOLD,
      1.5,
      'center',
      NIGHT,
    )
  } else if (page === 1) {
    const arm = span(u, 31, 16),
      rise = span(u, 50, 40),
      k = span(u, 99, 95)
    d.r(193, 0, 5, 110, NIGHT)
    wheel(d, 136, 51, 26, arm * 2 + k)
    d.r(54, 88, 57, 8, NIGHT)
    d.r(59, 75 + arm * 13, 47, 12, '#a34c5a')
    d.r(59, 75 + arm * 13, 47, 4, GOLD)
    rock(d, heroes[0].look, 82, 75 + arm * 13, t, arm ? 'brace' : 'idle', 1, 1.08)
    const x = 228 + k * 124
    d.r(260, 91, 67, 25, NIGHT)
    d.r(260, 109 - rise * 18, 67, 5, MINT)
    lamp(d, 360, 66, k > 0.9)
    rock(d, heroes[1].look, x, 91, t, k === 1 ? 'cheer' : k ? 'run' : 'idle', 1, 1.12)
    const active = u < 93 ? 0 : 1
    text(d, key(u < 46 ? '{b}' : active ? '→' : '{next}'), active ? x : 82, 10, GOLD, 1.5, 'center', NIGHT)
    if (arm) text(d, '✓', 123, 73, MINT, 1.5)
  } else if (page === 2) {
    const focus = Math.floor(u / 60)
    heroes.forEach((h, i) => {
      const x = 47 + 99 * i
      ticket(d, x - 40, 9, 80, 91, i === focus, colors[i])
      rock(d, h.look, x, 76, t + i * 13, i === focus ? 'wave' : 'idle', 1, 1.1)
      fit(d, h.name, x, 83, 69, colors[i], 1, 'center')
      if (i === focus) text(d, '↓', x, 13, GOLD, 1.5, 'center')
    })
  } else if (page === 3) {
    const p = span(u, 27, 85)
    for (let i = 0; i < 2; i++) {
      const x = i ? 303 : 87
      rock(d, heroes[i].look, i ? 354 : 34, 91, t, p === i ? 'wave' : 'idle', i ? -1 : 1, 1.2)
      d.r(x - 3, 47, 6, 44, '#39304c')
      d.oval(x, 47, 16, 16, NIGHT)
      emblem(d, 3, x, 47, 9, MINT)
      if (p === i) d.ring(x, 47, 18 + (u % 16), 18 + (u % 16), MINT, 1)
    }
    for (let j = 0; j < 37; j++) {
      const k = j / 36
      d.r(88 + k * 212, 46 - 22 * Math.sin(k * Math.PI), 3, 2, k <= p ? MINT : '#7071ad')
    }
    gleam(d, lerp(88, 300, p), 46 - 22 * Math.sin(p * Math.PI), 5, GOLD)
    if (u > 125) text(d, '↑   Hold here', 192, 66, IVORY, 1.5, 'center', NIGHT)
  } else {
    pip(d, 195, 75, t, 'wave', 1.3)
    heroes.forEach((h, i) => {
      const x = [50, 133, 258, 341][i],
        on = i === 0 || u >= 34 * i
      rock(d, h.look, x, 91, t + i * 7, on ? 'cheer' : 'sleep', i > 1 ? -1 : 1, 1.24, !on)
      text(d, on ? 'P' + (i + 1) : key('{a}'), x, 12, on ? colors[i] : PALE, 1.5, 'center', NIGHT)
    })
  }
}

export class PocketGuide {
  private repeat = new MenuRepeat()
  get duration() {
    return this.page === 9 ? 300 : this.page === 8 ? 144 : this.page >= 5 ? 180 : 240
  }
  active = false
  page = 0
  clock = 0
  frozen = false
  seat = 0
  open(a: App, seat: number) {
    const match = a.series(a.mode === 'options' ? a.settings.from : a.mode)
    this.page = match
      ? match.dash
        ? 9
        : 8
      : a.mode === 'arcade' && a.hub.night.guest
        ? a.hub.night.guest.game === 'moon'
          ? 8
          : 9
        : a.mode === 'arcade' && a.hub.ready
          ? 5 + a.hub.ready.family
          : a.run?.arc
            ? 5 + a.run.arc.family
            : a.run?.def.kind === 'catch'
              ? 0
              : a.run?.def.lanes && a.run.def.lanes > 1
                ? 1
                : 0
    this.active = true
    this.seat = seat
    this.frozen = a.opt.reduceMotion
    this.clock = this.frozen ? 70 : 0
    a.gated = true
    a.ui('select')
  }
  handle(a: App, raw: Input, seat: number) {
    const f = this.repeat.read(raw)
    if (f.press) this.seat = seat
    const k = f.press
    if (k & (K.hit | K.b | K.menu)) {
      this.active = false
      a.gated = true
      a.ui('back')
      return
    }
    const step = move(f) || Number(!!(k & K.a))
    if (step) {
      this.page = wrap(this.page + step, pages.length)
      this.clock = this.frozen ? 70 : 0
      a.ui('move')
    }
    if (k & K.roll) {
      this.frozen = !this.frozen
      a.ui('select')
    }
    const loop = this.duration
    if (k & (K.prev | K.next)) {
      this.frozen = true
      this.clock = wrap(this.clock + (k & K.next ? 15 : -15), loop)
      a.ui('move')
    }
    if (!this.frozen) this.clock = wrap(this.clock + 1, loop)
  }
  draw(d: Ink, a: App) {
    const key = (s: string) => a.key(s, this.seat)
    const page = this.page
    backdrop(d, a.opt.reduceMotion ? 0 : a.frames)
    heading(d, 'Pip’s pocket guide   /   ' + pad(page + 1) + ' of ' + pages.length, pages[page], GOLD)
    pages.forEach((s, i) => button(d, 21, 57 + i * 26, 171, 24, s, page === i))
    ticket(d, 202, 56, 415, 261)
    d.save(214, 66)
    d.clip(0, 0, 390, 110)
    strip(d, a, page, this.clock)
    d.end()
    d.r(214, 177, 390, 2, '#443b63')
    d.r(214, 177, (390 * this.clock) / this.duration, 2, GOLD)
    guideRows(page, a.opt.toggle).forEach(([label, s], i) => {
      const y = 188 + i * 42,
        count = lines(s, 294, 1.5).length
      plate(d, 214, y + 2, 83, 26, '#322d52', '#655b89')
      fit(d, key(label), 255, y + 9, 74, i === 0 ? GOLD : i === 1 ? MINT : SURF, 1.5, 'center')
      block(d, s, 309, y + (count === 1 ? 9 : 0), 294, IVORY, 1.5)
    })
    footer(
      d,
      key('↑ ↓ Page    {roll} ' + (this.frozen ? 'Play' : 'Freeze') + '    {prev} {next} Step    {b} Back'),
    )
  }
}
