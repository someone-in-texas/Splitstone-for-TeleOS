import { ceiling, underLayer, motes } from './underground.ts'
import { atrium, marble } from './atrium.ts'
import { Ink, IVORY, GOLD, NIGHT, round, gem, mix } from './ink.ts'
import { seeded, wrap } from '../util.ts'
import { cliff, cloud, moon, pine, ridge, skyDots, grass, blossom } from './scenery.ts'
import type { Scene } from '../play/levels.ts'
import type { Platform } from '../play/world.ts'
export const tones = {
  river: ['#191631', '#352440', '#553049', '#935052', '#ec9861'],
  basalt: ['#0e1129', '#1e1c3d', '#392445', '#66406a', '#f38d59'],
  office: ['#22132d', '#392038', '#692f3d', '#a0524b', '#d58b59'],
  graphite: ['#131324', '#23203a', '#36344c', '#484963', '#a39783'],
  diamond: ['#151834', '#143459', '#206383', '#52a8b8', '#9af3d9'],
  mine: ['#0c142d', '#24203e', '#32305b', '#514373', '#be6e77'],
  night: ['#0b0f26', '#1c1d42', '#2c275a', '#50408b', '#a879cf'],
  gallery: ['#272443', '#564663', '#976775', '#cb9077', '#f4ca8a'],
  karst: ['#07162d', '#112c47', '#1b4961', '#278386', '#8ce4be'],
  post: ['#1b1130', '#4d2048', '#70294a', '#a45041', '#ffc675'],
  spring: ['#161640', '#263c55', '#347065', '#67a35b', '#e1e382'],
  home: ['#0e1633', '#222249', '#383256', '#674067', '#b58382'],
}
type Layer = 'river' | 'sky' | 'far' | 'pine' | 'mine'
const cached = new Map<string, Ink>()
function cache(key: string, w: number, h: number, fn: (a: Ink) => void) {
  let a = cached.get(key)
  if (!a) {
    a = new Ink(w, h)
    fn(a)
    if (cached.size > 80) cached.clear()
    cached.set(key, a)
  }
  return a
}
function sunlight(d: Ink, night: boolean) {
  const { w } = d,
    r = seeded(95)
  d.gradient(
    0,
    -110,
    w,
    236,
    night
      ? ['#0e1232', '#232253', '#7f437e', '#f57976']
      : ['#25306a', '#684183', '#d36382', '#ffac6b', '#ffe48a'],
    3,
  )
  skyDots(d, w, 74)
  if (night) moon(d, 292, 9, 23)
  else {
    d.halo(285, 48, 96, '#ffbd4d', 0.56)
    d.oval(285, 48, 25, 25, '#ffde77')
    d.oval(285, 48, 23, 23, '#fff1b3')
  }
  for (let i = 0; i < 17; i++)
    cloud(
      d,
      r(w),
      -76 + r(126),
      42 + r(110),
      4 + r(14),
      night ? '#534077' : i % 2 ? '#ff9879' : '#e87b85',
      night ? '#aa6a8e' : '#ffe1a1',
      i * 13,
    )
  for (let i = 0; i < 12; i++) d.r(225 + r(72), 42 + r(29), r(82), 1, night ? '#9f5c91' : '#ffce83')
}
function sunset(d: Ink, night: boolean) {
  const { w } = d,
    r = seeded(594)
  ridge(d, w, 95, 86, 175, night ? ['#35265c', '#4f336d', '#a55f8e'] : ['#ad5175', '#c3627b', '#ffad76'], 733)
  ridge(d, w, 100, 61, 148, night ? ['#292352', '#352c61'] : ['#743d70', '#9e476e'], 876, true)
  for (let i = 0; i < 7; i++) {
    const x = 46 + i * 175
    d.r(x, 48, 8, 42, '#543564')
    d.r(x + 1, 47, 3, 36, '#814974')
    d.poly('#543564', [x - 4, 52, x + 4, 37, x + 12, 52])
    d.r(x + 3, 54, 2, 6, GOLD)
    d.line(x + 4, 44, x + 177, 53, '#603463')
  }
  const depth = night ? '#30315e' : '#263361'
  d.gradient(
    0,
    92,
    w,
    75,
    night ? ['#73558b', '#394477', depth] : ['#fd906d', '#ab517b', '#50366b', depth],
    3,
  )
  for (let i = 0; i < 500; i++) {
    const x = r(w),
      y = 92 + r(53),
      c = night ? '#6f6796' : y > 116 ? '#955386' : '#ffa476'
    d.r(x, y, r(14), 1, c)
  }
  for (let i = 0; i < 50; i++)
    d.r(238 + r(95), 92 + r(36), 2 + r(26), 1, night ? '#b2ccea' : i % 2 ? '#ffe391' : '#ffb567')
  d.gradient(0, 167, w, 75, [depth, '#171934'], 3)
  for (let i = 0; i < 340; i++) {
    const y = 145 + r(60)
    d.r(r(w), y, 3 + r(21), 1, y < 168 ? '#57467f' : '#343968')
  }
}
function nearShore(d: Ink, night: boolean) {
  const r = seeded(1024),
    a = night ? '#1c2045' : '#492958',
    b = night ? '#342f59' : '#78355a'
  for (let i = 0; i < 11; i++) {
    const x = i * 103 + 24,
      y = 90 + r(32),
      w = 34 + r(33)
    d.oval(x, y, w, 8, a)
    for (let j = 0; j < 10; j++) pine(d, x - w * 0.73 + r(1.4 * w), y, 12 + r(38), a, b)
    d.r(x - w - 4, y + 7, w * 2, 2, b)
    d.r(x - w / 2, y + 12, w, 1, b)
  }
  for (let i = 0; i < 12; i++) {
    const x = 5 + i * 127
    if (i === 1 || i === 2) continue
    const shade = night ? '#121838' : '#2e2149'
    pine(d, x, 148, 94 + r(92), shade, a)
    pine(d, x + 19, 147, 73 + r(70), night ? '#141a3b' : '#35224e', a)
    d.oval(x + 7, 148, 32, 4, shade)
    d.r(x - 26, 149, 69, 1, a)
    d.r(x - 15, 153, 39, 1, a)
    d.r(x + 2, 156, 26, 1, shade)
  }
}
function cave(d: Ink, scene: Scene) {
  const { w } = d,
    r = seeded(9598),
    p = tones[scene]
  d.gradient(0, -100, w, 320, [p[0], p[2], p[3], p[0]], 4)
  for (let i = 0; i < 27; i++) {
    const x = i * 47,
      y = 52 + r(53)
    d.r(x, 0, 13, 165, p[1])
    d.r(x + 2, -60, 2, 240, p[0])
    d.line(x, y, x + 40, y - 62, p[2], 5)
    d.line(x, y - 52, x + 40, y + 20, p[2], 4)
    if (i % 2) {
      d.r(x - 28, y, 43, 46, p[0])
      d.r(x - 29, y - 4, 46, 5, p[1])
      for (let j = 0; j < 3; j++) {
        d.r(x - 24 + j * 13, y + 3, 8, 12, '#a45959')
        d.r(x - 23 + j * 13, y + 5, 6, 8, '#ef9563')
        d.r(x - 20 + j * 13, y + 5, 1, 8, p[0])
      }
      d.halo(x - 7, y + 8, 34, '#fa6052', 0.33)
    }
  }
  for (let x = 0; x < w; x += 21) {
    const h = r(63)
    d.poly(p[1], [x - 8, -18, x + 9, h, x + 19, -39])
    d.line(x + 7, h - 8, x + 19, -37, p[2], 2)
  }
  for (let x = 20; x < w; x += 165) {
    for (let i = 0; i < 5; i++)
      gem(d, x + r(47), 157, 3 + r(10), 32 + r(63), scene === 'night' ? '#7757ba' : '#45698e', r(32) - 16)
  }
  // A short room leaves the lower shaft visible beside both ends of the
  // platform. Keep the trusses dark so only playable ledges have bright rims.
  const edge = mix(p[1], p[3], 0.51)
  d.gradient(0, 135, w, 107, [p[1], p[2], p[0], p[0]], 3)
  d.r(0, 135, w, 5, p[0])
  for (let x = 0; x < w; x += 94) {
    const y = 148 + round(r(9))
    for (const u of [0, 94]) {
      d.line(x + u, 136, x + 94 - u, 212, p[0], 6)
      d.line(x + u, 136, x + 94 - u, 212, edge)
    }
    d.r(x + 50, 135, 1, y - 135, p[0])
    d.r(x + 47, y, 7, 8, p[0])
    d.r(x + 49, y + 1, 3, 4, '#c5745c')
    d.halo(x + 50, y + 3, 17, '#e5714c', 0.34)
    d.r(x - 1, 135, 13, 99, p[0])
    d.r(x + 2, 135, 2, 86, edge)
    d.r(x - 3, 138, 17, 6, p[0])
    d.r(x - 2, 139, 15, 1, edge)
    d.r(x + 5, 141, 2, 2, p[3])
  }
}
function layer(type: Layer, scene: Scene) {
  return cache(type + scene, 1330, 350, (d) => {
    d.save(0, 108)
    const night = scene === 'home'
    if (type === 'sky') sunlight(d, night)
    if (type === 'far') sunset(d, night)
    if (type === 'pine') nearShore(d, night)
    if (type === 'mine') cave(d, scene)
    d.end()
  })
}
export function background(
  d: Ink,
  scene: Scene,
  cx: number,
  cy: number,
  width: number,
  height: number,
  t: number,
  lane: number,
) {
  const x = round(cx),
    y = round(cy)
  // A wide two-player camera is centered on short rooms, so its origin
  // can be negative. Start each cached panorama at the visible left edge.
  const scroll = Math.max(0, x)
  d.r(x, y, width + 2, height + 2, tones[scene][0])
  if (scene === 'karst' || scene === 'post' || scene === 'spring') {
    for (const front of [false, true]) {
      const art = cache(scene + '/' + front, 1650, 400, (b) => underLayer(b, scene, front))
      d.blit(art, x - round(scroll * (front ? 0.46 : 0.23)) - lane * 87, -ceiling)
    }
    motes(d, scene, x, width, t, lane)
    return
  }
  const outdoors = scene === 'river' || scene === 'home'
  if (scene === 'gallery') {
    d.blit(
      cache('gallery.hall', 1480, 360, (b) => {
        b.save(0, 110)
        atrium(b)
        b.end()
      }),
      x - round(scroll * 0.42) - 155,
      -110,
    )
  } else if (scene === 'basalt') {
    d.blit(cache('organ.sun', 1396, 350, basaltSky), x - round(scroll * 0.29), -108)
  } else if (outdoors && lane === 0) {
    d.blit(layer('sky', scene), x - round(scroll * 0.09), -108)
    d.blit(layer('far', scene), x - round(scroll * 0.2), -108)
    for (let i = 0; i < 58; i++) {
      const X = x + wrap(i * 139 - round(scroll * 0.2) + Math.floor(t / 12), width + 40) - 20
      d.r(X, 94 + ((17 * i) % 34), 2 + ((i * 3 + Math.floor(t / 9)) % 11), 1, i % 3 ? '#ffc587' : '#ffe9a4')
    }
    d.blit(layer('pine', scene), x - round(scroll * 0.42), -108)
    for (let j = 0; j < 3; j++) {
      const X = x + wrap(179 + j * 11 + Math.floor(t * 0.48) - scroll * 0.2, width + 60) - 30,
        Y = 9 + j * 6 + Math.sin(t / 64 + j) * 3
      const dy = Math.sin(t * 0.27 + j) > 0 ? -2 : 2
      d.path('#623159', [X - 3, Y + dy, X, Y, X + 3, Y + dy])
    }
  } else d.blit(layer('mine', outdoors ? 'mine' : scene), x - round(scroll * 0.34), -108)
  const rng = seeded(293 - lane)
  for (let i = 0; i < 32; i++) {
    const X = x + wrap(rng(850) - t * 0.08 - scroll * 0.6, width + 16) - 8,
      Y = round(rng(188) - 47 + Math.sin(i + t * 0.028) * 9)
    const q = Math.sin(i + t * 0.04)
    if (q > -0.45) {
      d.r(X, Y, q > 0.8 ? 2 : 1, 1, IVORY)
      if (q > 0.72) d.halo(X, Y, 6, GOLD, 0.7)
    }
  }
}
export function platform(d: Ink, p: Platform, scene: Scene) {
  const w = round(p.end - p.x),
    y = round(p.y),
    wood = ['bridge', 'lift', 'ledge', 'bar', 'rail', 'piston', 'key'].includes(p.kind)
  if (wood) {
    const b = p.kind === 'piston',
      metal = b || p.kind === 'lift'
    d.r(p.x, y, w, b ? 65 : 12, NIGHT)
    d.r(p.x + 1, y + 1, w - 2, 8, metal ? '#575270' : '#a3563c')
    d.r(p.x, y, w, 2, metal ? '#ffd75a' : '#ffcf75')
    d.r(p.x, y + 3, w, 2, metal ? '#adb6ce' : '#db8050')
    for (let i = 5; i < w; i += 13) {
      d.r(p.x + i, y + 1, 2, 8, NIGHT)
      d.r(p.x + i + 3, y + 2, 2, 2, IVORY)
      if (b) d.r(p.x + i - 2, y + 12, 5, 60, '#73617a')
    }
    if (b) d.r(p.x, y + 13, w, 3, '#ce733d')
    return
  }
  if (scene === 'gallery') {
    d.blit(
      cache('marble/' + w, w, 141, (m) => marble(m, 0, 0, w, 141)),
      p.x,
      p.y,
    )
    return
  }
  if (scene === 'basalt' && !p.rise) {
    const b = cache('basalt/' + w + '/' + p.x, w, 185, (q) => {
      const n = Math.max(1, Math.round(w / 27))
      for (let j = 0; j < n; j++) {
        const x = round((j * w) / n),
          len = round(((j + 1) * w) / n) - x
        column(q, x, 5, len, 180, tones.basalt, 5 + (j % 3))
        q.r(x, 4, len, 2, '#faa36b')
        q.r(x + 1, 4, len - 3, 1, '#ffdf92')
      }
    })
    d.blit(b, p.x, y - 5)
    return
  }
  const tile = cache(
    'path/' + scene + '/' + w + '/' + p.rise + '/' + p.x,
    w + 4,
    200 + Math.abs(p.rise),
    (q) => {
      const r = seeded(526 + p.x),
        pal = tones[scene],
        lush = scene === 'river' || scene === 'home'
      q.save(2, 40 - Math.min(0, p.rise))
      const rock = new Ink(w, 158)
      cliff(rock, 0, 0, w, 158, pal, p.x + 88)
      for (let i = 0; i < w; i++) {
        const h = round((p.rise * i) / w),
          edge = r(3)
        q.c.drawImage(rock.canvas, i, 0, 1, 158, i, h, 1, 158)
        q.r(i, h, 1, 5 + edge, pal[3])
        q.r(i, h, 1, 3 + edge, pal[4])
        q.r(i, h - 1, 1, 2, lush ? '#ffe487' : '#ffd697')
        if (r() < 0.22) q.dot(i, h + 2, IVORY)
      }
      for (let i = 2; i < w - 6; i += 6 + r(15)) {
        const h = round((p.rise * i) / w),
          s = 1 + r(4)
        q.oval(i, h + 5, s, s * 0.65, pal[2])
        q.r(i - s + 2, h + 4, s, 1, pal[3])
        if (lush && r() > 0.41) grass(q, i, h - 1, 3 + r(10), '#4c7461', '#a8ac53')
        if (lush && r() > 0.8) blossom(q, i, h - 2, r() > 0.45 ? '#ff7766' : IVORY)
        if (!lush && r() > 0.91) gem(q, i, h - 1, 2 + r(2), 4 + r(8), pal[4], r(4))
      }
      q.end()
    },
  )
  d.blit(tile, p.x - 2, y - 40 + Math.min(0, p.rise))
}

export function column(d: Ink, x: number, y: number, w: number, h: number, pal: string[], sides = 6) {
  const [black, shadow, mid, light, edge] = pal,
    H = Math.max(2, round(w * 0.12)),
    a = Math.floor(w * 0.23)
  d.r(x, y, w, h, black)
  d.r(x + 1, y, a, h, light)
  d.r(x + a + 1, y, w - 2 * a - 2, h, mid)
  d.r(x + w - a, y, a - 1, h, shadow)
  d.r(x + 2, y, 1, h, edge)
  d.r(x + w - a, y, 1, h, black)
  for (let k = 1; k < 7; k++) {
    const n = round(x + wrap(k * 31 + x, w - 5)),
      Y = y + wrap(k * 27 + x, h)
    d.r(n, Y, 1, Math.min(w * 0.58, h + y - Y), k % 2 ? black : shadow)
  }
  d.poly(light, [x, y, x + a, y - H, x + w - a, y - H, x + w - 1, y, x + w - a, y + H, x + a, y + H])
  d.path(black, [x, y, x + a, y + H, x + w - a, y + H, x + w - 1, y])
  d.path(edge, [x, y, x + a, y - H, x + w - a, y - H])
  if (sides === 5) d.line(x + a, y - H, x + w * 0.62, y, edge)
  if (sides === 7) d.line(x + w - a, y - H, x + w * 0.5, y + H, mid)
}
function basaltSky(d: Ink) {
  const r = seeded(725928)
  d.save(0, 108)
  d.gradient(0, -108, d.w, 293, ['#36204f', '#a03d6c', '#ff9057', '#ffda7d', '#4d2951'], 3)
  for (let j = 0; j < 63; j++)
    cloud(d, r(1269), r(115) - 72, 56 + r(127), 4 + r(8), '#c45c69', '#f69268', j + 5)
  d.oval(266, 39, 33, 33, '#fff7bc')
  for (let j = 0; j < 7; j++) d.r(233, 43 + j * 5, 68, 1, '#ffb368')
  ridge(d, d.w, 125, 94, 158, ['#aa4962', '#bb5963'], 412)
  ridge(d, d.w, 142, 101, 162, ['#75335a', '#93405e'], 848)
  for (let j = 0; j < 84; j++) {
    const x = j * 17,
      y = round(66 + Math.sin(j * 0.44) * 27 + r(21))
    column(d, x, y, 18, 190, ['#4a2551', '#542451', '#63305a', '#89405f', '#d46562'], 5 + (j % 3))
  }
  for (let i = 0; i < 22; i++) {
    const x = i * 68 + 14,
      y = 83 + round(Math.cos(i * 0.99) * 37)
    if (i % 4 !== 2) {
      for (let j = 0; j < 5; j++) {
        const xx = x + j * 13
        column(d, xx, y + round(r(38)), 14, 164, ['#2e1d40', '#372048', '#42204d', '#602954', '#ad5362'], 6)
      }
    }
    for (let j = 0; j < 5; j++) d.r(x + r(80), y + 15 + r(48), 1, 9 + r(13), '#9c4161')
  }
  d.end()
}
