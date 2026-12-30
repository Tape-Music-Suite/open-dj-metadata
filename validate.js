import { readFileSync } from 'node:fs'
import { validate, unpack } from './dist/index.js'
try {
  const path = process.argv[2]
  if (!path) throw Error('Usage: node validate.js FILE.djmeta[.zip] or FILE.djprep')
  const bytes = readFileSync(path)
  const track = path.endsWith('.zip') ? unpack(bytes).track : validate(JSON.parse(bytes.toString()))
  console.log('Valid', track.version, path.endsWith('.zip') ? 'package' : 'manifest only')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
