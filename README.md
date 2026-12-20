# Open DJ Metadata

**Working draft 0.1.0-draft.1** · [Specification](SPEC.md) · [JSON Schema](schema/djmeta-0.1.0-draft.1.json) · [Example track](examples/track.djmeta)

Open DJ Metadata proposes a portable way to exchange the work behind a prepared track. A DJ can move a hand-corrected beat grid and loops between tools. A library manager can reuse tempo, musical key or a waveform overview without running the same analysis again.

A `.djmeta` file is a UTF-8 JSON document for one exact audio file. It carries no audio. Any application can read or write it, offline, in any language. There is no required account, server, SDK or discovery protocol.

This is an experimental proposal. No vendor compatibility or adoption is implied. Expect breaking changes before stabilization.

## Start with one component

A producer that only knows tempo can write this [complete minimal example](examples/tempo.djmeta).

```json
{
  "format": "djmeta",
  "version": "0.1.0-draft.1",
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
npm run validate -- examples/track.djmeta
```

The CLI checks structure and cross-field rules for local fixtures. It does not open audio or verify musical accuracy. For other languages, use a JSON Schema 2020-12 implementation and apply the [semantic checks](SPEC.md#semantic-checks). The JavaScript code is optional.

## Implementation roadmap

| Available in draft 1 | Open design work |
|---|---|
| File digest and explicit sample timeline | Matching across encodings and verifying alignment |
| Tempo, major/minor key, peak overview | Phrases, energy, loudness, RGB and multiband peaks |
| Explicit beat positions, cues, hot cues, loops | Multiple preparation sets and richer loop semantics |
| Per-component provenance, partial documents | Content-addressed binary blocks and manifests |

Discovery and transport belong in separate integrations. A file manager, a DJ application and a peer network can all exchange the same document. No protocol-specific identifiers belong in the base format.

## Get involved

[Open an issue](https://github.com/Tape-Music-Suite/open-dj-metadata/issues) with a concrete interoperability problem, a small synthetic example and the expected result. See [Contributing](CONTRIBUTING.md) for the draft process.

All files in this repository are available under the [MIT License](LICENSE). The license does not govern metadata that users create with their own tools.
