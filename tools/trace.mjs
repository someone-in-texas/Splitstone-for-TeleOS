import assert from 'node:assert/strict'
const buttons = [14, 15, 12, 13, 0, 1, 2, 3, 4, 5, 6, 8, 9]
function compress(trace, from, to) {
  const r = []
  for (let j = from; j < to; j++) {
    const mask = trace[j]
    const prev = r.at(-1)
    if (prev && prev[0] < 4 && prev[1].every((v, i) => v === mask[i])) prev[0]++
    else r.push([1, mask])
  }
  return r
}
export async function replay(page, trace, last = 0, tick = trace.length) {
  let calls = 0
  for (let from = last; from < tick; from += 500) {
    const tape = compress(trace, from, Math.min(tick, from + 500))
    const polls = await page.evaluate(
      ({ tape, buttons }) => {
        const test = window.fixture,
          initial = test.count
        for (const [stride, masks] of tape) {
          test.buttons = masks.map((m, i) =>
            buttons.flatMap((b, k) => (m & (1 << k) ? [b <= 1 && test.layout.includes(i) ? 1 - b : b] : [])),
          )
          test.tick(1, stride)
        }
        return test.count - initial
      },
      { tape, buttons },
    )
    assert.equal(polls, tape.length, 'Expected a pad snapshot per frame')
    calls += polls
  }
  return calls
}
