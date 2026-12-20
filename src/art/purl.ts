import { Ink, GOLD, MINT, IVORY, NIGHT, ROSE, gleam, mix, round } from './ink.ts'

// Bank anchor is at the base of the letter or the waterline of the boat.
export function envelope(d: Ink, x: number, y: number, seal = ROSE) {
  d.save(x, y)
  d.r(-12, -16, 25, 17, NIGHT)
  d.r(-11, -15, 23, 15, '#ebae71')
  d.r(-10, -14, 21, 13, IVORY)
  d.poly('#ffc886', [-11, -2, -2, -10, 2, -10, 11, -2])
  d.path('#af5943', [-11, -14, 0, -6, 11, -14], 2)
  d.poly('#fff9df', [-11, -15, 0, -7, 12, -15])
  d.oval(0, -7, 4, 4, '#8a393e')
  d.oval(0, -8, 3, 3, seal)
  gleam(d, -1, -9, 1)
  d.end()
}
export function boat(d: Ink, x: number, y: number, c = GOLD, lit = false) {
  d.save(x, y)
  if (lit) {
    d.halo(0, -12, 24, c, 0.65)
    d.oval(0, -13, 5, 7, NIGHT)
    d.oval(0, -13, 4, 6, c)
    d.r(-2, -16, 5, 8, IVORY)
    d.r(-3, -19, 7, 2, '#a24349')
    d.r(-3, -9, 7, 2, '#873845')
    d.oval(0, -14, 1, 2, '#fffef4')
  }
  d.poly(NIGHT, [-18, -11, -7, -9, -1, -17, 7, -9, 18, -11, 9, 0, -9, 0])
  d.poly(IVORY, [-15, -10, -1, -14, 15, -10, 8, -1, -8, -1])
  d.poly('#dfa86e', [-12, -9, -1, -14, 12, -9, 2, -5])
  d.poly('#fff9e1', [-7, -7, 0, -15, 7, -7])
  d.poly('#e9b886', [0, -15, 7, -7, 0, -6])
  d.poly(mix(c, NIGHT, 0.23), [-15, -10, 8, -1, -8, -1])
  d.poly(c, [15, -10, 8, -1, -9, -1])
  d.path(IVORY, [-15, -10, 0, -6, 15, -10])
  d.line(0, -6, -8, -2, IVORY)
  d.r(-8, -2, 17, 1, mix(c, IVORY, 0.4))
  d.end()
}

// Purl faces the reader, with a postal visor, shell-pink pincers,
// long feelers and a wax stamp in the right claw.
export function purl(d: Ink, x: number, y: number, t: number, scale = 1) {
  const pale = '#fff2d8',
    blush = '#f8a195',
    coral = '#e27077',
    shadow = '#9c465f',
    cap = '#248583',
    dark = '#1b3653'
  const nod = round(Math.sin(t * 0.073)),
    wave = round(Math.sin(t * 0.098) * 1.5)
  d.save(x, y, scale)
  d.oval(-9, -4, 11, 4, NIGHT)
  d.oval(-9, -5, 10, 3, coral)
  for (let j = 0; j < 4; j++) {
    d.r(-16 + j * 4, -7, 2, 5, blush)
    d.r(-15 + j * 4, -7, 1, 5, shadow)
  }
  for (const k of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const u = k * (7 + j * 3)
      d.path(NIGHT, [k * 6, -11, u, -6, u + k, -2], 2)
      d.path(blush, [k * 6, -11, u, -7, u + k, -2])
    }
  d.oval(0, -10, 12, 8, NIGHT)
  d.oval(0, -10, 11, 7, cap)
  d.poly(dark, [-10, -13, 10, -13, 1, -4])
  d.r(-2, -9, 5, 5, GOLD)
  d.r(-1, -8, 3, 3, shadow)
  d.save(0, nod)
  for (const k of [-1, 1]) {
    d.path(NIGHT, [6 * k, -26, 13 * k, -39, 19 * k, -42 + wave, 22 * k, -39 + wave], 2)
    d.path(blush, [6 * k, -26, 13 * k, -39, 19 * k, -42 + wave, 22 * k, -39 + wave])
    d.oval(k * 22, -39 + wave, 1, 1, GOLD)
  }
  d.oval(1, -21, 15, 11, NIGHT)
  d.oval(1, -21, 14, 10, coral)
  d.oval(1, -22, 14, 9, blush)
  d.oval(2, -22, 12, 9, pale)
  for (const k of [-1, 1]) {
    const X = 1 + k * 8
    d.oval(X, -26, 5, 6, NIGHT)
    d.oval(X, -26, 4, 5, pale)
    if (t % 175 < 164) {
      d.oval(X + 1, -26, 3, 4, dark)
      d.oval(X + 1, -25, 2, 3, NIGHT)
      d.r(X, -28, 2, 2, IVORY)
      d.dot(X + 2, -24, MINT)
    } else d.r(X - 2, -26, 5, 2, NIGHT)
    d.r(X - 2, -19, 4, 2, blush)
    d.line(1 + k * 5, -18, 1 + k * 15, -14, shadow)
    d.line(1 + k * 6, -17, 1 + k * 15, -12, blush)
  }
  d.path(shadow, [-2, -19, 0, -17, 3, -17, 5, -19])
  d.poly(NIGHT, [-12, -32, -9, -40, 0, -44, 10, -41, 13, -34, 16, -32, 14, -29, -6, -30])
  d.poly(cap, [-10, -34, -8, -40, 0, -42, 9, -40, 12, -33])
  d.line(-6, -40, 5, -41, MINT)
  d.r(-10, -35, 22, 3, dark)
  d.poly(MINT, [-10, -32, 12, -34, 15, -32, 5, -31])
  d.r(-2, -40, 7, 6, GOLD)
  d.path(dark, [-2, -39, 1, -36, 4, -39])
  d.end()
  for (const k of [-1, 1]) {
    d.save(15 * k, -11 + k * wave, k, 1)
    d.oval(-1, 0, 6, 5, NIGHT)
    d.oval(-1, 0, 5, 4, coral)
    d.poly(NIGHT, [-5, -2, -4, -10, 0, -7, 3, -5, 7, -11, 8, -4, 5, 2])
    d.poly(blush, [-4, -2, -3, -8, 2, -3, 6, -8, 6, -4, 3, 2, -2, 2])
    d.r(-3, -4, 2, 3, pale)
    d.line(3, -3, 5, -5, pale)
    d.end()
  }
  d.oval(18, -19 + wave, 2, 3, '#9e4755')
  d.r(17, -19 + wave, 3, 6, '#e97661')
  d.r(15, -15 + wave, 7, 3, NIGHT)
  d.r(15, -15 + wave, 7, 2, GOLD)
  d.end()
}
