# Open DJ Metadata

**Analyze once, use everywhere.**

Open DJ Metadata is an open, vendor-neutral proposal for sharing audio analysis across applications. A music server can calculate a waveform once. A player, a DJ application and a video editor can each reuse it when they have the same audio file and a compatible timeline.

A `.djmeta` document carries metadata without the audio. It can contain a single result, such as tempo, or a collection of measurements and musical interpretations. Each component records its source so the receiving application can decide what to trust, keep or calculate locally.

[Specification](SPEC.md) · [Per-file analysis checklist](ANALYSIS.md) · [Minimal example](examples/tempo.djmeta) · [Interoperability](INTEROP.md)

[Analysis methods by component](ALGORITHMS.md) · [Seven decisions for the next draft](DESIGN.md)

## Who can use it?

| Application | Example use |
|---|---|
| Music players and self-hosted servers | Reuse waveform previews and loudness measurements across devices. |
| Library managers and professional archives | Index tempo and key while retaining the origin of each result. |
| DAWs and video editors | Use beat positions and phrase boundaries as editing guides. |
| DJ applications | Move corrected grids, cues and loops between tools while keeping personal notes private. |
| Audio researchers and analyzer developers | Compare results from different tools using separate documents for the same file. |

## How reuse works

1. **Identify the file.** Verify its digest, sample rate, frame count and decoder profile. A fingerprint can suggest a match across encodings. It cannot guarantee that cue positions line up.
2. **Choose compatible components.** A player might need only a waveform. A library manager might need only BPM. Preserve local corrections and compute missing results as needed.
3. **Choose what to share.** A producer can export analysis alone. Include personal preparation only when the owner chooses to share it.

Any application can implement the format offline, in any language. The reference SDK is optional. The format requires no account, central service or particular discovery network.

## Implementation status

The format is experimental. The [reference SDK](index.ts) supports Drafts 1–3. Start with the [Draft 3 schema](schema/djmeta-0.1.0-draft.3.json) and [example](examples/freeform.djmeta). [Draft 4](schema/djmeta-0.1.0-draft.4.json) and [Draft 5](schema/djmeta-0.1.0-draft.5.json) are [discussion proposals](schema/flutttr-notes.md). The application examples above describe intended uses. External application compatibility remains unverified.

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
