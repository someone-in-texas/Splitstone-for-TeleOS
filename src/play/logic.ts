import type { Input } from '../input.ts'
import type { Run } from './run.ts'
import type { Body, Platform } from './world.ts'
import type { Contact } from './motion.ts'
export interface Mechanism {
  holdFormation?: boolean
  drive?: (g: Run, inputs: Input[]) => void
  setup?: (g: Run) => void
  ground?: (g: Run, lane: number) => Platform[]
  right?: (g: Run, r: Body) => number
  help?: (g: Run) => string
  after?: (g: Run) => string
  goal?: (g: Run) => string
  prompt?: (g: Run, r: Body) => string
  act?: (g: Run, r: Body, f: Input, c: Contact) => void
  work?: (g: Run, r: Body, f: Input) => void
  tick?: (g: Run) => void
  ping?: (g: Run, r: Body) => string
}
