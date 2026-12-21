import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validate } from './dist/index.js'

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

import { pack, unpack } from './dist/index.js'
import { zipSync } from 'fflate'
const fixture = readFileSync('examples/detail.djmeta.zip')
test('Python ZIP to SDK and back', () => {
  const {track, blocks} = unpack(fixture)
  assert.deepEqual(track, load('detail'))
  assert.deepEqual(unpack(pack(track,blocks)), {track,blocks})
})
test('legacy package', () => assert.deepEqual(unpack(pack(load('tempo'))).track,load('tempo')))
test('missing block', () => assert.throws(() => pack(load('detail'))))
test('corrupt binary', () => {
  const corrupt = Buffer.from(fixture)
  corrupt[corrupt.indexOf(Buffer.from([0,17,34,51,68,85])) + 1] ^= 1
  assert.throws(() => unpack(corrupt), /invalid waveform block/)
})
test('unexpected archive path', () => {
  assert.throws(() => unpack(zipSync({'../data':new Uint8Array(1)},{level:0})), /Invalid ZIP/)
})
for (const [name, mutate] of Object.entries({
  nyquist: c => c.detail.levels[1].edgesHz[3]++,
  edges: c => c.detail.levels[1].edgesHz[1] = 0,
  rgb: c => c.detail.levels[0].edgesHz = [0,10,20],
  energy: c => c.energy.value = 2,
  loudness: c => delete c.loudness.method,
  phrase: c => c.phrases.segments.push(c.phrases.segments[0]),
  size: c => c.detail.levels[0].windowFrames = 50
})) test('draft 2 rejects ' + name, () => {
  const {track,blocks} = unpack(fixture)
  mutate(track.components)
  assert.throws(() => pack(track,blocks))
})

test('draft 3 preserves notes, numbered loops and matching evidence', () => {
  const d = load('freeform')
  assert.deepEqual(unpack(pack(d)).track,d)
})
for (const name of ['track','tempo','detail']) test('upgrade '+name, () => {
  const d = load(name)
  d.version = '0.1.0-draft.3'
  validate(d)
})
for (const [name,mutate] of Object.entries({
  legacy: d => d.version = '0.1.0-draft.2',
  collision: d => d.components.preparation.markers[1].slot = 1,
  memory: d => d.components.preparation.markers[0].kind = 'cue',
  orphanEnd: d => d.components.annotations.items[0].endFrame = 20,
  pastEnd: d => d.components.annotations.items[1].frame = d.audio.frames,
  emptyRange: d => d.components.annotations.items[2].endFrame = 48000,
  sourceOrigin: d => d.alignments[0].sourceOrigin = d.audio.frames,
  targetOrigin: d => d.alignments[0].targetOrigin = d.alignments[0].target.frames,
  revision: d => delete d.fingerprints[0].revision
})) test('draft 3 fixture rejects '+name, () => {
  const d = load('freeform')
  mutate(d)
  assert.throws(() => validate(d))
})
