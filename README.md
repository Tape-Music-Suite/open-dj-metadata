# Open DJ Metadata

**Working draft 0.1.0-draft.3** · [Specification](SPEC.md) · [JSON Schema](schema/djmeta-0.1.0-draft.3.json) · [Draft 3 example](examples/freeform.djmeta)

Open DJ Metadata proposes a portable way to exchange the work behind a prepared track. A DJ can move a hand-corrected beat grid and loops between tools. A library manager can reuse tempo, musical key or a waveform overview without running the same analysis again.

A `.djmeta` file is a UTF-8 JSON document for one exact audio file. It carries no audio. Any application can read or write it, offline, in any language. There is no required account, server, SDK or discovery protocol.

This is an experimental proposal. No vendor compatibility or adoption is implied. Expect breaking changes before stabilization.

## New in Draft 3

[Per-file analysis checklist](ANALYSIS.md) · [Data model](MODEL.md) · [Interoperability](INTEROP.md)

Add free-form notes to a track, point or interval. Keep hot loop slots alongside hot cues. Optional fingerprints and directional alignment hints help identify candidates for review. Exact file checks still govern automatic reuse.

## Start with one component

A producer that only knows tempo can write this [complete minimal example](examples/tempo.djmeta).

```json
{
  "format": "djmeta",
  "version": "0.1.0-draft.3",
  "audio": {
    "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
    "sampleRate": 48000,
    "frames": 96000,
    "decoder": "fixture-pcm-v1"
  },
  "components": {
    "tempo": {
      "source": {
        "name": "Example",
        "version": "1",
        "method": "automatic"
      },
      "bpm": 120
    }
  }
}
```

The [full fixture](examples/track.djmeta) describes two synthetic seconds at 120 BPM. At 48 kHz, beat three starts at frame 48000. The loop runs from there to the end of the clip. Both examples use a placeholder digest.

## Try the reference validator

With Node.js 22 and npm, run the following from the repository root.

```sh
npm ci
npm test
npm run validate -- examples/freeform.djmeta
```

The CLI checks structure and cross-field rules for local fixtures. It does not open audio or verify musical accuracy. For other languages, use a JSON Schema 2020-12 implementation and apply the [semantic checks](SPEC.md#semantic-checks). The JavaScript code is optional.

## Detailed analysis and TypeScript SDK

[Draft 2 manifest](examples/detail.djmeta) · [Portable ZIP](examples/detail.djmeta.zip) · [Interoperability notes](INTEROP.md) · [Proposed data model](MODEL.md)

The linked tempo and track fixtures retain Draft 1 for compatibility. The inline example uses Draft 3. Draft 2 adds phrases, model-specific energy, integrated loudness, true peak, RGB and frequency-band waveforms. The optional ZIP profile carries high-resolution data as raw bytes. Python [generates the fixture](fixture.py) and the Node.js SDK reads it in CI.

Run `npm run validate -- examples/detail.djmeta.zip` after building. To try the SDK locally run `npm pack` and install the resulting tarball in a Node.js 22 ESM project. No registry install is required.

```ts
import { readFileSync } from 'node:fs'
import { unpack, pack, type Track } from 'open-dj-metadata'

const { track, blocks } = unpack(readFileSync('detail.djmeta.zip'))
const metadata: Track = track
console.log(metadata.components.loudness?.integratedLUFS)
const portable = pack(metadata, blocks)
```

Use `validate(unknown)` for JSON manifests and `digest(bytes)` for SHA-256. Only unpacking checks the attached binary payloads. Validate untrusted input at your application boundary before invoking this local reference implementation.

## Get involved

[Open an issue](https://github.com/Tape-Music-Suite/open-dj-metadata/issues) with a concrete interoperability problem, a small synthetic example and the expected result. See [Contributing](CONTRIBUTING.md) for the draft process.

All files in this repository are available under the [MIT License](LICENSE). The license does not govern metadata that users create with their own tools.
