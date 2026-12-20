import { clamp } from '../util.ts'
import { Ink, NIGHT, colors, emblem } from '../art/ink.ts'
import { text } from '../art/type.ts'

// Multiple rocks can stand on the same pixel. Reserve room for every
// controller badge, including when the whole group presses against a wall.
export type Tag = { id: number; seat: number; x: number; y: number }
export function positions(tags: Tag[], left: number, right: number, below = false) {
  const groups = tags.map((t) => [t])
  const step = 23
  function arrange(group: Tag[]) {
    group.sort((a, b) => a.x - b.x || a.id - b.id)
    const span = step * (group.length - 1)
    const ave = group.reduce((n, q) => n + q.x, 0) / group.length
    const x = clamp(Math.round(ave - span / 2), left + 12, right - 12 - span)
    // Below-foot badges need to clear the lowest rock in the group. This
    // matters when two players land on the same switch a few ticks apart.
    const y = (below ? Math.max : Math.min)(...group.map((t) => t.y))
    return group.map((tag, i) => ({ tag, x: x + step * i, y }))
  }
  for (;;) {
    const areas = groups.map(arrange)
    let merged = false
    for (let i = 0; i < groups.length && !merged; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        if (Math.abs(areas[i][0].y - areas[j][0].y) >= 17) continue
        if (areas[i][0].x - areas[j].at(-1)!.x >= step || areas[j][0].x - areas[i].at(-1)!.x >= step) continue
        groups[i].push(...groups.splice(j, 1)[0])
        merged = true
        break
      }
    }
    if (!merged) return areas.flat()
  }
}
export function drawTags(d: Ink, tags: Tag[], left: number, right: number, below = false) {
  const placed = positions(tags, left, right, below)
  for (const { tag, x, y } of placed) {
    if (Math.abs(tag.x - x) > 2) {
      const top = y + (below ? 0 : 10),
        end = tag.y + (below ? -5 : 16)
      d.line(x - 1, top - 1, tag.x - 1, end - 1, NIGHT, 3)
      d.line(x, top, tag.x, end, colors[tag.id])
    }
  }
  for (const { tag, x, y } of placed) {
    const c = colors[tag.id],
      on = tag.seat >= 0,
      w = on ? 19 : 13
    d.r(x - w / 2 - 1, y - 1, w + 2, 12, NIGHT)
    d.r(x - w / 2, y, w, 10, c)
    emblem(d, tag.id, x - (on ? 4 : 0), y + 4, 3, NIGHT)
    if (on) text(d, String(tag.seat + 1), x + 4, y + 1, NIGHT, 1, 'center')
    const top = y + (below ? 0 : 10),
      sign = below ? -1 : 1
    d.poly(NIGHT, [x - 5, top, x + 5, top, x, top + 5 * sign])
    d.poly(c, [x - 3, top - sign, x + 3, top - sign, x, top + 3 * sign])
  }
}
