import { lines, Roof } from './dash.ts'
import { courts, grade, type Court } from './moon.ts'
import { boardNames, twists, quantity, award, contribution, highlights, type Round } from './rules.ts'

export type Guest = { game: 'moon' | 'dash'; index: number }
export interface Result {
  title: string
  rule: string
  score: number
  medal: number
  players: string
  highlight: string
  cheers: string[]
  detail: string
  best: boolean
}
export const guestName = (guest: Guest) => (guest.game === 'moon' ? courts[guest.index] : lines[guest.index])
export const guestTitle = (guest: Guest) => (guest.game === 'moon' ? 'Moonball' : 'Trestle Dash')
const roster = (m: { changed: boolean; players: number }) => (m.changed ? 'Mixed' : m.players + 'P')
export function boardResult(a: Round): Result {
  return {
    title: boardNames[a.id],
    rule: twists[a.twist],
    score: a.score,
    medal: award(a),
    players: roster(a),
    highlight: quantity(a.family, a.progress),
    cheers: highlights(a),
    detail: a.longest + 'x chain',
    best: a.record,
  }
}
export function guestResult(g: Guest, m: Roof | Court): Result {
  const dash = m instanceof Roof
  const medal = dash ? m.medal : grade(m.rings, m.practice)
  const highlight = dash
    ? m.lit + ' lanterns   •   ' + m.perfect + ' perfect moves'
    : m.rings + ' bells   •   ' + m.catches + ' catches'
  const detail = dash
    ? m.clean + ' full waves   •   ' + m.longest + 'x chain'
    : m.team + ' teammate returns   •   ' + m.longest + 'x rally'
  return {
    title: guestName(g),
    rule: guestTitle(g),
    score: m.score,
    medal,
    players: roster(m),
    highlight,
    cheers: dash
      ? m.riders.map((r) => contribution(r.hits, 'clear'))
      : m.returns.map((n) => contribution(n, 'catch', 'catches')),
    detail,
    best: m.record,
  }
}

// Keep a session recap separate from the permanent, per-layout scorebook.
// A rematch replaces the current round. Changing games preserves the set list.
export class Night {
  history: Result[] = []
  page = 0
  guest?: Guest
  private guests: Guest[] = []
  private lastGuest?: Guest['game']
  sinceGuest = 0
  get offer() {
    return this.guests[0]
  }
  get latest() {
    return this.history.at(-1)!
  }
  get total() {
    return this.history.reduce((n, q) => n + q.score, 0)
  }
  get pages() {
    return Math.max(1, Math.ceil(this.history.length / 6))
  }
  next(first: boolean, takeGuest: boolean) {
    this.guest = undefined
    if (!first) {
      const g = this.guests.shift()!
      if (takeGuest) {
        this.guest = g
        this.lastGuest = g.game
      } else this.guests.push(g)
    }
    if (!this.guests.length) {
      for (let i = 0; i < Math.max(courts.length, lines.length); i++) {
        if (i < lines.length) this.guests.push({ game: 'dash', index: i })
        if (i < courts.length) this.guests.push({ game: 'moon', index: i })
      }
      if (this.guest?.game === this.offer.game) this.guests.push(this.guests.shift()!)
    }
    this.sinceGuest = this.guest ? 0 : this.sinceGuest + 1
    // Every fourth round defaults to the center card. Rotating a two-game
    // queue by four each time would offer the same game all evening.
    if (this.sinceGuest === 3 && this.offer.game === this.lastGuest) {
      const other = this.guests.findIndex((g) => g.game !== this.lastGuest)
      if (other > 0) this.guests.unshift(this.guests.splice(other, 1)[0])
    }
  }
  record(turn: number, q: Result) {
    this.history[turn - 1] = q
    this.page = this.pages - 1
  }
}
