import test from 'node:test'
import assert from 'node:assert/strict'
import '../tools/canvas.mjs'
import { Ink, PALE } from '../src/art/ink.ts'
import { background } from '../src/art/backdrop.ts'
import { office } from '../src/art/junction.ts'
import { backdrop as menu } from '../src/ui/panels.ts'

function backdrop(scene, x) {
  const d = new Ink(640, 180)
  d.save(-x, 0)
  background(d, scene, x, 0, 640, 180, 171, 0)
  d.end()
  return d.c.getImageData(0, 0, 640, 180).data
}
test('A short two-player hall shows a complete panorama to both edges', () => {
  for (const scene of [
    'river',
    'home',
    'basalt',
    'mine',
    'graphite',
    'diamond',
    'night',
    'karst',
    'post',
    'spring',
  ]) {
    const base = backdrop(scene, 0)
    for (const left of [-160, -147, -76, -22]) {
      const frame = backdrop(scene, left)
      assert.ok(Buffer.from(frame).equals(Buffer.from(base)), scene + ' at x=' + left)
    }
  }
})

test('Wide panes keep scenery in the shadows below the floor on both sides of a short room', () => {
  const d = new Ink(640, 180)
  for (const scene of ['river', 'home', 'mine', 'graphite', 'diamond', 'night', 'office']) {
    d.clear()
    if (scene === 'office') office(d, 0, 640)
    else background(d, scene, 0, 0, 640, 180, 171, 0)
    for (const x of [0, 556]) {
      const { data } = d.c.getImageData(x, 156, 84, 24)
      const hues = new Set()
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i],
          g = data[i + 1],
          b = data[i + 2]
        hues.add((r << 16) | (g << 8) | b)
        assert.equal(data[i + 3], 255, scene)
        // No glowing strips in the pit that might look like a foothold.
        assert.ok(r + g + b < 500, scene)
      }
      assert.ok(hues.size > 4, scene + ' has a blank strip at x=' + x)
    }
  }
})

test('The menu landscape keeps dim labels readable and moving stars out of lists', () => {
  const d = new Ink(640, 360)
  const body = () => Buffer.from(d.c.getImageData(24, 9, 592, 318).data)
  menu(d, 0)
  const first = body()
  for (const t of [31, 67, 95]) {
    menu(d, t)
    assert.ok(first.equals(body()), 'decoration moved through a label at t=' + t)
  }
  const linear = Array.from({ length: 256 }, (_, i) => {
    const c = i / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const luminance = (r, g, b) => 0.2126 * linear[r] + 0.7152 * linear[g] + 0.0722 * linear[b]
  const label = luminance(...Buffer.from(PALE.slice(1), 'hex'))
  let peak = 0
  for (let i = 0; i < first.length; i += 4)
    peak = Math.max(peak, luminance(first[i], first[i + 1], first[i + 2]))
  assert.ok((label + 0.05) / (peak + 0.05) >= 4.5, 'dim text has too little contrast')
})
