import { recap, ballot, celebrate, guestDemo, guestFinal, medalColors } from './night.ts'
import { dashCard } from '../art/dash.ts'
import { moonCard } from './lake.ts'
import { chime } from '../art/lake.ts'
import { drawTrips, tripStamp } from './trips.ts'
import type { App } from '../app.ts'
import { Ink, NIGHT, GOLD, MINT, IVORY, PALE, ROSE, colors, emblem, gem, gleam, mix } from '../art/ink.ts'
import { text, fit, label, plate } from '../art/type.ts'
import { headroom, rock } from '../art/rock.ts'
import { cart, rail } from '../art/river.ts'
import { geode, mirror, pillar } from '../art/arcade.ts'
import { wrap, clamp, lerp } from '../util.ts'
import { backdrop, ticket, button, heading, crewStrip, footer } from './panels.ts'
import {
  quantity,
  boardTime,
  highlights,
  medalHint,
  twistText,
  boardNames,
  flavor,
  twists,
  families,
  instructions,
  medals,
  specimens,
  thresholds,
  award,
  unlocked,
  recordId,
  Rule,
  targetChain,
} from '../arcade/rules.ts'
function specimen(d: Ink, id: number, x: number, y: number, t: number, found = true) {
  const c = found
    ? ['#fb9a64', '#ace3e5', '#51adfa', '#a3d260', '#bb88e6', '#ff7b48', '#bfdffe', '#ffbd5d', '#e389ec'][id]
    : '#443c66'
  if (found) d.halo(x, y - 28, 47, c, 0.37)
  d.oval(x, y, 39, 7, NIGHT)
  d.oval(x, y - 3, 38, 5, '#805163')
  d.oval(x, y - 5, 37, 4, '#e2a064')
  if (id % 3 === 0) {
    for (let j = 0; j < 3; j++) gem(d, x + (j - 1) * 12, y - 5, 8, j === 1 ? 45 : 28, c, (j - 1) * 9)
  } else if (id % 3 === 1) {
    for (let j = 0; j < 7; j++)
      d.oval(x, y - 24, 25 - j * 3, 21 - j * 3, mix(c, j % 2 ? IVORY : NIGHT, found ? 0.44 : 0.13))
    gem(d, x - 4, y - 13, 6, 20, c, 6)
  } else {
    for (let j = 0; j < 7; j++)
      gem(d, x + (j - 3) * 5, y - 5, 6, 21 + (3 - Math.abs(j - 3)) * 9, c, (j - 3) * 4)
  }
  if (found) gleam(d, x + 7, y - 40, 2.8 + Math.sin(t * 0.068) * 1.3)
}
export function demoArt(
  d: Ink,
  app: App,
  family: number,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
) {
  d.save(x, y)
  d.clip(0, 0, w, h)
  d.r(0, 0, w, h, '#10152d')
  d.halo(w / 2, h / 2, 113, colors[family], 0.21)
  d.save(w / 2, h / 2, Math.min(w / 305, h / 91))
  const T = wrap(t, 180),
    span = (from: number, to: number) => clamp((T - from) / (to - from), 0, 1),
    key = (s: string) => app.key(s, app.guide.active ? app.guide.seat : app.crew.first),
    look = app.party[0].look
  if (!family) {
    d.r(-200, 33, 400, 14, '#604056')
    d.r(-200, 32, 400, 2, '#e48761')
    for (let j = -9; j <= 9; j++) d.r(j * 23, 37, 2, 8, '#352a47')
    rail(d, 71, 31, 68)
    cart(d, 105, 30, t, '#379da5', 55)
    geode(d, 105, 11, 0, t)
    const x = lerp(-96, 72, span(44, 118)),
      carry = 32 - (0.82 * headroom(look) + 11),
      y = lerp(-31, carry, span(0, 32) ** 2),
      toss = span(134, 152)
    rock(d, look, x, 32, t, T >= 44 && T < 118 ? 'run' : T > 145 ? 'cheer' : 'idle', 1, 0.82)
    if (toss < 1) geode(d, lerp(x, 105, toss), lerp(y, 11, toss), 0, t)
    else gleam(d, 105, -2, 3 + Math.sin(t * 0.15))
    // The lip hides the emerging geode until the drop clears the chute.
    plate(d, -116, -42, 40, 12, '#373653', '#706a96')
    d.r(-113, -39, 34, 3, GOLD)
    d.oval(-96, -31, 17, 3, NIGHT)
    if (T < 44) label(d, 'Catch', -49, -33, MINT)
    else if (T < 106) label(d, '→', 105, -27, MINT)
    else label(d, toss === 1 ? '✓' : key('{b} Load'), 105, -27, GOLD)
  } else if (family === 1) {
    const first = span(18, 68),
      second = span(101, 151)
    pillar(d, -106, 32, 26, MINT, t)
    pillar(d, -34, 17, 26, first < 1 ? GOLD : MINT, t)
    pillar(d, 44, 32, 26, MINT, t)
    pillar(d, 116, lerp(57, 17, span(68, 87)), 26, first === 1 && second < 1 ? GOLD : MINT, t)
    for (const [i, f] of [first, second].entries()) {
      const x = i ? 44 : -106
      const y = 32 - f * 15 - Math.sin(f * Math.PI) * 21
      rock(d, app.party[i].look, x + f * 72, y, t, f === 0 ? 'idle' : f < 1 ? 'jump' : 'brace', 1, 0.8)
    }
    if (T < 34 || (T >= 76 && T < 117)) label(d, key('{a} Jump'), T < 34 ? -34 : 116, -32, GOLD)
    if (T >= 68 && T < 88) gleam(d, -12, 12, 4)
    if (T >= 151) gleam(d, 138, 12, 4)
    d.r(0, -45, 2, 91, NIGHT)
  } else {
    const armed = T >= 23,
      on = T >= 56,
      sent = T >= 84,
      pts = [-123, 18, -48, 18, -48, -18, 62, -18, 62, 17, 119, 17]
    plate(d, -146, -42, 292, 84, '#172045', '#755889')
    for (let i = -4; i <= 4; i++) d.r(i * 32, -38, 1, 76, '#272f5b')
    for (let i = -1; i <= 1; i++) d.r(-142, i * 30, 284, 1, '#272f5b')
    d.path('#363f6b', pts, 3)
    d.path(on ? MINT : ROSE, on ? pts : [-123, 18, -48, 18, -48, 34], 2)
    d.path(armed ? MINT : PALE, [-126, 13, -121, 18, -126, 23], 2)
    if (!on) text(d, '×', -48, 31, ROSE, 1, 'center')
    for (let i = 0; i < 4; i++) {
      const X = pts[2 + i * 2],
        Y = pts[3 + i * 2],
        k = (!i && !on) || i >= 2 ? 1 : -1
      mirror(d, X, Y, k, !i && armed && !sent)
    }
    label(
      d,
      key(!armed ? '{b} Arm' : !on ? '↑ Turn' : !sent ? '{a} Send' : '♪ On air'),
      -100,
      -21,
      sent ? MINT : GOLD,
    )
    if (sent) {
      const frac = Math.min(0.999, span(84, 160)) * 5,
        i = Math.floor(frac) * 2,
        f = frac % 1
      gleam(d, pts[i] * (1 - f) + pts[i + 2] * f, pts[i + 1] * (1 - f) + pts[i + 3] * f, 4, GOLD)
    }
    if (T >= 160) d.halo(120, 16, 29, MINT, 0.6)
    gem(d, 120, 27, 9, 24, on ? MINT : GOLD)
  }
  d.end()
  d.end()
}
function partyCard(d: Ink, t: number) {
  // Echo the three-way ballot, with a guest game in the middle.
  const active = [0, 1, 2, 1][Math.floor(t / 67) % 4]
  for (let i = 0; i < 3; i++) {
    const x = 425 + 107 * (i - 1),
      y = i === active ? 157 : 162
    ticket(d, x - 49, y, 98, 74, i === active)
    d.save(x, y)
    d.clip(-46, 3, 92, 50)
    if (!i) {
      geode(d, -12, 30, 0, t)
      geode(d, 10, 23, 2, t + 14)
    } else if (i === 1) {
      chime(d, { idx: 1, x: 0, y: 27, lit: false, flash: 0, high: false }, t)
    } else {
      d.path(MINT, [-46, 36, -16, 36, -16, 18, 15, 18, 15, 51], 2)
      mirror(d, -16, 36, -1, false)
      mirror(d, 15, 18, 1, false)
    }
    d.end()
    text(d, ['← Board', '↑ Guest', '→ Board'][i], x, y + 55, i === active ? GOLD : IVORY, 1.5, 'center')
  }
  text(d, 'Party Night', 425, 243, MINT, 1.5, 'center')
}
export function drawArcade(d: Ink, app: App) {
  const hub = app.hub,
    b = hub.book,
    id = hub.board,
    kind = Math.floor(id / 3),
    c = colors[kind],
    clock = hub.clock,
    t = app.opt.reduceMotion ? 74 : clock
  const key = (s: string) => app.key(s),
    practice = hub.practice
  backdrop(d, t, MINT)
  switch (hub.mode) {
    case 'recap':
      recap(d, app)
      break
    case 'trips':
    case 'postcard':
      drawTrips(d, app, t)
      break
    case 'lobby': {
      heading(d, 'Arcade   /   1 - 4 players', 'One More Round')
      const options = [
        'Quick Mix',
        'Pick a board',
        'Party Night',
        'Specimens',
        'Trestle Dash',
        'Moonball',
        'Day Trips',
      ]
      const details = [
        'Three rounds, one from each game',
        'Choose a layout and a rule',
        'Vote for the next game together',
        'Your collection and local bests',
        'Dodge the signs on a train roof',
        'Ring the bells in a shared rally',
        'Try a co-op room or a cart chase',
      ]
      const host = app.crew.first,
        group = app.crew.count > 1
      crewStrip(d, app, t, 60, (id) => hub.tag(id, group && app.crew.owner(id) === host))
      fit(
        d,
        key(
          '{prev} {next}  Change look     {roll}  Shuffle     ' +
            (group ? '{menu}  Leave player' : 'Use a free pad to join'),
        ),
        320,
        124,
        550,
        PALE,
        1,
        'center',
      )
      for (let i = 0; i < options.length; i++)
        button(d, 38, 138 + i * 23, 192, 21, options[i], hub.choice === i)
      ticket(d, 248, 150, 353, 145)
      const preview = hub.choice === 3 ? 3 : Math.floor(t / 183) % 3
      if (hub.choice === 2) {
        partyCard(d, t)
      } else if (hub.choice === 4) {
        dashCard(d, app, 3, 258, 157, 333, 80, t)
        text(d, 'Trestle Dash', 425, 243, MINT, 1.5, 'center')
      } else if (hub.choice === 5) {
        moonCard(d, app, Math.floor(t / 220) % 5, 318, 156, 214, 82, t)
        for (const X of [283, 566]) {
          gem(d, X, 216, 10, 32, colors[X < 320 ? 1 : 0], 3)
          gleam(d, X + 6, 182, 3, GOLD)
        }
        text(d, 'Moonball', 425, 243, MINT, 1.5, 'center')
      } else if (hub.choice === 6) {
        d.save(104, 94, 0.76)
        tripStamp(d, app, t)
        d.end()
        text(d, 'Day Trips', 425, 243, MINT, 1.5, 'center')
      } else if (preview === 3) {
        for (let i = 0; i < 3; i++) specimen(d, i * 3, 322 + i * 99, 223, t, b.medals[i * 3] > 0)
        text(d, b.medals.filter((n) => n).length + ' / 9 on the shelf', 425, 235, GOLD, 1.5, 'center')
      } else {
        demoArt(d, app, preview, 256, 157, 337, 80, t)
        text(d, families[preview], 425, 243, colors[preview], 1.5, 'center')
      }
      fit(d, details[hub.choice], 425, 270, 327, IVORY, 1.5, 'center')
      text(
        d,
        hub.choice === 4
          ? 'Six routes    •    ' + (practice ? 'Practice' : '80 seconds')
          : hub.choice === 5
            ? 'Six courts    •    One screen    •    ' + (practice ? 'Practice' : '75 seconds')
            : hub.choice === 6
              ? 'Single rooms    •    No save file needed'
              : practice
                ? 'Untimed practice  •  Finish in Pause'
                : 'Timed rounds    •    Earn bronze to open a new layout',
        320,
        307,
        practice ? MINT : GOLD,
        1,
        'center',
      )
      const start = (group ? 'P' + (host + 1) + ' ' : '') + '{a} Start'
      footer(d, key(start + '    {hit} ' + (practice ? 'Timed' : 'Practice') + '    {b} Back'))
      break
    }
    case 'picker': {
      heading(d, 'Arcade   /   ' + (practice ? 'Practice' : 'Timed rounds'), 'Pick a board')
      for (let f = 0; f < 3; f++) {
        const x = 37 + 192 * f
        text(d, families[f], x + 91, 65, colors[f], 1.5, 'center')
        for (let n = 0; n < 3; n++) {
          const i = f * 3 + n,
            y = 85 + n * 48,
            on = i === id,
            open = unlocked(b, i) || practice
          ticket(d, x, y, 183, 41, on)
          fit(d, boardNames[i], x + 12, y + 9, 159, open ? (on ? GOLD : IVORY) : PALE, 1.5)
          text(
            d,
            !open
              ? 'Bronze above opens this'
              : b.medals[i]
                ? medals[b.medals[i]]
                : practice
                  ? 'Untimed'
                  : boardTime(i, hub.twist) + ' sec',
            x + 12,
            y + 25,
            medalColors[b.medals[i]],
          )
        }
      }
      text(d, flavor[id], 320, 241, c, 1.5, 'center')
      text(d, key('{prev}  ' + twists[hub.twist] + '  {next}'), 320, 268, GOLD, 1.5, 'center')
      fit(d, twistText(hub.twist, kind, practice), 320, 287, 596, PALE, 1, 'center')
      const mark = b.marks[id + '/' + hub.twist] || 0
      text(
        d,
        'Rule ' +
          (hub.twist + 1) +
          ' / ' +
          twists.length +
          '    •    ' +
          (mark ? medals[mark] : 'Unplayed') +
          '    •    ' +
          Object.values(b.marks).filter(Boolean).length +
          ' / ' +
          9 * twists.length +
          ' cleared',
        320,
        306,
        mark ? medalColors[mark] : MINT,
        1,
        'center',
      )
      footer(d, key('{a} Play     {hit} ' + (practice ? 'Timed' : 'Practice') + '     {b} Back'))
      break
    }
    case 'shelf': {
      heading(d, 'Arcade   /   ' + b.played + ' rounds   •   ' + b.stars + ' medal points', 'Specimen shelf')
      const m = b.medals[id]
      const open = practice || unlocked(b, id)
      for (let j = -2; j <= 2; j++) {
        const n = wrap(id + j, 9),
          x = 320 + j * 106
        d.save(x, 142, j ? 1 : 1.36)
        specimen(d, n, 0, 0, t, !!b.medals[n])
        d.end()
        emblem(d, 3, x, 159, 3, j ? PALE : GOLD)
      }
      text(d, '←   ' + (m ? specimens[id] : 'Uncollected') + '   →', 320, 176, GOLD, 2, 'center')
      text(d, boardNames[id] + '   /   ' + medals[m], 320, 201, IVORY, 1.5, 'center')
      const records = Object.entries(b.bests)
        .filter(([k]) => k.startsWith(id + '/'))
        .sort((x, y) => y[1] - x[1])
      if (!records.length)
        fit(
          d,
          open
            ? 'Finish a round to post a local best.'
            : 'Earn Bronze on ' + boardNames[id - 1] + ' to open this board.',
          320,
          251,
          572,
          PALE,
          1.5,
          'center',
        )
      const start = hub.recordPage * 4
      for (const [i, [k, v]] of records.slice(start, start + 4).entries()) {
        const [, rule, twist, np] = k.split('/')
        text(
          d,
          np.toUpperCase() + '   /   ' + rule + '   /   ' + twists[Number(twist)],
          167,
          225 + 16 * i,
          PALE,
          1,
        )
        text(d, v + ' pts', 474, 225 + 16 * i, MINT, 1, 'right')
      }
      for (let n = 0; n < twists.length; n++) {
        const mark = b.marks[id + '/' + n] || 0
        emblem(d, 3, 214 + n * 26, 304, 6, mark ? medalColors[mark] : '#443f62')
      }
      if (records.length > 4)
        text(d, hub.recordPage + 1 + ' / ' + Math.ceil(records.length / 4), 470, 295, PALE)
      const action = open ? (practice ? '{a} Practice' : '{a} Replay') : 'Locked'
      footer(d, key('← → Browse    ↑ ↓ Scores    ' + action + '    {b} Back'))
      break
    }
    case 'demo': {
      if (hub.night.guest) {
        guestDemo(d, app, t)
        break
      }
      const a = hub.ready!,
        target = thresholds(a),
        chain = targetChain(a)
      heading(
        d,
        (hub.playlist === 'mix' ? 'Mix ' + hub.turn + ' / 3   •   ' : '') +
          boardNames[id] +
          '   /   ' +
          (practice ? key('Practice   •   {menu} to finish') : boardTime(id, hub.twist) + ' seconds') +
          '   /   ' +
          twists[hub.twist],
        families[kind],
        c,
      )
      demoArt(d, app, kind, 127, 57, 386, 107, t)
      fit(d, instructions[kind], 320, 174, 600, IVORY, 1.5, 'center')
      const tips = [
        'Touch to catch.  {b} Load  •  {hit} Pass' + (app.crew.count < 4 ? '  •  {next} Switch rocks' : ''),
        '{a} Jump to gold   •   {hit} Stomp' + (app.crew.count < 3 ? '   •   {b} Cover an empty lane' : ''),
        '{b} Arm   ← → Pick   ↑ Turn   {a} Send' + (app.crew.count < 4 ? '   {next} Switch towers' : ''),
      ]
      fit(d, key(tips[kind]), 320, 198, 603, c, 1.5, 'center')
      for (let i = 0; i < 3; i++) {
        const x = 51 + i * 181
        ticket(d, x, 224, 172, 54, false)
        const timedOnly = practice && i > 0
        text(
          d,
          medals[i + 1].toUpperCase(),
          x + 86,
          233,
          timedOnly ? PALE : medalColors[i + 1],
          1.5,
          'center',
        )
        const s = timedOnly
          ? 'Timed rounds only'
          : quantity(kind, target[i]) + (i ? '   +   ' + chain[i - 1] + 'x chain' : '')
        text(d, s, x + 86, 256, IVORY, 1, 'center')
      }
      fit(
        d,
        hub.twist ? twistText(hub.twist, kind, practice) : flavor[id],
        320,
        295,
        597,
        PALE,
        1.5,
        'center',
      )
      d.r(0, 323, 640 * (1 - clock / 300), 3, c)
      footer(
        d,
        key(
          '{a} Play now    {hit} Guide    •    Begins in ' +
            Math.max(1, Math.ceil((300 - clock) / 60)) +
            '    {b} Exit',
        ),
      )
      break
    }
    case 'results': {
      if (hub.night.guest) {
        guestFinal(d, app, t)
        break
      }
      const a = hub.last!,
        m = award(a),
        cc = medalColors[m]
      const end = hub.playlist === 'mix' && !hub.queue.length
      heading(
        d,
        boardNames[id] +
          '  /  ' +
          (practice ? 'Practice' : twists[a.twist]) +
          '  /  ' +
          (a.changed ? 'Mixed crew' : a.players + 'P'),
        end ? 'Mix complete' : m ? medals[m] + ' medal' : 'Round complete',
        cc,
      )
      celebrate(d, app, t, m, hub.playlist === 'party' ? hub.night.latest.cheers : highlights(a))
      text(d, a.score + ' pts', 320, 136, GOLD, 2.5, 'center')
      const best = b.bests[recordId(a)]
      const record = a.record
        ? 'New local best!'
        : best
          ? 'Best   ' + best
          : practice
            ? 'Take your time in Practice.'
            : 'Try untimed Practice in the lobby.'
      text(d, record, 320, 165, MINT, 1.5, 'center')
      fit(
        d,
        hub.playlist === 'party' && hub.preview >= 0
          ? 'New board!   ' + boardNames[hub.preview]
          : medalHint(a),
        320,
        186,
        586,
        IVORY,
        1.5,
        'center',
      )
      if (!a.progress) {
        const tip = [
          a.twist === Rule.chain
            ? 'Use {hit} to pass each geode through a chute before loading.'
            : 'Catch a geode, then press {b} at the matching cart.',
          a.twist === Rule.chain
            ? 'Jump above the gold pillar, then press {hit} to stomp.'
            : 'Hold {a} and steer toward the gold pillar.',
          'Arm each tower with {b}. Send with {a} when all four show ✓.',
        ][kind]
        fit(d, key(tip), 320, 209, 586, PALE, 1.5, 'center')
      } else {
        const contribution = [
          'Chute passes  ' + a.passes + '   •   Midair catches  ' + a.air,
          'Bubble rides  ' + a.saves + '   •   Pillars raised  ' + a.progress,
          'Clean songs  ' + a.perfect + '   •   Towers lit  ' + a.shine.reduce((n, s) => n + s.lights, 0),
        ][kind]
        text(d, contribution, 320, 206, IVORY, 1, 'center')
        text(
          d,
          quantity(kind, a.progress) + '    /    ' + a.longest + 'x best chain',
          320,
          219,
          PALE,
          1,
          'center',
        )
      }
      if (hub.playlist === 'party') {
        ballot(d, app)
        break
      }
      if (hub.preview >= 0) text(d, 'New board!   ' + boardNames[hub.preview], 320, 237, cc, 1.5, 'center')
      else if (m) text(d, specimens[id] + ' on the shelf', 320, 237, cc, 1.5, 'center')
      if (hub.playlist !== 'single')
        text(d, 'Round ' + hub.turn + ' / 3    •    Team total  ' + hub.total, 320, 258, PALE, 1, 'center')
      const next = end
        ? 'Arcade lobby'
        : hub.playlist === 'single'
          ? 'Rematch'
          : 'Next   ' + boardNames[hub.queue[0]]
      button(d, 217, 280, 206, 31, key('{a}  ' + next), true)
      footer(
        d,
        key(hub.playlist === 'single' ? '{hit} Pick a board    {b} Lobby' : '{hit} Retry    {b} Lobby'),
      )
    }
  }
}
