# Open DJ Metadata format · 0.1.0-draft.2

This document and the [schema](schema/djmeta-0.1.0-draft.2.json) define draft 1. A conforming document must satisfy both. Report contradictions as specification bugs. The example validator is informative.

Draft 2 preserves draft 1 component semantics. A reader dispatches by exact version to the [draft 1 schema](schema/djmeta-0.1.0-draft.1.json) or the draft 2 schema. To upgrade a valid draft 1 manifest, change its version only. Downgrading requires explicit removal of detail, phrases, energy and loudness. Report these losses to the user.

## Envelope

One UTF-8 JSON object, conventionally named `Track.flac.djmeta`. Filenames are hints only. Producers must emit unique object keys. Object order carries no meaning. Use finite numbers and integers within the exact JSON interoperable range (0 through 9007199254740991 for positions). No embedded audio, paths, external references or executable content.

| Field | Rule |
|---|---|
| format | Literal string `djmeta` |
| version | Exact string `0.1.0-draft.2` |
| audio | Identity and timeline below |
| components | One or more of the nine named components |

The schema is closed. Writers must omit unknown values, never substitute zero for missing data. A reader must reject unsupported versions before applying data. It may consume a subset of a valid document. Missing components convey no deletion instructions. A rewriting tool should preserve untouched components or tell the user which will be lost.

## Identity and time

- `audio.sha256` is the lowercase hexadecimal SHA-256 digest of **all original file bytes**, including tags. A tag edit invalidates this exact match. Acoustic fingerprints may help locate candidates outside this format.
- `sampleRate` is the native number of sample frames per second. A frame spans all channels at one instant. `frames` is the total decoded frame count after codec delay and padding compensation.
- `decoder` identifies the decode profile, including version and trimming policy. Producers should use a documented, namespaced identifier. For uncompressed integer PCM WAV, profile `djmeta:pcm-wav:1` reads one data chunk at native rate without trimming, effects or resampling. Other profiles require agreement between implementations.
- Frame zero is the first frame after that compensation. Preserve musical silence. Positions are integer frame offsets. Divide by sampleRate for seconds. A range includes its start and excludes its end.
- Before automatic reuse, verify local file digest, frame count, sample rate and compatible decode profile. Cached values are usable only while bound to the same file revision. If verification fails, skip automatic reuse. This draft specifies no time mapping for other encodings or edits.

## Components

Every component has a `source` object. Its `name` and `version` identify the generating tool or algorithm. Its `method` is `automatic`, `manual` or `imported`. Preserve known provenance when forwarding. Use imported for legacy input with no better attribution. Source is a claim, not proof of authenticity.

| Component | Meaning |
|---|---|
| tempo | `bpm` is the representative quarter-note tempo, 1–1000 inclusive. Decimal values permitted. It does not define the grid. |
| key | `tonic` is the pitch class from C = 0 through B = 11 in ascending semitones. `mode` is major or minor. Omit ambiguous or unsupported keys. |
| waveform | `windowFrames` gives the fixed number of frames per peak. `peaks` is a mono overview of up to 65536 unsigned bytes written as JSON integers. |
| grid | `beats` is an ordered list of explicit beat positions. Each has a `frame` and a one-based `beat` within its bar (1–32). Beat 1 is a downbeat. Spacing may vary. A partial grid implies no extrapolation. |
| preparation | `markers` contains cue, hotCue and loop objects. Each has a start `frame` and may have a UTF-8 `label` and an sRGB `color` in #RRGGBB form. Array order is presentation order. |

For waveform window i, take frames from i × windowFrames up to the next boundary or the end of the audio. Use the maximum absolute normalized sample across all channels in that window. Clip to 1, multiply by 255 and round to nearest integer with halves rounded up. For signed b-bit PCM normalize by 2^(b−1). For unsigned 8-bit PCM subtract 128 and divide by 128. No gain adjustment. For example, a window containing −0.5 and 0.25 yields 128.

## Semantic checks

After schema validation, enforce all of the following.

1. Peak count equals ceil(frames / windowFrames). Include the last partial window.
2. Grid frames increase strictly. All beats and marker starts satisfy 0 ≤ frame < frames.
3. Only loops carry endFrame. Every loop requires frame < endFrame ≤ frames.
4. Only hotCue markers carry slot. Each requires a distinct integer slot from 1 to 128.

## Import and sharing

Treat documents as untrusted. Enforce a byte limit before parsing, bound nesting and reject duplicate keys at ingress. The local example CLI uses JSON.parse and cannot detect duplicate keys. Render labels as plain text. A digest identifies a file but cannot establish that the submitted grid is correct.

A safe importer previews conflicts, preserves local edits and records enough information to undo changes. Do not silently overwrite manual preparation. For sharing, build an allowlisted subset. Labels, hot cues, provenance and even file digests can disclose personal information. Get consent before transmission.

## Draft 2 analysis

Each new component carries the same source object as tempo. All are optional.

- **phrases.segments** lists labeled half-open frame ranges in ascending order. Each requires 0 ≤ frame < endFrame ≤ frames. Gaps are allowed, overlaps are invalid. Labels are free text, for example intro, break or drop.
- **energy.value** is a whole-track relative score from 0 to 1 inclusive, with higher meaning more energetic. The required model identifier must include the scale revision. Compare scores only within the same model. Do not equate this with loudness.
- **loudness** uses method `BS.1770-4`. Report integrated programme loudness in LUFS as integratedLUFS and maximum true peak across channels in dBTP as truePeakDBTP. Omit the component when either measurement is unavailable or non-finite, including silence. Do not substitute sample peak.
- **detail.levels** holds 1–16 independent views of the complete timeline. Each declares windowFrames, layout and the lowercase SHA-256 of its raw binary bytes. A view can be requested by digest independently. An overview remains usable without these blocks.

### Binary layout

A block is an interleaved array of unsigned 8-bit values without a header. Use the same window boundaries as waveform. Byte offset for window i and channel j is i × channels + j. The exact length is ceil(frames / windowFrames) × channels. No padding or audio samples.

| Layout | Channels in storage order | Interpretation |
|---|---|---|
| rgb | Red, green, blue | Three sRGB display intensities from 0 to 255. No edgesHz. Color mapping is producer-specific. |
| bands | Low to high | 3–33 strictly increasing edgesHz between zero and Nyquist define 2–32 adjacent bands. Each byte is the peak of that band after filtering using the overview quantization rule. Filter choice belongs to the source version. |

For a three-band view with edges [0,250,4000,24000], bytes [12,45,90,8,7,6] encode two windows. The first low-band peak is 12. Do not infer band energies from RGB colors.

### Portable package

A `.djmeta.zip` uses standard ZIP with stored entries (method 0). One UTF-8 manifest.json at root plus exactly one file named `<sha256>.bin` for each distinct referenced digest. No directories, duplicate names, encryption, additional entries or external resources. Maximum archive size and total expanded size are each 64 MiB (67108864 bytes). Limit entry count to 17. Verify every referenced block against both its digest and expected length before use.

A standalone JSON manifest can be validated without fetching blocks. Report absent blocks as unavailable. Never resolve a digest as an arbitrary path or URL. ZIP timestamps and entry order carry no meaning. The audio digest covers only the original audio file. Block digests cover only raw block bytes.
