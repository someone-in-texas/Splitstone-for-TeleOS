import { type Input, K, blank, menuDirection } from '../input.ts'
import { four, wrap } from '../util.ts'

function signalIndex(direction: number) {
  return direction === K.left ? 1 : direction === K.up ? 2 : direction === K.right ? 3 : 0
}

export class Crew {
  // Controller slots and rock IDs are deliberately different domains.
  seats = [-1, -1, -1, -1]
  picker = four(() => -1)
  private hold = four(() => 0)
  private direction = four(() => 0)
  private requested = four(() => 0)
  want = four(() => -1)
  glow = four(() => 0)
  overview = false
  signaling = four(() => false)
  pingTime = four(() => 0)
  symbol = four(() => 0)
  get people() {
    return [0, 1, 2, 3].filter((i) => this.seats[i] >= 0)
  }
  get count() {
    return this.people.length
  }
  get first() {
    return this.people[0] ?? 0
  }
  owner(rock: number) {
    return this.seats.indexOf(rock)
  }
  join(seat: number, preferred = seat) {
    if (this.seats[seat] >= 0) return false
    for (let j = 0; j < 4; j++) {
      const id = wrap(preferred + j, 4)
      if (this.owner(id) < 0) {
        this.seats[seat] = id
        this.glow[id] = 55
        this.cancel()
        return true
      }
    }
    return false
  }
  leave(seat: number) {
    this.seats[seat] = -1
    this.cancel()
  }
  cancel() {
    this.picker.fill(-1)
    this.hold.fill(0)
    this.direction.fill(0)
    this.want.fill(-1)
    this.requested.fill(0)
    this.symbol.fill(0)
    this.pingTime.fill(0)
    this.signaling.fill(false)
  }
  claim(seat: number, id: number, picked = false) {
    const other = this.owner(id),
      old = this.seats[seat]
    if (old < 0 || old === id || id < 0 || id > 3) {
      this.want[seat] = -1
      return false
    }
    if (other >= 0) {
      // A tap still skips occupied rocks if there are spares. Choosing
      // another player's portrait explicitly offers a trade at any size.
      if (!picked && this.count < 4) return false
      if (this.want[other] !== old) {
        this.want[seat] = id
        this.requested[seat] = 360
        return false
      }
      this.seats[other] = old
      this.glow[old] = 52
      this.picker[other] = -1
      this.hold[other] = this.direction[other] = 0
    }
    this.seats[seat] = id
    this.glow[id] = 52
    // Only offers involving these two rocks expire. A second pair can
    // complete their own swap on the very same tick.
    for (let i = 0; i < 4; i++)
      if (i === seat || i === other || this.want[i] === old || this.want[i] === id) {
        this.want[i] = -1
        this.requested[i] = 0
      }
    return true
  }
  cycle(seat: number, step: number) {
    for (let j = 1; j < 4; j++) {
      const id = wrap(this.seats[seat] + step * j, 4)
      if (this.owner(id) < 0 || this.count === 4) return this.claim(seat, id)
    }
    return false
  }
  resolve(pads: Input[], toggle: boolean, onPing: (id: number, symbol: number) => void) {
    const actions = four(() => blank)
    const initial = this.seats.slice()
    let viewed = false
    for (let i = 0; i < 4; i++) {
      if (this.glow[i]) this.glow[i]--
      if (this.requested[i] && !--this.requested[i]) this.want[i] = -1
    }
    // Stable seat order arbitrates simultaneous choices. A shoulder release is a
    // cycle only if a picker has never opened during that press.
    for (const seat of this.people) {
      const f = pads[seat] || blank,
        old = initial[seat],
        shoulder = K.prev | K.next,
        direction = menuDirection(f)
      if (old !== this.seats[seat]) continue
      if (f.press & K.view && !viewed) {
        this.overview = !this.overview
        viewed = true
      }
      if (
        toggle &&
        this.picker[seat] === -1 &&
        (this.signaling[seat] || (f.press & K.ping && f.held & K.down))
      ) {
        if (!this.signaling[seat]) {
          this.signaling[seat] = true
          this.pingTime[seat] = 18
          this.symbol[seat] = 0
        } else if (f.press & (K.ping | K.a | K.b)) {
          if (!(f.press & K.b)) onPing(old, this.symbol[seat])
          this.signaling[seat] = false
          this.symbol[seat] = 0
          // The toggle sends on press. Consume the rest of this trigger gesture.
          this.pingTime[seat] = f.held & K.ping ? -1 : 0
        } else if (direction) this.symbol[seat] = signalIndex(direction)
        continue
      }
      if (this.picker[seat] >= 0) {
        const key = direction || f.press & shoulder
        const step = key & (K.left | K.up | K.prev) ? -1 : key & (K.right | K.down | K.next) ? 1 : 0
        this.picker[seat] = wrap(this.picker[seat] + step, 4)
        if (f.press & (K.a | K.b) || (!toggle && f.lift & shoulder)) {
          const target = this.picker[seat]
          if (f.press & K.b) this.want[seat] = -1
          else if (initial.indexOf(target) === this.owner(target)) this.claim(seat, target, true)
          this.picker[seat] = -1
          this.hold[seat] = 0
          this.direction[seat] = 0
        }
        continue
      }
      if (f.press & shoulder) {
        this.hold[seat] = 0
        this.direction[seat] = f.press & K.next ? 1 : -1
      }
      if (
        (this.direction[seat] && f.held & shoulder && ++this.hold[seat] >= 18) ||
        (toggle && f.press & shoulder && f.held & K.up)
      ) {
        this.picker[seat] = old
        this.hold[seat] = 0
        continue
      }
      if (this.direction[seat] && f.lift & shoulder) {
        // Derive all targets from the original assignment. A losing claim must
        // not skip past the winner and end up on an unrelated third character.
        for (let j = 1; j < 4; j++) {
          const id = wrap(old + this.direction[seat] * j, 4)
          if (!initial.includes(id) || this.count === 4) {
            this.claim(seat, id)
            break
          }
        }
        this.hold[seat] = 0
        this.direction[seat] = 0
      }
      if (this.pingTime[seat] < 0) {
        if (!(f.held & K.ping)) this.pingTime[seat] = 0
      } else if (f.held & K.ping) {
        if (++this.pingTime[seat] >= 18) {
          if (direction) this.symbol[seat] = signalIndex(direction)
          continue
        }
      }
      if ((f.lift & K.ping && this.pingTime[seat] > 0) || (f.press & K.ping && !(f.held & K.ping))) {
        onPing(this.seats[seat], this.pingTime[seat] >= 18 ? this.symbol[seat] : 0)
        this.pingTime[seat] = this.symbol[seat] = 0
      }
      if (this.seats[seat] === old) actions[old] = f
    }
    for (const seat of this.people) if (initial[seat] !== this.seats[seat]) actions[initial[seat]] = blank
    return actions
  }
}
