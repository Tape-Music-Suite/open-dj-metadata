import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validate,pack,unpack} from './dist/index.js'
const read = file => readFileSync('examples/'+file)
const load = file => JSON.parse(read(file))
const meta = () => load('analysis.djmeta')
const prep = () => load('festival.djprep')
test('partial BPM and independent profiles',()=>{
  validate(load('minimal.djmeta'))
  const a = validate(prep()), b = validate(load('radio.djprep'))
  assert.deepEqual(a.audio,b.audio)
  assert.notEqual(a.id,b.id)
  assert.equal(a.preparation.cuePoints[0].slot,b.preparation.cuePoints[0].slot)
  assert.throws(()=>pack(a))
})
test('metadata with multiple producers round trips',()=>{
  const d = meta()
  assert.deepEqual(unpack(pack(d)).track,d)
})
test('partial result with absent parent and optional extension',()=>{
  const d = meta()
  d.components.tempo.shift()
  d.extensions={'org.example.extra':{version:'1',data:{a:42}}}
  validate(d)
})
test('binary blocks deduplicate across producers',()=>{
  const {track,blocks} = unpack(read('detail.djmeta.zip'))
  const d = meta()
  for (const k of ['energy','loudness','phrases','detail']) {
    const {source,...value} = track.components[k]
    if(k==='phrases') value.segments = value.segments.map(({frame,...rest})=>({startFrame:frame,...rest}))
    d.components[k] = [{id:k,source:d.components.tempo[0].source,value}]
  }
  d.components.detail.push({...d.components.detail[0],source:d.components.tempo[1].source,id:'other'})
  assert.deepEqual(unpack(pack(d,blocks)),{track:d,blocks})
  assert.throws(()=>pack(d))
})
for(const [name,change] of Object.entries({
  privateData:d=>d.components.cuePoints=[],
  privateProfile:d=>d.preparation=prep().preparation,
  alignment:d=>d.alignments=[],
  duplicate:d=>d.components.grid[0].id='example:tempo',
  cycle:d=>d.components.tempo[0].derivedFrom='example:edit',
  date:d=>d.components.tempo[0].createdAt='2026-02-31T12:00:00Z',
  confidence:d=>d.components.tempo[0].confidence.score=2,
  emptyGrid:d=>d.components.grid[0].value={},
  phase:d=>d.components.grid[0].value.segments[0].beat=5,
  overlap:d=>d.components.keyMap[0].value.segments[1].startFrame=1,
  missingKey:d=>delete d.components.keyMap[0].value.segments[0].tonic,
  beatOrder:d=>d.components.grid[0].value.beats.reverse(),
  peaks:d=>d.components.waveform[0].value.peaks.pop()
})) test('analysis rejects '+name,()=>{const d=meta();change(d);assert.throws(()=>validate(d))})
for(const [name,change] of Object.entries({
  duplicate:p=>p.cuePoints.push(p.cuePoints[0]),
  slot:p=>delete p.cuePoints[0].slot,
  loop:p=>delete p.cuePoints[0].endFrame,
  endpoint:p=>p.cuePoints[0].endFrame=96001,
  note:p=>p.annotations[0].endFrame=10,
  onlyReference:p=>{for(const k of Object.keys(p))delete p[k]}
})) test('profile rejects '+name,()=>{const d=prep();change(d.preparation);assert.throws(()=>validate(d))})
