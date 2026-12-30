# Open DJ Metadata

**Analyze once, use everywhere.**

Open DJ Metadata is an open, vendor-neutral proposal for sharing audio analysis across applications. A music server can calculate a waveform once. A player, a DJ application and a video editor can each reuse it when they have the same audio file and a compatible timeline.

A `.djmeta` document carries metadata without the audio. It can contain a single result, such as tempo, or a collection of measurements and musical interpretations. Each component records its source so the receiving application can decide what to trust, keep or calculate locally.

[Specification](SPEC.md) · [Per-file analysis checklist](ANALYSIS.md) · [Minimal example](examples/minimal.djmeta) · [Interoperability](INTEROP.md)

[Analysis methods by component](ALGORITHMS.md) · [Design rationale](DESIGN.md)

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

## Draft 6

**DJMETA describes the audio. DJPREP describes the performance.** Both use the same audio identity and work independently. Sidecars are optional.

| Document | Example | Schema |
|---|---|---|
| Analysis with multiple results, sources and corrections | [Analysis](examples/analysis.djmeta) | [DJMETA](schema/djmeta-0.1.0-draft.6.json) |
| One portable personal profile per document | [Festival](examples/festival.djprep) · [Radio](examples/radio.djprep) | [DJPREP](schema/djprep-0.1.0-draft.6.json) |

The experimental SDK validates Draft 6 and legacy Drafts 1–3. Drafts 4 and 5 remain discussion proposals. See [migration guidance](SPEC.md#migration). External application compatibility remains unverified.

## Start with one component

A producer that only knows tempo can write this [complete minimal example](examples/minimal.djmeta).

```json
{
  "format": "djmeta",
  "version": "0.1.0-draft.6",
  "audio": {
    "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
    "sampleRate": 48000,
    "frames": 96000,
    "decoder": "fixture-pcm-v1"
  },
  "components": {
    "tempo": [
      {
        "id": "example:tempo",
        "source": {
          "id": "example:detector",
          "type": "algorithm",
          "name": "Example",
          "version": "1"
        },
        "value": {
          "bpm": 120
        }
      }
    ]
  }
}
```

All examples use synthetic data.

## Try the reference validator

With Node.js 22 and npm, run the following from the repository root.

```sh
npm ci
npm test
npm run validate -- examples/analysis.djmeta
npm run validate -- examples/festival.djprep
```

The CLI checks structure and cross-field rules for local fixtures. It does not open audio or verify musical accuracy. For other languages, use a JSON Schema 2020-12 implementation and apply the [semantic checks](SPEC.md#semantic-checks). The JavaScript code is optional.

## Detailed analysis and TypeScript SDK

[Draft 2 manifest](examples/detail.djmeta) · [Portable ZIP](examples/detail.djmeta.zip) · [Interoperability notes](INTEROP.md) · [Proposed data model](MODEL.md)

Run `npm run schemas` to regenerate the two standalone schemas. The optional ZIP profile carries high-resolution data as raw bytes. Python [generates a legacy fixture](fixture.py) and the SDK tests reuse its blocks with Draft 6.

Run `npm run validate -- examples/detail.djmeta.zip` after building. To try the SDK locally run `npm pack` and install the resulting tarball in a Node.js 22 ESM project. No registry install is required.

```ts
import { readFileSync } from 'node:fs'
import { unpack, pack, validate } from 'open-dj-metadata'

const { track, blocks } = unpack(readFileSync('detail.djmeta.zip'))
const profile = validate(JSON.parse(readFileSync('festival.djprep', 'utf8')))
if (profile.format === 'djprep') console.log(profile.preparation.cuePoints)
const portable = pack(metadata, blocks)
```

Use `validate(unknown)` for JSON manifests and `digest(bytes)` for SHA-256. Packing and unpacking check the attached binary payloads. Validate untrusted input at your application boundary before invoking this local reference implementation.

## Get involved

[Open an issue](https://github.com/Tape-Music-Suite/open-dj-metadata/issues) with a concrete interoperability problem, a small synthetic example and the expected result. See [Contributing](CONTRIBUTING.md) for the draft process.

All files in this repository are available under the [MIT License](LICENSE). The license does not govern metadata that users create with their own tools.
