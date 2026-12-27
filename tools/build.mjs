import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
await mkdir('site', { recursive: true })
await import('./save-schema.mjs')
await build({
  entryPoints: ['src/main.ts'],
  outfile: 'site/splitstone.js',
  platform: 'browser',
  format: 'iife',
  target: ['safari16', 'chrome108'],
  bundle: true,
  minify: true,
  legalComments: 'none',
  logLevel: 'info',
})
