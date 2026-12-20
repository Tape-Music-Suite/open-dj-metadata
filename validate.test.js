import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validate } from './validate.js'

const load = name => JSON.parse(readFileSync('examples/' + name + '.djmeta'))
for (const name of ['track', 'tempo'])
  test(name, () => validate(load(name)))

for (const [name, mutate] of Object.entries({
  version: d => d.version = '2',
  path: d => d.audio.path = '/private',
  empty: d => d.components = {},
  peaks: d => d.components.waveform.peaks.pop(),
  order: d => d.components.grid.beats[1].frame = 0,
  outside: d => d.components.grid.beats[3].frame = d.audio.frames,
  loop: d => d.components.preparation.markers[1].endFrame = 48000,
  duplicate: d => d.components.preparation.markers.push(d.components.preparation.markers[0]),
  slot: d => delete d.components.preparation.markers[0].slot,
  tempo: d => d.components.tempo.bpm = 0
})) test('reject ' + name, () => {
  const d = load('track')
  mutate(d)
  assert.throws(() => validate(d))
})
