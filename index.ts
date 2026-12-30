import { validateAnalysis, validatePreparation, type Analysis, type Preparation } from './draft6.js'
export * from './draft6.js'
export type Document = Track | Analysis | Preparation
export function validate(data:unknown):Document {
  const d = data as Partial<Document> | null
  if (d?.format === 'djprep') return validatePreparation(data)
  if (d?.version === '0.1.0-draft.6') return validateAnalysis(data)
  return validateLegacy(data)
}
import { Ajv2020 } from 'ajv/dist/2020.js'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { zipSync, unzipSync } from 'fflate'

export interface Source { name:string; version:string; method:'automatic'|'manual'|'imported' }
type WithSource<T> = T & { source:Source }
export type Level = {windowFrames:number; sha256:string} &
  ({layout:'rgb'; edgesHz?:never} | {layout:'bands'; edgesHz:number[]})
export interface AudioFile {sha256:string;sampleRate:number;frames:number;decoder:string}
export interface Fingerprint {algorithm:string;revision:string;value:string}
export type Alignment = WithSource<{target:AudioFile;sourceOrigin:number;targetOrigin:number}>
export interface Annotation {label:string;text:string;frame?:number;endFrame?:number}
export interface Components {
  annotations?:WithSource<{items:Annotation[]}>
  tempo?:WithSource<{bpm:number}>
  key?:WithSource<{tonic:number; mode:'major'|'minor'}>
  waveform?:WithSource<{windowFrames:number; peaks:number[]}>
  grid?:WithSource<{beats:{frame:number;beat:number}[]}>
  preparation?:WithSource<{markers:{frame:number;kind:'cue'|'hotCue'|'loop';slot?:number;endFrame?:number;label?:string;color?:string}[]}>
  phrases?:WithSource<{segments:{frame:number;endFrame:number;label:string}[]}>
  energy?:WithSource<{model:string;value:number}>
  loudness?:WithSource<{method:'BS.1770-4';integratedLUFS:number;truePeakDBTP:number}>
  detail?:WithSource<{levels:Level[]}>
}
export interface Track {
  format:'djmeta'
  version:'0.1.0-draft.1'|'0.1.0-draft.2'|'0.1.0-draft.3'
  audio:AudioFile
  fingerprints?:Fingerprint[]
  alignments?:Alignment[]
  components:Components
}
const ajv = new Ajv2020({ownProperties:true})
const checks = [1,2,3].map(n => ajv.compile<Track>(JSON.parse(
  readFileSync(new URL('./djmeta-0.1.0-draft.' + n + '.json', import.meta.url),'utf8')
)))
export function validateLegacy(data:unknown):Track {
  const version = (data as Partial<Track> | null)?.version
  const draft3 = version === '0.1.0-draft.3'
  const check = draft3 ? checks[2] : version === '0.1.0-draft.1' ? checks[0] : checks[1]
  if (!check(data)) throw Error(ajv.errorsText(check.errors))
  const { audio: { frames }, components: { waveform, grid, preparation } } = data
  if (waveform && waveform.peaks.length !== Math.ceil(frames / waveform.windowFrames))
    throw Error('Wrong peak count')
  let previous = -1
  for (const { frame } of grid?.beats ?? []) {
    if (frame <= previous || frame >= frames) throw Error('Invalid beat position')
    previous = frame
  }
  const slots = new Set()
  for (const { frame, endFrame, kind, slot } of preparation?.markers ?? []) {
    if (frame >= frames) throw Error('Marker outside audio')
    if (kind === 'loop' ? !(endFrame !== undefined && endFrame > frame && endFrame <= frames) : endFrame !== undefined)
      throw Error('Invalid loop boundary')
    if (kind === 'hotCue' && slot === undefined) throw Error('Missing hot cue slot')
    if (slot !== undefined) {
      if ((kind !== 'hotCue' && !(draft3 && kind === 'loop')) || slots.has(slot))
        throw Error('Invalid or duplicate slot')
      slots.add(slot)
    }
  }
  for (const {frame,endFrame} of data.components.annotations?.items ?? []) {
    if (frame !== undefined && frame >= frames) throw Error('Annotation outside audio')
    if (endFrame !== undefined && (frame === undefined || endFrame <= frame || endFrame > frames))
      throw Error('Invalid annotation interval')
  }
  for (const {sourceOrigin,targetOrigin,target} of data.alignments ?? []) {
    if (sourceOrigin >= frames || targetOrigin >= target.frames)
      throw Error('Alignment origin outside audio')
  }
  let end = 0
  for (const segment of data.components.phrases?.segments ?? []) {
    if (segment.frame < end || segment.endFrame <= segment.frame || segment.endFrame > frames)
      throw Error('Invalid phrase interval')
    end = segment.endFrame
  }
  for (const level of data.components.detail?.levels ?? []) {
    const edges = level.edgesHz
    if (level.layout === 'rgb' ? edges !== undefined :
      !edges || edges.length < 3 || edges.some((v,i) =>
        v > data.audio.sampleRate / 2 || (i > 0 && v <= edges[i-1])))
      throw Error('Invalid frequency edges')
  }
  return data
}

export function digest(bytes:Uint8Array):string {
  return createHash('sha256').update(bytes).digest('hex')
}
export type Blocks = Record<string,Uint8Array>
const limit = 64 * 1024 * 1024
function verify(track:Track | Analysis, blocks:Blocks) {
  const expected = new Set<string>()
  const levels = track.version === '0.1.0-draft.6'
    ? track.components.detail?.flatMap(r => r.value.levels)
    : track.components.detail?.levels
  for (const level of levels ?? []) {
    const bytes = blocks[level.sha256]
    const channels = level.layout === 'rgb' ? 3 : level.edgesHz.length - 1
    if (!bytes || bytes.length !== channels * Math.ceil(track.audio.frames / level.windowFrames)
        || digest(bytes) !== level.sha256) throw Error('Missing or invalid waveform block')
    expected.add(level.sha256)
  }
  if (expected.size > 16) throw Error('Too many binary blocks')
  if (Object.keys(blocks).length !== expected.size) throw Error('Extra block')
}

export function pack(track:Track | Analysis, blocks:Blocks = {}):Uint8Array {
  if (validate(track).format !== 'djmeta') throw Error('Expected analysis')
  verify(track,blocks)
  const files:Blocks = {'manifest.json':Buffer.from(JSON.stringify(track))}
  for (const [hash,bytes] of Object.entries(blocks)) files[hash+'.bin'] = bytes
  if (Object.values(files).reduce((n,b)=>n+b.length,0)>limit) throw Error('Package too large')
  const result = zipSync(files,{level:0})
  if (result.length>limit) throw Error('Package too large')
  return result
}

export function unpack(bytes:Uint8Array):{track:Track | Analysis;blocks:Blocks} {
  if (bytes.length>limit) throw Error('Package too large')
  const names = new Set<string>()
  let total = 0
  const files = unzipSync(bytes,{filter(entry) {
    total += entry.originalSize
    if (total>limit || entry.compression!==0 || entry.size!==entry.originalSize ||
        names.size>=17 || names.has(entry.name) ||
        !/^(manifest\.json|[a-f0-9]{64}\.bin)$/.test(entry.name)) throw Error('Invalid ZIP entry')
    names.add(entry.name)
    return true
  }})
  if (!files['manifest.json']) throw Error('Missing manifest')
  const track = validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(files['manifest.json'])))
  if (track.format !== 'djmeta') throw Error('Expected analysis')
  const blocks:Blocks = {}
  for (const name of names) if (name.endsWith('.bin')) blocks[name.slice(0,-4)] = files[name]
  verify(track,blocks)
  return {track,blocks}
}
