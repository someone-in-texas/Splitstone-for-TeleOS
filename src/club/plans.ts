import { ABC, type Plan } from './machines.ts'

const digits = (s: string) => Array.from(s, Number)
function locks(name: string, volume: number[], goal: number[], par: number): Plan {
  return { kind: 'locks', name, volume, start: [0, 0, 0], goal, par }
}
function organ(name: string, from: string, to: string, par: number): Plan {
  return { kind: 'organ', name, pegs: 4, start: digits(from), goal: digits(to), par }
}
function copies(
  name: string,
  mirror: number,
  left: string,
  right: string,
  other: number,
  goal: number[],
  par: number,
): Plan {
  return {
    kind: 'copies',
    name,
    mirror,
    floors: [left.split('/'), right.split('/')],
    start: [28, other],
    goal,
    par,
  }
}
function loom(name: string, from: string, par: number): Plan {
  const wide = from.length / 3
  return {
    kind: 'loom',
    name,
    wide,
    start: digits(from).reverse(),
    goal: digits(
      '210'
        .split('')
        .map((s) => s.repeat(wide))
        .join(''),
    ),
    par,
  }
}
function train(name: string, grid: string, lines: string, arrival: string, par: number): Plan {
  const stops = grid.split(' ').map(digits),
    track = lines.split(' ').map((s) => Array.from(s, (c) => ABC.indexOf(c)))
  return {
    kind: 'train',
    name,
    stops,
    track,
    start: [0, 0],
    goal: [ABC.indexOf(arrival), (1 << track.length) - 1],
    par,
  }
}
function cases(name: string, layout: string, from: string, par: number): Plan {
  return { kind: 'cases', name, blocks: layout.split(' ').map(digits), start: digits(from), goal: [4], par }
}

export const families = [
  'Waterworks',
  'The stone organ',
  'Carbon copies',
  'Prism loom',
  'Night mail',
  'Packing day',
]
export const descriptions = [
  'Match the marks in all three tanks. Pour to the next tank until it fills or yours runs dry.',
  'Rebuild the stacks in the sketch. Lift a top slab. Set it on an empty post or a larger slab.',
  'Park both stamps on their stars. Choose a direction and watch the two arrows. Stamps slide until stopped.',
  'Match the cloth on the right. A row moves right. A column moves down. The last gem wraps around.',
  'Ride every rail at least once. Finish at the star. A bright track means you have already been there.',
  'Slide the gold case out to the right. A case can only move along its length. Count each square.',
]
export const sets: Plan[][] = [
  [
    locks('A little lift', [2, 3, 5], [0, 2, 0], 2),
    locks('Half a bucket', [3, 5, 7], [1, 5, 0], 4),
    locks('Three drops', [4, 7, 9], [1, 0, 8], 6),
    locks('Wet feet', [5, 6, 9], [3, 3, 9], 8),
    locks('Cold spring', [3, 7, 11], [2, 5, 11], 10),
    locks('Flood plain', [6, 10, 15], [6, 7, 6], 12),
    locks('Surplus rain', [7, 11, 16], [5, 11, 3], 14),
    locks('The high mark', [10, 13, 16], [9, 0, 9], 17),
  ],
  [
    organ('Tuning up', '00', '33', 3),
    organ('Three voices', '000', '222', 5),
    organ('Four corners', '0123', '3322', 7),
    organ('Change of key', '0000', '3333', 9),
    organ('Broken chord', '01032', '23333', 10),
    organ('Fifth wheel', '00000', '22222', 13),
    organ('Six for supper', '000000', '333333', 17),
    organ('The tallest pipe', '0000000', '1111111', 25),
  ],
  [
    copies(
      'In duplicate',
      0,
      '....#../......#/#....../......./.......',
      '......./...#.../.....#./.#...../.......',
      6,
      [20, 0],
      2,
    ),
    copies(
      'Last delivery',
      0,
      '......./.#...../.....##/......./.#.....',
      '...#.../......./....#.#/......./....#..',
      34,
      [6, 0],
      3,
    ),
    copies(
      'Fold along line',
      1,
      '.....#./...##../..#..../......./....#..',
      '.##.#../......./.....#./......./..#....',
      6,
      [4, 29],
      5,
    ),
    copies(
      'The wrong end',
      2,
      '......./..#..../.....##/......./...#...',
      '......./##...../......./.....#./....#..',
      34,
      [6, 0],
      6,
    ),
    copies(
      'Loose sheets',
      1,
      '......./......./....#../....#.#/.##....',
      '..#.#../#....../......./.....#./...#...',
      6,
      [5, 29],
      8,
    ),
    copies(
      'Return to sender',
      2,
      '....#../......./#.#..#./.....##/.#.....',
      '.....#./.....#./#.....#/......./.#..#..',
      34,
      [6, 7],
      9,
    ),
    copies(
      'Quarter turn',
      3,
      '..#..../.#..#.#/.#...../.#...#./...#...',
      '......./.#...../##....#/#.#..../..#.#..',
      6,
      [20, 31],
      11,
    ),
    copies(
      'Ink everywhere',
      3,
      '..#..../......./.#...../###..#./....#..',
      '...#.../#....../.##..../..#..../...##..',
      34,
      [6, 2],
      14,
    ),
  ],
  [
    loom('One stitch', '200011122', 1),
    loom('Thread the eye', '020101221', 2),
    loom('Turn the hem', '002102211', 3),
    loom('Cross grain', '002011212', 4),
    loom('The wider world', '022110001221', 5),
    loom('Ribbons', '100022011122', 6),
    loom('Warp and weft', '212112200001', 8),
    loom('Cut crystal', '221121120000', 10),
  ],
  [
    train('The village line', '01 10 21 32', 'AB BC CD', 'D', 3),
    train('Around the hill', '01 10 21 12 31', 'AB BC CD DA CE', 'E', 7),
    train('Lake crossing', '00 10 20 02 12 22', 'AB BC DE EF AD BE CF', 'F', 9),
    train('Lost luggage', '00 10 20 01 11 21 22', 'AB BC AD DE EF CF BE FG', 'D', 11),
    train('Two bridges', '01 10 12 21 30 32 41', 'AB BD DC CA DE EG GF FD', 'G', 12),
    train('Split ticket', '01 10 12 20 22 31 40 42', 'AB AC BD CE DF EF FG FH BC DE', 'H', 14),
    train('Mountain loop', '00 10 20 01 11 21 02 12 22', 'AB BC AD BE CF DE EF DG EH FI GH HI', 'I', 16),
    train(
      'Last collection',
      '01 10 11 12 20 22 30 31 32 41',
      'AB AD BC CD BE DF EG FI GH HI GJ IJ AC CH',
      'H',
      18,
    ),
  ],
  [
    cases('A clear path', '022 102 112 152 153', '03413', 5),
    cases('Two short rows', '022 152 042 122 032', '02120', 7),
    cases('The long shelf', '022 152 132 042 122', '01222', 9),
    cases('Night porter', '022 042 133 152 032', '03023', 11),
    cases('Crowded house', '022 002 122 002 112 112 152 132 012 152', '0412044142', 14),
    cases('Heavy lifting', '022 042 132 002 052 102 132 123', '01231440', 18),
    cases('Lost and found', '022 123 032 032 142 052 002 102', '00424043', 22),
    cases('Mind the glass', '022 042 053 102 112 133 143 122', '03344004', 32),
  ],
]
export const plans = sets.flat()
export const planId = (p: Plan) => p.kind + '.' + ((plans.indexOf(p) % 8) + 1)
export const planById = (id: string) => plans.find((p) => planId(p) === id)
