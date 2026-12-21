import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validate } from './dist/index.js'

const fixture = JSON.parse(readFileSync('examples/interop.json'))
function withMarker(marker) {
  const track = JSON.parse(readFileSync('examples/detail.djmeta'))
  track.components.preparation.markers = [marker]
  return validate(track)
}
test('XML candidate rules for lead, rounding and hot cue numbering', () => {
  for (const x of fixture.xml) {
    const frame = Math.round((x.startMs - x.leadMs) * x.rate / 1000)
    assert.equal(frame, x.frame)
    assert.equal(x.num + 1, x.slot)
    assert.equal(Math.round(frame * 1000 / x.rate) + x.leadMs, x.startMs)
  }
})
test('Draft 2 cannot preserve a numbered loop', () => {
  const x = fixture.hotLoop
  const loop = {kind:'loop',frame:x.startMs*x.rate/1000,endFrame:x.endMs*x.rate/1000}
  withMarker(loop)
  assert.throws(() => withMarker({...loop,slot:x.num+1}))
})
test('alignment direction with leading silence and different rates', () => {
  const x = fixture.alignment
  assert.equal(x.targetOrigin + Math.round((x.sourceFrame-x.sourceOrigin)*x.targetRate/x.sourceRate),x.targetFrame)
})
test('tempo changes replace the old anchor at the boundary', () => {
  const x = fixture.grid
  const frames = []
  for (const [i,[start,bpm]] of x.anchors.entries()) {
    const end = x.anchors[i+1]?.[0] ?? x.endMs
    for (let n=0; start+n*60000/bpm < end; n++) {
      frames.push(Math.round((start+n*60000/bpm)*x.rate/1000))
    }
  }
  assert.deepEqual(frames,x.frames)
})
