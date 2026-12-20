import Ajv from 'ajv/dist/2020.js'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const schema = JSON.parse(readFileSync(new URL('./schema/djmeta-0.1.0-draft.1.json', import.meta.url)))
const ajv = new Ajv()
const check = ajv.compile(schema)

export function validate(data) {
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
    if (kind === 'loop' ? !(endFrame > frame && endFrame <= frames) : endFrame !== undefined)
      throw Error('Invalid loop boundary')
    if (kind === 'hotCue' ? slot === undefined || slots.has(slot) : slot !== undefined)
      throw Error('Invalid hot cue slot')
    slots.add(slot)
  }
  return data
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (!process.argv[2]) throw Error('Usage: node validate.js FILE.djmeta')
    validate(JSON.parse(readFileSync(process.argv[2], 'utf8')))
    console.log('Valid djmeta draft 1')
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
