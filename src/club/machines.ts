// Pip's Puzzle Club. Each machine takes a single integer command on a
// compact board. Cursors, seats and animation never affect what a move does.
export type Machine =
  | { kind: 'locks'; volume: number[] }
  | { kind: 'organ'; pegs: number }
  | { kind: 'copies'; floors: string[][]; mirror: number }
  | { kind: 'loom'; wide: number }
  | { kind: 'train'; stops: number[][]; track: number[][] }
  | { kind: 'cases'; blocks: number[][] }

export type State = number[]
export type Plan = Machine & { name: string; start: State; goal: State; par: number }
export const arrows = ['↑', '→', '↓', '←']
export const ABC = 'ABCDEFGHIJKLMNO'
export const symbols = ['Sun', 'Peak', 'Box', 'Kite']

export function match(s: State, goal: State) {
  return goal.every((n, i) => n === s[i])
}
export function actions(m: Machine) {
  switch (m.kind) {
    case 'locks':
      return 9
    case 'organ':
      return m.pegs * m.pegs
    case 'copies':
      return 4
    case 'loom':
      return 3 + m.wide
    case 'train':
      return m.stops.length
    case 'cases':
      return m.blocks.length * 2
  }
}
export function reflected(m: Extract<Machine, { kind: 'copies' }>, dir: number) {
  // The second office has a reflected plan. Read the two arrows in the margin.
  return [(4 - dir) % 4, (6 - dir) % 4, (dir + 2) % 4, (dir + 1) % 4][m.mirror]
}
function glide(floor: string[], k: number, d: number) {
  const w = floor[0].length,
    step = [-w, 1, w, -1][d]
  for (;;) {
    const n = k + step
    if (
      n < 0 ||
      n >= floor.length * w ||
      Math.abs((n % w) - (k % w)) > 1 ||
      floor[Math.floor(n / w)][n % w] === '#'
    )
      return k
    k = n
  }
}
export function blockCells(b: number[], pos: number) {
  const [vertical, fixed, length] = b
  const start = vertical ? pos * 6 + fixed : fixed * 6 + pos
  return Array.from({ length }, (_, i) => start + i * (vertical ? 6 : 1))
}
function shift(m: Extract<Machine, { kind: 'cases' }>, s: State, a: number) {
  const i = a >> 1,
    [vertical, fixed, length] = m.blocks[i]
  const n = s[i] + (a % 2 ? length : -1)
  if (n < 0 || n >= 6) return
  const x = vertical ? fixed : n,
    y = vertical ? n : fixed
  for (let j = 0; j < s.length; j++)
    if (i !== j) {
      const [v, f, l] = m.blocks[j],
        k = v ? y : x
      if ((v ? x : y) === f && k >= s[j] && k < s[j] + l) return
    }
  const out = s.slice()
  out[i] += a % 2 ? 1 : -1
  return out
}
export function move(m: Machine, s: State, a: number): State | undefined {
  if (a < 0 || a >= actions(m) || !Number.isInteger(a)) return
  if (m.kind === 'cases') return shift(m, s, a)
  const out = s.slice()
  switch (m.kind) {
    case 'locks': {
      const j = a % 3,
        k = (j + 1) % 3
      if (a < 3) out[j] = m.volume[j]
      else if (a < 6) {
        const flow = Math.min(s[j], m.volume[k] - s[k])
        out[j] -= flow
        out[k] += flow
      } else out[j] = 0
      if (s[j] === out[j]) return
      break
    }
    case 'organ': {
      const from = Math.floor(a / m.pegs),
        to = a % m.pegs
      const lifted = s.indexOf(from),
        top = s.indexOf(to)
      if (lifted < 0 || from === to || (top >= 0 && top < lifted)) return
      out[lifted] = to
      break
    }
    case 'copies': {
      out[0] = glide(m.floors[0], s[0], a)
      out[1] = glide(m.floors[1], s[1], reflected(m, a))
      if (out[0] === s[0] && out[1] === s[1]) return
      break
    }
    case 'loom': {
      const w = m.wide,
        n = a < w ? 3 : w
      const pos = (i: number) => (a < w ? a + i * w : (a - w) * w + i)
      for (let i = 0; i < n; i++) out[pos((i + 1) % n)] = s[pos(i)]
      if (match(s, out)) return
      break
    }
    case 'train': {
      const k = m.track.findIndex(([u, v]) => (u === s[0] && v === a) || (v === s[0] && u === a))
      if (k === -1) return
      out[0] = a
      out[1] |= 1 << k
      break
    }
  }
  return out
}
// Use a compact exact key. Every component is a small nonnegative integer.
// A train needs a wider field for the bit set of tracks visited.
function key(m: Machine, s: State) {
  if (m.kind === 'train') return s[1] * 16 + s[0]
  const radix = m.kind === 'copies' ? 64 : m.kind === 'locks' ? 32 : m.kind === 'cases' ? 6 : 4
  let n = 0
  for (let i = 0; i < s.length; i++) n = n * radix + s[i]
  return n
}
export type Vertex = { s: State; via: number; parent: number; depth: number }
// Breadth first search proves the printed par and can offer a move from the
// actual position. Unreachable ice pockets can be undone or reset at any time.
export function explore(m: Machine, start: State, goal?: State, limit = 160000, avoid?: State) {
  const seen = new Set([key(m, start)])
  const q: Vertex[] = [{ s: start, via: -1, parent: -1, depth: 0 }]
  const count = actions(m)
  if (goal && match(start, goal)) return q
  for (let head = 0; head < q.length; head++) {
    const v = q[head]
    for (let a = 0; a < count; a++) {
      const s = move(m, v.s, a)
      if (!s || (avoid && match(s, avoid))) continue
      const id = key(m, s)
      if (seen.has(id)) continue
      seen.add(id)
      q.push({ s, via: a, parent: head, depth: v.depth + 1 })
      if ((goal && match(s, goal)) || q.length >= limit) return q
    }
  }
  return q
}
export function path(q: Vertex[], i = q.length - 1) {
  const out: number[] = []
  while (i > 0) {
    out.push(q[i].via)
    i = q[i].parent
  }
  return out.reverse()
}
export function solve(p: Plan, s = p.start) {
  const q = explore(p, s, p.goal)
  return match(q.at(-1)!.s, p.goal) ? path(q) : undefined
}
