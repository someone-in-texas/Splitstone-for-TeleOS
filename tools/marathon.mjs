import { session } from '../tests/session.mjs'
import { playNight } from '../tests/night-pilot.mjs'

const rounds = Number(process.argv[2] || 120)
for (const seats of [[3], [1, 3], [0, 1, 3], [0, 1, 2, 3]]) {
  const s = session(seats)
  console.log(seats, playNight(s, rounds, false))
}
