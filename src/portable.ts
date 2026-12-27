import { openManaged } from './managed.ts'
import { campaignKey, decode, type Journey } from './saves.ts'

// Dialogue can be spoken by a rock (numeric seat) or a named character.
// Encode both as strings to keep the closed schema unambiguous.
function pack(f: Journey) {
  if (f.world)
    for (const bubble of f.world.dialogue) {
      if (typeof bubble.role === 'number') Object.assign(bubble, { role: String(bubble.role) })
    }
  return { label: f.name, payload: f }
}
export function openCampaigns() {
  return openManaged({
    keys: Array.from({ length: 6 }, (_, i) => [campaignKey(i), campaignKey(i) + '.good']),
    recover(copies) {
      for (const [index, raw] of copies.entries()) {
        const f = decode(raw)
        if (f) return { index, ...pack(f) }
      }
      return { status: 'damaged' }
    },
    unpack(payload) {
      const raw = JSON.stringify(payload, (k, v) =>
        k === 'role' && typeof v === 'string' && /^[0-3]$/.test(v) ? Number(v) : v,
      )
      if (!decode(raw)) throw Error('Invalid campaign')
      return [raw, null]
    },
    pack(copies, changed) {
      if (changed !== 0) return null
      const f = decode(copies[0])
      if (!f) throw Error('Invalid campaign')
      return pack(f)
    },
  })
}
