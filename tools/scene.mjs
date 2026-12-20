// Import a browser capture without copying its EXIF, text or filesystem metadata.
// Preserve the exact compressed pixels and the original sRGB profile.
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { crc32 } from 'node:zlib'
const [source, name] = process.argv.slice(2)
assert.ok(source && /^[a-z0-9-]+$/.test(name ?? ''), 'Use node tools/scene.mjs path/to/screen.png scene-name')
const bytes = await readFile(source)
const blocks = [bytes.subarray(0, 8)]
assert.equal(blocks[0].toString('hex'), '89504e470d0a1a0a')
let offset = 8
let pixels = false
let done = false
while (offset < bytes.length) {
  const end = offset + 12 + bytes.readUInt32BE(offset)
  const kind = bytes.toString('ascii', offset + 4, offset + 8)
  assert.ok(!done && end <= bytes.length, 'Damaged or trailing PNG data')
  assert.equal(crc32(bytes.subarray(offset + 4, end - 4)), bytes.readUInt32BE(end - 4))
  if (offset === 8) {
    assert.equal(kind, 'IHDR')
    const w = bytes.readUInt32BE(16)
    const h = bytes.readUInt32BE(20)
    assert.ok(w >= 640 && w * 9 === h * 16 && [2, 6].includes(bytes[25]), 'Expected a 16:9 RGB capture')
  }
  if (kind === 'IDAT') pixels = true
  if (kind === 'IEND') done = true
  if (['IHDR', 'sRGB', 'sBIT', 'IDAT', 'IEND'].includes(kind)) blocks.push(bytes.subarray(offset, end))
  else assert.match(kind, /^[a-z]/, 'Unsupported critical PNG chunk')
  offset = end
}
assert.ok(done && pixels)
const dest = resolve('site/scenes', name + '.png')
await writeFile(dest, Buffer.concat(blocks))
console.log(
  name,
  bytes.length,
  '→',
  blocks.reduce((total, b) => total + b.length, 0),
  'bytes',
)
