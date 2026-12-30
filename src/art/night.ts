import { rideCount } from '../play/courses.ts'
import { lapTime } from '../arcade/trips.ts'
import { Ink, IVORY, GOLD, ROSE, NIGHT, MINT, colors, gem, gleam, emblem, round } from './ink.ts'
import { text, label, plate } from './type.ts'
import { cart, rail } from './river.ts'
import { lamp, train, trestle, cloud, ridge, skyDots, moon, pine } from './scenery.ts'
import { rock, pip, portraitScale } from './rock.ts'
import { crate } from './junction.ts'
import { heightNames } from '../play/junction.ts'
import {
  isBrake,
  signals,
  token,
  leverX,
  stones,
  echoTarget,
  echoLane,
  obstacles,
  lanterns,
} from '../play/night.ts'
import { station } from '../play/world.ts'
import { seeded, wrap, clamp } from '../util.ts'
import type { Run } from '../play/run.ts'
export function nightScene(d: Ink, g: Run, lane: number, t: number) {
  const { w, def } = g
  if (def.kind === 'signals') {
    const p = Math.floor(lane / 2),
      q = w.trains[p],
      brake = isBrake(g, lane),
      col = colors[lane]
    const y = [108, 83, 58]
    const arr = signals(g, lane),
      high = y[brake ? token(g, lane) : q.point]
    // Leave the right end clear for the train's lantern at HIGH, and the
    // top of the board clear for a long player name below a pinned hint.
    plate(d, 12, 32, 185, 96, '#171631', '#6f5b88')
    text(d, 'LOCAL ' + (p + 1), 23, 40, IVORY)
    d.r(71, 40, 1, 7, '#6f5b88')
    text(d, brake ? 'BRAKE' : 'POINTS', 78, 40, col)
    for (let i = 0; i < 3; i++) {
      d.path('#564a71', [25, 83, 79, 83, 158, y[i], 182, y[i]], 3)
      d.r(173, y[i] - 4, 9, 9, NIGHT)
      emblem(d, i, 177, y[i], 4, '#826a92')
    }
    const line = brake ? GOLD : col
    d.path(line, [25, 83, 79, 83, 158, high, 182, high], 3)
    d.path(IVORY, [25, 83, 79, 83, 158, high, 182, high])
    emblem(d, brake ? token(g, lane) : q.point, 177, high, 6, line)
    const f = q.position / (g.opt.assist ? 143 : 105)
    const X = round(27 + f * 132),
      Y = round(83 + clamp((X - 79) / 79, 0, 1) * (high - 83))
    d.save(X, Y, 0.58)
    cart(d, 0, 0, t, q.fault ? ROSE : '#9e4552', 30)
    lamp(d, 0, -29)
    d.end()
    text(
      d,
      q.arrived ? 'ARRIVED' : q.fault ? 'BACK UP' : q.brake ? 'STOP' : 'RUN',
      26,
      111,
      q.arrived || !q.brake ? MINT : ROSE,
    )
    for (let j = 0; j < arr.length; j++)
      emblem(d, 3, 115 + j * 13, 115, 4, j < q.index ? MINT : j === q.index ? GOLD : '#534670')
    d.r(leverX - 16, 97, 33, 40, NIGHT)
    d.r(leverX - 13, 99, 27, 35, '#943d45')
    d.line(leverX, 99, leverX + 12 * (q.brake ? 1 : -1), 73, NIGHT, 4)
    d.oval(leverX + 12 * (q.brake ? 1 : -1), 72, 5, 5, q.brake ? ROSE : MINT)
    label(
      d,
      q.arrived ? 'Arrived' : brake ? 'Want ' + heightNames[token(g, lane)] : 'Set ' + heightNames[q.point],
      leverX,
      42,
      line,
    )
    if (station(w, lane)) d.halo(leverX, 108, 31, col, 0.4)
  } else if (def.kind === 'echo') {
    const target = echoTarget(g)
    if (lane !== echoLane(g) && !w.solved) {
      const len = target.length * 36 + 8
      plate(d, 183 - len / 2, 34, len, 43, '#181939', '#7367a2')
      for (let i = 0; i < target.length; i++) {
        const n = target[i],
          x = 183 - len / 2 + 22 + i * 36
        emblem(d, n, x, 54, 10, i < w.slots[0] ? MINT : colors[n])
        emblem(d, n, x, 54, 5, NIGHT)
        if (i === w.slots[0]) d.r(x - 10, 69, 21, 2, GOLD)
      }
      label(d, lane ? 'Play above' : 'Play below', 183, 90, MINT)
    }
    if (lane === echoLane(g) || w.solved)
      for (const [i, X] of stones.entries()) {
        gem(d, X, 136, 15, 60 + (i % 2) * 15, colors[i], 4)
        d.oval(X, 78, 13, 13, NIGHT)
        emblem(d, i, X, 78, 7, colors[i])
        emblem(d, i, X, 78, 3, NIGHT)
        if (target[w.slots[0] - 1] === i) d.halo(X, 89, 38, colors[i], 0.62)
      }
  } else if (def.id === 'night.platform') {
    for (let i = 0; i < 6; i++) {
      const x = 110 + i * 234
      d.r(x, 28, 5, 117, NIGHT)
      d.r(x + 2, 29, 1, 117, '#925071')
      d.r(x - 9, 35, 29, 4, '#6d3f65')
      lamp(d, x + 14, 47)
      d.r(x + 31, 116, 63, 5, NIGHT)
      d.r(x + 31, 111, 63, 5, '#88495b')
    }
    plate(d, 698, 31, 83, 23, NIGHT, GOLD)
    text(d, 'PLATFORM 0', 739, 39, GOLD, 1, 'center')
    d.r(1437, 63, 5, 73, NIGHT)
    d.oval(1440, 78, 14, 14, '#b66546')
    d.oval(1438, 76, 10, 12, GOLD)
    d.r(1423, 83, 35, 5, '#d47546')
    d.r(1425, 82, 30, 2, IVORY)
    d.oval(1440, 90, 3, 3, GOLD)
  }
}
let tunnel: Ink | undefined, sky: Ink | undefined
function cartSky() {
  if (sky) return sky
  const b = new Ink(972, 248),
    r = seeded(9943)
  b.gradient(0, 0, b.w, 237, ['#101030', '#2e2772', '#a75c98', '#fc9d82', '#372b63'], 3)
  skyDots(b, b.w, 124)
  moon(b, 274, 71, 23)
  for (let i = 0; i < 25; i++)
    cloud(b, r(930), 32 + r(75), 42 + r(125), 7 + r(7), '#5f4087', '#d57897', i * 14 + 324)
  ridge(b, b.w, 164, 84, 126, ['#643472', '#86417b', '#df94a4'], 462)
  ridge(b, b.w, 194, 72, 129, ['#2e2451', '#493267'], 114, true)
  for (let i = 0; i < 245; i++) {
    const X = r(b.w),
      Y = 165 + r(81)
    b.r(X, Y, 4 + r(24), 1, Y < 204 ? '#724488' : '#393269')
  }
  sky = b
  return b
}
function cavern() {
  if (tunnel) return tunnel
  const b = new Ink(920, 246),
    r = seeded(5375)
  b.gradient(0, 0, b.w, b.h, ['#0d0f27', '#24194f', '#422d7a', '#8264a0', '#18193f'], 2)
  for (let j = 0; j < 54; j++) {
    const x = r(b.w),
      y = 57 + r(105)
    b.r(x, 0, 6, 257, '#1a183b')
    b.r(x, y, 24, 66, '#362052')
    b.line(x, y, x + 40, y - 39, '#221436', 4)
    if (j % 4) lamp(b, x + 5, y)
  }
  for (let i = 0; i < 115; i++) {
    const X = r(b.w)
    b.poly('#161634', [X - 14, 0, X, 19 + r(72), X + 12, 0])
    gem(b, X, 219, 4 + r(13), 25 + r(103), ['#344d89', '#4c387e', '#674898'][i % 3], r(54) - 24)
  }
  tunnel = b
  return b
}
export function cartLand(d: Ink, distance: number, t: number, outside: boolean) {
  const scene = outside ? cartSky() : cavern(),
    m = wrap(Math.floor(distance * 0.17), scene.w)
  d.blit(scene, -m, 0)
  if (m + 430 > scene.w) d.blit(scene, scene.w - m, 0)
  for (let j = 0; j < 6; j++) {
    const x = j * 110 - wrap(Math.floor(distance * 0.48), 110) - 50
    if (outside) pine(d, x, 234, 110 + 45 * Math.sin(j * 21), '#121334', '#29234a')
    else {
      gem(d, x, 234, 9, 87 + Math.sin(j * 17) * 25, '#455fa0', 19)
      gem(d, x + 17, 234, 13, 75, '#243870', -12)
    }
  }
  const r = seeded(26)
  for (let i = 0; i < 59; i++) {
    const x = wrap(r(520) - distance * 0.28, 520) - 40,
      y = 24 + r(151) + Math.sin(t / 34 + i) * 4
    d.r(x, y, 1 + (i % 2), 1, i % 4 ? IVORY : GOLD)
  }
}
function earned(g: Run) {
  const { best, stars } = g.railPass
  return stars + Number(!g.outing && g.w.coins.length > best && g.w.coins.length === lanterns(g).length)
}
export function sharedCart(
  d: Ink,
  g: Run,
  x: number,
  y: number,
  t: number,
  duck = false,
  passenger = false,
  bare = -1,
) {
  d.save(x, y)
  // Passengers are inside the cart. Mask the seats at the top rail even
  // when a ducking animation would otherwise show through the wheels.
  d.save()
  d.clip(-54, -84, 108, 57)
  for (let j = 0; j < 4; j++) {
    const p = g.party[j]
    rock(
      d,
      p.look,
      passenger ? -42 + j * 21 : -39 + j * 26,
      duck ? -18 : -24 + Math.sin(t * 0.17 + j * 2),
      t + j * 56,
      duck ? 'brace' : 'idle',
      1,
      portraitScale(p.look, duck ? 24 : 37, passenger ? 0.56 : 0.69),
      g.opt.outlines,
      j === bare,
    )
  }
  if (passenger) pip(d, 42, -24, t, 'cheer', 0.86)
  d.end()
  const gilded = earned(g) === rideCount
  cart(d, 0, 0, t, '#a94b50', 102, gilded)
  if (gilded && !g.opt.reduceMotion) {
    const n = t % 78
    if (n < 28) gleam(d, n * 3 - 42, -25, Math.sin((Math.PI * n) / 28) * 3, IVORY)
  }
  d.r(-47, -18, 94, 2, '#ec9150')
  d.r(-47, -21, 94, 1, '#71344e')
  for (let j = 0; j < 4; j++) emblem(d, j, -34 + j * 22, -19, 4, colors[j])
  lamp(d, 46, -16)
  d.end()
}
export function drawCart(d: Ink, g: Run, key: (s: string) => string) {
  const { w, def } = g,
    q = w.cart,
    t = w.t,
    cam = round(q.distance)
  d.save(0, 0, 1.5)
  d.r(0, 0, 428, 240, NIGHT)
  cartLand(d, g.opt.reduceMotion ? Math.floor(cam * 0.36) : cam, t, def.stage === 4)
  if (def.stage === 5 && q.distance > def.length - 650)
    train(d, 590 + (def.length - q.distance) * 0.31, 93, t, true)
  trestle(d, -wrap(cam, 51) - 51, 175, 567, 86, 51)
  rail(d, -wrap(cam, 9), 173, 453)
  for (const [i, a] of obstacles(g).entries()) {
    const X = a.x - cam + 121
    if (X < -48 || X > 500 || q.cleared > i) continue
    if (a.over) {
      d.r(X - 6, 0, 14, 117, NIGHT)
      d.r(X - 3, 0, 6, 117, '#795172')
      plate(d, X - 23, 103, 48, 33, NIGHT, ROSE)
      for (let j = -1; j < 2; j++) text(d, '↓', X + j * 13, 115, ROSE, 1.5, 'center')
    } else {
      crate(d, X, 172)
      label(d, '↑', X, 122, GOLD)
    }
  }
  for (const [i, a] of lanterns(g).entries()) {
    const X = a.x - cam + 121
    if (X < -40 || X > 460 || w.coins.includes(i)) continue
    lamp(d, X, 172 - a.y)
  }
  sharedCart(d, g, 121, 173 - q.height, t, q.duck)
  if (q.stop) for (let i = 0; i < 3; i++) gleam(d, 156 + i * 7, 129 - i * 9, 3, ROSE)
  for (let i = 0; i < 7; i++) {
    const X = i * 97 - wrap(cam, 97) - 25
    gem(d, X, 260, 8, 24 + (i % 3) * 9, '#2c3272', 13)
  }
  d.end()
  plate(d, 11, 10, 222, 38, '#171831', '#7b547b')
  text(d, def.name, 22, 18, IVORY, 1.5)
  text(
    d,
    'Lamps  ' +
      w.coins.length +
      '/' +
      lanterns(g).length +
      (g.outing
        ? g.outing.practice
          ? ''
          : '     ' + lapTime(g.outing.time || w.t)
        : '      Best  ' + Math.max(w.coins.length, g.railPass.best)),
    22,
    35,
    GOLD,
  )
  d.r(300, 22, 315, 5, '#4a4167')
  d.r(300, 22, 315 * clamp(q.distance / def.length, 0, 1), 5, MINT)
  emblem(d, 3, 300 + 315 * clamp(q.distance / def.length, 0, 1), 24, 6, GOLD)
  if (!g.outing) {
    const stars = earned(g)
    plate(d, 441, 36, 174, 19, '#171831', '#7b547b')
    text(
      d,
      stars === rideCount ? 'Gold trim' : 'Light every lamp',
      449,
      42,
      stars === rideCount ? GOLD : IVORY,
    )
    for (let i = 0; i < rideCount; i++) text(d, '★', 563 + i * 17, 39, i < stars ? GOLD : '#595577', 1.5)
  }
  label(d, key(g.noticeTime ? g.notice : '{a} Jump   {roll} Duck   ← Brake   → Boost'), 320, 329, IVORY)
}
