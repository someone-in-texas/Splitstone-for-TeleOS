import { completeStory } from '../journey.ts'
import { Ink, IVORY, NIGHT, MINT, GOLD, ROSE, PALE } from '../art/ink.ts'
import { text, fit, plate, block } from '../art/type.ts'
import { level, type Journey } from '../saves.ts'
import { findRoom } from '../play/levels.ts'
import type { App } from '../app.ts'
import { backdrop, heading, ticket, footer, button } from './panels.ts'
import { portraitScale, rock } from '../art/rock.ts'
import { windowed } from '../files-ui.ts'
import { pad } from '../util.ts'
export function card(
  d: Ink,
  x: number,
  y: number,
  n: number,
  f: Journey | null,
  on: boolean,
  t: number,
  bad = false,
  recovered = false,
  volatile = false,
) {
  ticket(d, x, y, 187, 117, on)
  d.r(x + 9, y + 9, 19, 15, on ? GOLD : '#474160')
  text(d, pad(n + 1), x + 18, y + 13, on ? NIGHT : IVORY, 1, 'center')
  if (!f) {
    text(
      d,
      bad ? 'Damaged file' : '+  New file',
      x + 94,
      y + 48,
      bad ? ROSE : on ? GOLD : PALE,
      1.5,
      'center',
    )
    text(d, bad ? 'Manage to replace' : 'Choose a party name', x + 94, y + 77, PALE, 1, 'center')
    return
  }
  fit(d, f.name, x + 34, y + 10, 142, on ? GOLD : IVORY, 1.5)
  d.r(x + 9, y + 64, 169, 3, '#544167')
  for (const [i, { look }] of f.party.entries())
    rock(d, look, x + 32 + 40 * i, y + 64, t + i * 26, 'idle', 1, portraitScale(look, 38, 0.86))
  const room = findRoom(f.node)!
  const time = Math.floor(f.ticks / 216000) + 'h ' + pad((f.ticks / 3600) % 60) + 'm'
  const second = room.stage > 6
  const done = second ? completeStory(f) : f.finished
  fit(
    d,
    (done ? '✓ ' : '') + (second ? 'Ch. 2' : 'Ch. 1') + '  •  ' + room.stage + '  ' + room.name,
    x + 11,
    y + 72,
    164,
    IVORY,
  )
  text(d, 'Lv ' + level(f.xp) + '   ' + time + '   ' + f.bars.length + '/6 ♪', x + 11, y + 86, MINT)
  text(
    d,
    volatile
      ? 'Memory only'
      : recovered
        ? 'Backup restored'
        : f.route
          ? f.route === 'diamond'
            ? 'Diamond floor'
            : 'Graphite works'
          : 'River route',
    x + 11,
    y + 99,
    recovered || volatile ? ROSE : PALE,
  )
}
export function drawFiles(d: Ink, a: App) {
  const lib = a.library,
    id = lib.slot,
    t = a.opt.reduceMotion ? 0 : a.frames,
    mode = lib.mode
  backdrop(d, t)
  const key = (s: string) => a.key(s)
  if (mode === 'grid') {
    heading(d, 'Campaign  /  The Fifth Note + The Knock Below', 'Choose a file')
    lib.rows.forEach(({ data, damaged, recovered, volatile }, i) =>
      card(
        d,
        29 + 198 * (i % 3),
        65 + Math.floor(i / 3) * 126,
        i,
        data,
        id === i,
        t,
        damaged,
        recovered,
        volatile,
      ),
    )
    footer(d, key('{a} Choose     {hit} Manage / import     {b} Back'))
  } else if (mode === 'name') {
    heading(d, 'File  ' + pad(id + 1), 'Name your party')
    const name = lib.name!
    name.draw(d, 101, 76, 1.5)
    text(
      d,
      name.value
        ? 'Type a name or pick letters. Select OK to save.'
        : 'Leave blank to keep ' + name.fallback + '.',
      320,
      302,
      PALE,
      1,
      'center',
    )
    footer(d, key(name.hint(['keys', 'second'].includes(a.layouts[a.crew.first]))))
  } else if (mode === 'manage') {
    heading(d, 'Campaign  /  File  ' + pad(id + 1), 'File options')
    const f = lib.rows[id]
    card(d, 79, 90, id, f.data, true, t, f.damaged, f.recovered, f.volatile)
    const options = lib.options()
    options.forEach((s, i) =>
      button(
        d,
        319,
        69 + i * 37,
        236,
        30,
        s,
        i === lib.choice,
        1.5,
        !windowed() && ['Export', 'Import here', 'Erase file'].includes(s),
      ),
    )
    const msg = a.files.managed
      ? 'Use Settings / Save Data. Import old JSON into an empty file with a keyboard or mouse.'
      : windowed()
        ? 'Click Import here or Export to transfer a local JSON file. Preview before replacing.'
        : 'Return to a window to import or export. Ordinary saves still work here.'
    block(d, msg, 81, 226, 193, PALE)
    footer(d, key('{a} Choose    {b} Back'))
  } else {
    const preview = mode === 'preview'
    heading(
      d,
      'File  ' + pad(id + 1),
      preview ? 'Import preview' : mode === 'erase' ? 'Erase this file?' : 'Erase permanently?',
      preview ? GOLD : ROSE,
    )
    if (preview) {
      card(d, 88, 88, id, lib.rows[id].data, false, t)
      card(d, 367, 88, id, lib.incoming!, true, t)
      text(d, 'CURRENT', 181, 68, PALE, 1, 'center')
      text(d, 'INCOMING', 460, 68, MINT, 1, 'center')
      text(d, '→', 320, 134, GOLD, 3, 'center')
    } else card(d, 226, 80, id, lib.rows[id].data, true, t, lib.rows[id].damaged)
    const msg = preview
      ? a.files.managed
        ? 'Add the incoming party to this empty file?'
        : 'The incoming party will replace the current file.'
      : a.files.managed
        ? 'Remove this campaign from play? A copy stays in Save History.'
        : 'The campaign and its backup will be removed.'
    text(d, msg, 320, 225, IVORY, 1.5, 'center')
    button(d, 117, 263, 190, 34, 'Keep current', lib.choice === 0)
    button(
      d,
      331,
      263,
      190,
      34,
      preview ? 'Import here' : mode === 'erase' ? 'Erase...' : 'Erase permanently',
      lib.choice === 1,
    )
    footer(d, key('{a} Confirm    {b} Cancel'))
  }
  if (lib.problem) {
    plate(d, 20, 291, 600, 32, NIGHT, ROSE)
    fit(d, lib.problem, 320, 300, 580, IVORY, 1.5, 'center')
  }
}
