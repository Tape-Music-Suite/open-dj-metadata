// Bundle local definitions so either schema works without network access.
import { readFileSync, writeFileSync } from 'node:fs'
const root = new URL('./',import.meta.url)
const old = JSON.parse(readFileSync(new URL('djmeta-0.1.0-draft.3.json',root))).properties
const previous = old.components.properties
const object = (required, properties) => ({
  type:'object', additionalProperties:false, required:required.split(' '), properties
})
const list = (items,maxItems=10000) => ({type:'array',minItems:1,maxItems,items})
const text = (maxLength=128) => ({type:'string',minLength:1,maxLength})
const num = (minimum,maximum,type='integer') => ({type,minimum,maximum})
const ref = name => ({$ref:'#/$defs/'+name})
const frame = num(0,Number.MAX_SAFE_INTEGER)
const interval = {startFrame:frame,endFrame:frame}
const bpm = num(1,1000,'number')
const key = {tonic:num(0,11),mode:{enum:['major','minor']}}
const source = object('id type name',{
  id:text(),type:{enum:['human','algorithm','unknown']},name:text(),
  version:text(),software:text(),softwareVersion:text(),modelVersion:text(),
  parameters:{type:'object',maxProperties:64,additionalProperties:{anyOf:['string','number','boolean','null'].map(type=>({type}))}}
})
const fields = {
  tempo:object('bpm',{bpm}),
  key:object('tonic mode',key),
  keyMap:object('segments',{segments:list(object('startFrame endFrame tonic mode',{...interval,...key}))}),
  grid:{...object('beats',{
    beats:list(object('startFrame beat',{startFrame:frame,beat:num(1,64)}),100000),
    segments:list(object('startFrame endFrame bpm timeSignatureNumerator timeSignatureDenominator beat',{
      ...interval,bpm,timeSignatureNumerator:num(1,64),timeSignatureDenominator:{enum:[1,2,4,8,16,32,64]},beat:num(1,64)
    }),100000)
  }),required:[],minProperties:1},
  phrases:object('segments',{segments:list(object('startFrame endFrame label',{...interval,label:text()}))})
}
const common = {audio:old.audio,...fields}
const envelope = {
  version:{const:'0.1.0-draft.6'},audio:ref('audio'),
  extensions:{type:'object',minProperties:1,maxProperties:64,additionalProperties:false,
    patternProperties:{'^[a-z][a-z0-9-]*(\\.[a-z][a-z0-9-]*)+$':object('version data',{version:text(),data:{type:'object'}})}}
}
const result = name => object('id source value',{
  id:text(),source:ref('source'),value:ref(name),derivedFrom:text(),
  createdAt:{type:'string',pattern:'^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$'},
  confidence:object('score scale',{score:num(0,1,'number'),scale:text()}),
  reviews:list(object('source procedure version reference outcome',{
    source:ref('source'),procedure:text(),version:text(),reference:text(),outcome:{enum:['pass','fail','inconclusive']},
    tolerance:text(),observed:text()
  }),64)
})
const measurements = {}
for (const name of ['waveform','detail','loudness','energy']) {
  const {source,...properties} = previous[name].properties
  measurements[name] = object(Object.keys(properties).join(' '),properties)
}
const components = Object.fromEntries(Object.keys({...fields,...measurements}).map(name=>[name,list(result(name),64)]))
const marker = object('kind startFrame',{
  kind:{enum:['cue','hotCue','mixIn','mixOut']},...interval,loop:{type:'boolean'},
  slot:num(1,128),label:text(),color:{type:'string',pattern:'^#[0-9a-fA-F]{6}$',maxLength:7}
})
const personal = {
  cuePoints:list(marker),annotations:list(object('label text',{label:text(),text:text(2048),...interval}),1024),
  ...Object.fromEntries(Object.keys(fields).map(k=>[k,ref(k)]))
}
function emit(format,defs,body) {
  const name = format+'-0.1.0-draft.6.json'
  const schema = {$schema:'https://json-schema.org/draft/2020-12/schema',$id:'urn:djmeta:'+format+':draft6',$defs:defs,...body}
  writeFileSync(new URL(name,root),JSON.stringify(schema,null,2)+'\n')
}
emit('djmeta',{...common,...measurements,source},object('format version audio components',{
  format:{const:'djmeta'},...envelope,fingerprints:old.fingerprints,
  components:{type:'object',minProperties:1,additionalProperties:false,properties:components}
}))
emit('djprep',common,object('format version audio id name preparation',{
  format:{const:'djprep'},...envelope,id:text(),name:text(),author:text(),
  resultRefs:{...list(text(),64),uniqueItems:true},
  preparation:{type:'object',minProperties:1,additionalProperties:false,properties:personal}
}))
