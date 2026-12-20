import { letterRoom } from './letter-pilot.mjs'
import { K } from './pilot.mjs'
import { archive, connect, feed, leap, playCatch, playPipes, water } from './chapter-pilot.mjs'
const short = (p, from, to, hold = 2) => {
  p.go(from)
  p.tick(K.a | K.right, hold)
  p.until(() => p.r().ground, K.right, 95)
  p.tick(0, 6)
  p.go(to)
}
export function amberRoom(p) {
  if (p.g.def.stage > 6) return letterRoom(p)
  const { g, r, press, talk, jump, tick, select, go, until } = p
  talk()
  select(0)
  const visit = (x, air = true) => {
    go(x)
    if (air) jump()
  }
  switch (g.def.id) {
    case 'river.catch':
      playCatch(p)
      visit(653)
      visit(709)
      break
    case 'river.skips':
      until(() => r().x >= 373, K.roll | K.right)
      tick(0, 12)
      leap(p, 517)
      visit(481)
      go(641)
      leap(p, 705)
      leap(p, 788)
      go(845)
      until(() => r().ground)
      go(832)
      until(() => r().x >= 907, K.roll | K.right)
      tick(0, 12)
      visit(1039)
      break
    case 'river.mill':
      visit(154)
      visit(286)
      water(p)
      visit(292)
      break
    case 'river.wagon':
      leap(p, 542, 415)
      leap(p, 725, 615)
      visit(755)
      go(866)
      press(K.b)
      break
    case 'pipes.quarry':
      leap(p, 271, 173)
      short(p, 317, 382)
      for (const [from, to] of [
        [420, 510],
        [550, 650],
        [676, 763],
        [795, 899],
        [936, 1024],
      ])
        leap(p, to, from)
      go(1126)
      jump()
      go(1046)
      leap(p, 1050)
      leap(p, 1147)
      press(K.b)
      break
    case 'pipes.hollow':
      visit(196)
      playPipes(p)
      go(470)
      select(0)
      visit(262)
      visit(335)
      break
    case 'invoice.convey':
      visit(123)
      feed(p)
      visit(243)
      visit(354)
      break
    case 'invoice.archive':
    case 'carbon.print':
    case 'carbon.offcut':
      archive(p)
      go(1215)
      visit(1162)
      break
    case 'night.platform':
      leap(p, 294, 197)
      short(p, 396, 479, 8)
      leap(p, 654, 573)
      visit(706)
      leap(p, 926, 849)
      leap(p, 805, 903)
      go(804)
      go(1044)
      leap(p, 1138)
      leap(p, 1289, 1193)
      go(1440)
      press(K.b)
      break
    case 'gallery.shutters':
      select(1)
      visit(145)
      select(0)
      visit(298)
      connect(p)
      select(0)
      visit(438)
      break
    default:
      throw new Error('No amber trail in ' + g.def.id)
  }
  talk()
  if (g.next === null && g.w.solved) {
    go(g.def.length - 38)
    press(K.b)
  }
}
