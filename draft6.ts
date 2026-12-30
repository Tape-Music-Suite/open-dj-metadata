import { Ajv2020 } from 'ajv/dist/2020.js'
import { readFileSync } from 'node:fs'
import type {AudioFile, Fingerprint, Components} from './index.js'

interface Envelope {
  version:'0.1.0-draft.6'
  audio:AudioFile
  extensions?:Record<string,{version:string;data:Record<string,unknown>}>
}
export interface Producer {
  id:string
  type:'human'|'algorithm'|'unknown'
  name:string
  version?:string
  software?:string
  softwareVersion?:string
  modelVersion?:string
  parameters?:Record<string,string|number|boolean|null>
}
export interface Result<T> {
  id:string
  source:Producer
  value:T
  createdAt?:string
  derivedFrom?:string
  confidence?:{score:number;scale:string}
  reviews?:{source:Producer;procedure:string;version:string;reference:string
    outcome:'pass'|'fail'|'inconclusive';tolerance?:string;observed?:string}[]
}
type Range = {startFrame:number;endFrame:number}
type Key = {tonic:number;mode:'major'|'minor'}
interface Musical {
  tempo:{bpm:number}
  key:Key
  keyMap:{segments:(Range & Key)[]}
  grid:{
    beats?:{startFrame:number;beat:number}[]
    segments?:(Range & {bpm:number;beat:number;timeSignatureNumerator:number;timeSignatureDenominator:number})[]
  }
  phrases:{segments:(Range & {label:string})[]}
}
type Values = Musical & {
  [K in 'waveform'|'detail'|'energy'|'loudness']:Omit<NonNullable<Components[K]>,'source'>
}
export interface Analysis extends Envelope {
  format:'djmeta'
  fingerprints?:Fingerprint[]
  components:{[K in keyof Values]?:Result<Values[K]>[]}
}
export interface Preparation extends Envelope {
  format:'djprep'
  id:string
  name:string
  author?:string
  resultRefs?:string[]
  preparation:Partial<Musical> & {
    cuePoints?:{kind:'cue'|'hotCue'|'mixIn'|'mixOut';startFrame:number;endFrame?:number
      slot?:number;loop?:boolean;label?:string;color?:string}[]
    annotations?:{label:string;text:string;startFrame?:number;endFrame?:number}[]
  }
}
const ajv = new Ajv2020({ownProperties:true,strict:true})
function schema<T>(format:string) {
  return ajv.compile<T>(JSON.parse(readFileSync(new URL('./'+format+'-0.1.0-draft.6.json',import.meta.url),'utf8')))
}
const analysis = schema<Analysis>('djmeta')
const preparation = schema<Preparation>('djprep')

function checkPosition({startFrame,endFrame}:Partial<Range>,frames:number) {
  if (startFrame !== undefined && startFrame >= frames) throw Error('Start outside audio')
  if (endFrame !== undefined && (startFrame === undefined || endFrame <= startFrame || endFrame > frames))
    throw Error('Invalid range')
}
function musical(value:Partial<Musical>,frames:number) {
  for (const sequence of [value.grid?.segments,value.keyMap?.segments,value.phrases?.segments]) {
    let end = 0
    for (const segment of sequence ?? []) {
      checkPosition(segment,frames)
      if (segment.startFrame < end) throw Error('Overlapping or unordered segments')
      end = segment.endFrame
    }
  }
  for (const segment of value.grid?.segments ?? [])
    if (segment.beat > segment.timeSignatureNumerator) throw Error('Invalid meter phase')
  let previous = -1
  for (const beat of value.grid?.beats ?? []) {
    checkPosition(beat,frames)
    if (beat.startFrame <= previous) throw Error('Beats must increase')
    previous = beat.startFrame
  }
}
export function validatePreparation(data:unknown):Preparation {
  if (!preparation(data)) throw Error(ajv.errorsText(preparation.errors))
  const {audio:{frames},preparation:p} = data
  musical(p,frames)
  const slots = new Set<number>()
  for (const cue of p.cuePoints ?? []) {
    checkPosition(cue,frames)
    if (!!cue.loop !== (cue.endFrame !== undefined) || (cue.loop && cue.kind.startsWith('mix')))
      throw Error('Invalid loop')
    if ((cue.kind === 'hotCue') !== (cue.slot !== undefined)) throw Error('Invalid slot')
    if (cue.slot !== undefined) {
      if (slots.has(cue.slot)) throw Error('Duplicate slot')
      slots.add(cue.slot)
    }
  }
  for (const note of p.annotations ?? []) checkPosition(note,frames)
  return data
}
export function validateAnalysis(data:unknown):Analysis {
  if (!analysis(data)) throw Error(ajv.errorsText(analysis.errors))
  const parents = new Map<string,string|undefined>()
  const {frames,sampleRate} = data.audio
  for (const [name,results] of Object.entries(data.components)) {
    for (const result of results) {
      if (parents.has(result.id)) throw Error('Duplicate result ID')
      parents.set(result.id,result.derivedFrom)
      if (result.createdAt && new Date(result.createdAt).toISOString() !== result.createdAt.replace('Z','.000Z'))
        throw Error('Invalid creation date')
      musical({[name]:result.value},frames)
    }
  }
  for (const id of parents.keys()) {
    const seen = new Set<string>()
    let current:string|undefined = id
    while (current !== undefined) {
      if (seen.has(current)) throw Error('Cyclic derivation')
      seen.add(current)
      current = parents.get(current)
    }
  }
  for (const {value} of data.components.waveform ?? [])
    if (value.peaks.length !== Math.ceil(frames/value.windowFrames)) throw Error('Wrong peak count')
  for (const {value} of data.components.detail ?? []) {
    for (const level of value.levels) {
      const edges = level.edgesHz
      if (level.layout === 'rgb' ? edges !== undefined :
        !edges || edges.length < 3 || edges.some((v,i)=>v>sampleRate/2 || (i>0 && v<=edges[i-1])))
        throw Error('Invalid frequency edges')
    }
  }
  return data
}
