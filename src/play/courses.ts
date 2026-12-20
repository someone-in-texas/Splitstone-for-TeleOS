import { seq } from '../util.ts'

export type Obstacle = { x: number; over: boolean }
type Light = { x: number; y: number }
type Course = { gates: Obstacle[]; lights: Light[] }

// Negative distances are signs. On a replay alternate the sign and crate
// on every second gate. The coordinates and save indices stay stable.
const rides = new Map<string, [Course, Course]>()
function build(path: number[], remix: boolean): Course {
  const gates = path.map((x, i) => ({ x: Math.abs(x), over: remix && i % 2 ? x > 0 : x < 0 }))
  // A jump peaks after about 26 ticks. Leave low stretches to let the
  // wheels touch down and show where to launch the next arc.
  const lights = gates.length
    ? gates.flatMap(({ x, over }) => [-1, 0, 1].map((j) => ({ x: x + j * 56, y: over ? 19 : j ? 69 : 103 })))
    : seq(26, (i) => ({ x: 197 + i * 73 + [0, 12, 0, -12, 0][i % 5], y: [26, 69, 103, 69, 26][i % 5] }))
  return { gates, lights }
}
function course(id: string, path: number[]) {
  rides.set(id, [build(path, false), build(path, true)])
}
course('carbon.descent', [])
course('night.run', [520, 930, -1350, 1820, -2240, -2650, 3090, 3480])
course('night.rooftops', [410, -798, 1180, 1501, -1846, 2221, -2551, 2924, -3280, -3618, 4025, 4380, -4774])
const empty: Course = { gates: [], lights: [] }
export function railway(id: string, variant = 0) {
  return rides.get(id)?.[variant ? 1 : 0] ?? empty
}
export const rideCount = rides.size
export function sweeps(best: Record<string, number>) {
  let count = 0
  for (const [id, [ride]] of rides) if (best[id] === ride.lights.length) count++
  return count
}
