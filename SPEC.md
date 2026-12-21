# Open DJ Metadata format · 0.1.0-draft.3

This document and the [schema](schema/djmeta-0.1.0-draft.3.json) define draft 3. A conforming document must satisfy both. Report contradictions as specification bugs. The example validator is informative.

Dispatch by exact version. The [Draft 1](schema/djmeta-0.1.0-draft.1.json) and [Draft 2](schema/djmeta-0.1.0-draft.2.json) schemas remain available. Upgrade either by changing the version to Draft 3. Downgrading to Draft 2 requires removing fingerprints, alignments, annotations and loop slots. Draft 1 also lacks detail, phrases, energy and loudness. Report losses before conversion. If no component survives, do not emit an empty document.

## Envelope

One UTF-8 JSON object, conventionally named `Track.flac.djmeta`. Filenames are hints only. Producers must emit unique object keys. Object order carries no meaning. Use finite numbers and integers within the exact JSON interoperable range (0 through 9007199254740991 for positions). No embedded audio, paths, external references or executable content.

| Field | Rule |
|---|---|
| format | Literal string `djmeta` |
| version | Exact string `0.1.0-draft.3` |
| audio | Identity and timeline below |
| fingerprints | Optional array of acoustic signatures |
| alignments | Optional array of proposed timeline correspondences |
| components | One or more of the ten named components |

The schema is closed. Writers must omit unknown values, never substitute zero for missing data. A reader must reject unsupported versions before applying data. It may consume a subset of a valid document. Missing components convey no deletion instructions. A rewriting tool should preserve untouched components or tell the user which will be lost.

## Identity and time

- `audio.sha256` is the lowercase hexadecimal SHA-256 digest of **all original file bytes**, including tags. A tag edit invalidates this exact match. Acoustic fingerprints may help locate candidates outside this format.
- `sampleRate` is the native number of sample frames per second. A frame spans all channels at one instant. `frames` is the total decoded frame count after codec delay and padding compensation.
- `decoder` identifies the decode profile, including version and trimming policy. Producers should use a documented, namespaced identifier. For uncompressed integer PCM WAV, profile `djmeta:pcm-wav:1` reads one data chunk at native rate without trimming, effects or resampling. Other profiles require agreement between implementations.
- Frame zero is the first frame after that compensation. Preserve musical silence. Positions are integer frame offsets. Divide by sampleRate for seconds. A range includes its start and excludes its end.
- Before automatic reuse, verify local file digest, frame count, sample rate and compatible decode profile. Cached values are usable only while bound to the same file revision. If verification fails, skip automatic reuse. Alignment hints require independent verification and never waive this rule.

## Components

Every component has a `source` object. Its `name` and `version` identify the generating tool or algorithm. Its `method` is `automatic`, `manual` or `imported`. Preserve known provenance when forwarding. Use imported for legacy input with no better attribution. Source is a claim, not proof of authenticity.

| Component | Meaning |
|---|---|
| tempo | `bpm` is the representative quarter-note tempo, 1–1000 inclusive. Decimal values permitted. It does not define the grid. |
| key | `tonic` is the pitch class from C = 0 through B = 11 in ascending semitones. `mode` is major or minor. Omit ambiguous or unsupported keys. |
| waveform | `windowFrames` gives the fixed number of frames per peak. `peaks` is a mono overview of up to 65536 unsigned bytes written as JSON integers. |
| grid | `beats` is an ordered list of explicit beat positions. Each has a `frame` and a one-based `beat` within its bar (1–32). Beat 1 is a downbeat. Spacing may vary. A partial grid implies no extrapolation. |
| annotations | Free-form track, point or interval notes as described below. |
| preparation | `markers` contains cue, hotCue and loop objects. Each has a start `frame` and may have a UTF-8 `label` and an sRGB `color` in #RRGGBB form. Array order is presentation order. |

For waveform window i, take frames from i × windowFrames up to the next boundary or the end of the audio. Use the maximum absolute normalized sample across all channels in that window. Clip to 1, multiply by 255 and round to nearest integer with halves rounded up. For signed b-bit PCM normalize by 2^(b−1). For unsigned 8-bit PCM subtract 128 and divide by 128. No gain adjustment. For example, a window containing −0.5 and 0.25 yields 128.

## Semantic checks

After schema validation, enforce all of the following.

1. Peak count equals ceil(frames / windowFrames). Include the last partial window.
2. Grid frames increase strictly. All beats and marker starts satisfy 0 ≤ frame < frames.
3. Only loops carry endFrame. Every loop requires frame < endFrame ≤ frames.
4. A hotCue requires a slot. A loop may carry a slot in Draft 3 only. A cue never carries a slot. Slots are integers 1–128 and must be unique across hot cues and numbered loops together.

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

## Draft 3 free-form notes and matching evidence

See the [example](examples/freeform.djmeta) and [per-file checklist](ANALYSIS.md). The following additions are optional and independent.

### Annotations

The annotations component has one source and 1–1024 ordered items. Each has a label (1–128 Unicode code points) and text (1–2048). No frame means the entire track. A frame alone marks a point in [0, frames). Adding endFrame marks a half-open interval with 0 ≤ frame < endFrame ≤ frames. An end without a start is invalid. Overlap is permitted. Preserve order and literal text. Never execute markup, resolve links or interpret notes as structured commands. Omit private notes by default.

### Fingerprints

An optional top-level fingerprints array holds 1–8 objects. Each contains algorithm, revision and value. The first two are identifiers of 1–128 characters each. Together they must identify the algorithm, parameters and text encoding. The opaque value has 1–16384 characters. Compare only under a mutually understood profile. Unknown profiles carry no matching authority. No algorithm or online registry is mandatory.

### Alignments

An optional top-level alignments array holds 1–16 directional proposals. The enclosing audio is the source timeline. Each target uses the same four-field audio structure. A source object identifies the proposer using the component provenance rules. sourceOrigin and targetOrigin are integer frame indices in their respective timelines, strictly below each frame count. They designate the same musical instant.

For constant offsets only, estimate a target position as targetOrigin + round((frame − sourceOrigin) × target.sampleRate / audio.sampleRate), rounding ties toward positive infinity. Use exact intermediate arithmetic. Verify the direction and multiple independent landmarks before presenting a mapping. Reject drift, out-of-bounds positions and collapsed ranges. Never transfer measured peaks or loudness based on an alignment. A proposal conveys neither permission nor verified identity.

Recording groups, multiple preparation sets and local identifiers stay in the [application model](MODEL.md). Do not serialize local database keys. Fingerprints, alignment targets and markers can reveal library membership. Require explicit permission before disclosure.
