import { defaultMap } from './input.ts'
export const initialOptions = () => ({
  music: 6,
  effects: 7,
  ui: 5,
  vibration: 1,
  split: false,
  outlines: false,
  reduceMotion: false,
  reduceFlashes: false,
  large: false,
  toggle: false,
  dialogue: true,
  assist: 0,
  hints: 1,
  mapping: [...defaultMap],
})
export type Options = ReturnType<typeof initialOptions>
