import { createCanvas } from '@napi-rs/canvas'
import { writeFileSync } from 'node:fs'
globalThis.document = {
  createElement(tag) {
    if (tag === 'canvas') return createCanvas(1, 1)
    throw new Error(tag)
  },
}
export function png(ink, path, factor = 1) {
  let canvas = ink.canvas
  if (factor !== 1) {
    const b = createCanvas(canvas.width * factor, canvas.height * factor)
    const c = b.getContext('2d')
    c.imageSmoothingEnabled = false
    c.drawImage(canvas, 0, 0, b.width, b.height)
    canvas = b
  }
  writeFileSync(path, canvas.toBuffer('image/png'))
}
