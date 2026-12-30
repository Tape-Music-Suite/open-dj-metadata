# Open DJ Metadata · 0.1.0-draft.6

**DJMETA describes the audio. DJPREP describes the performance.** Both are independent UTF-8 JSON documents for one exact audio timeline. A sidecar is optional. Paths, playlists, session order, discovery, network reputation and transport are outside scope.

[Analysis schema](schema/djmeta-0.1.0-draft.6.json) · [Preparation schema](schema/djprep-0.1.0-draft.6.json) · [Legacy specification](LEGACY.md)

## Reading a document

Dispatch by format and exact version. Validate with the corresponding standalone JSON Schema 2020-12 and the semantic checks below. Each schema bundles common definitions from [one source](schema/build-draft6.mjs). No external resolution is required. Reject duplicate JSON keys at ingress and bound input depth and size. Unknown core fields are invalid. Omit unknown measurements. Do not treat omission as deletion.

The required audio tuple is unchanged from the [legacy identity rules](LEGACY.md#identity-and-time). Use SHA-256 of all file bytes, native sampleRate, decoded frames and a decoder profile describing delay and padding. Preserve intentional silence. Frame zero is the first compensated frame. Positions count sample frames across channels, never bytes or milliseconds. For automatic reuse verify all four fields against the receiving file. A fingerprint can locate a candidate but cannot establish timing equivalence.

## DJMETA

[Minimal tempo](examples/minimal.djmeta) · [Several analyses](examples/analysis.djmeta)

Require format djmeta, version 0.1.0-draft.6, audio and at least one entry in components. Each entry is an array of 1–64 independent results of the same kind. An application may consume only the kinds it understands. No rank or preference is implied by ordering.

Each result has an immutable id, source and typed value. Use globally unique opaque IDs such as UUID URNs. Deduplicate identical results by ID. Report different content under the same ID as a conflict. Corrections get a new ID and may reference a prior result via derivedFrom. Preserve unresolved references without requiring a lookup.

- source.id identifies a machine method, analyst or importer. Use a stable pseudonym where appropriate. source.type is algorithm, human or unknown. source.name is a display label. For an unknown original producer identify the import record and avoid invented attribution.
- Supply method version, software, softwareVersion, modelVersion and scalar parameters when known. Source identity is independent of result identity.
- createdAt is optional UTC with whole seconds, for example 2026-01-01T00:00:00Z. Optional confidence requires both a score in [0,1] and a named scale.
- Optional reviews identify a source, procedure, version, reference and pass, fail or inconclusive outcome. Include observed value and tolerance with units where applicable. These are provenance claims. Readers decide whether to trust them.

| Component | Meaning of each value |
|---|---|
| tempo | Representative quarter-note bpm. Valid without a grid. |
| key | Global tonic (C = 0 through B = 11) and major or minor mode. |
| keyMap | Local key segments with startFrame, endFrame, tonic and mode. |
| grid | Explicit beats, tempo segments or both. See timing below. |
| phrases | Labeled musical segments. |
| waveform | Absolute peak overview with windowFrames and peaks. |
| detail | RGB or frequency-band levels with raw block digests. |
| loudness | Integrated LUFS and true peak dBTP under BS.1770-4. |
| energy | Relative 0–1 score under a named, versioned model. |

Optional fingerprints keep the [Draft 3 representation](LEGACY.md#fingerprints). Cross-file alignments are deferred. Global key and tempo remain independent of segmented interpretations.

## DJPREP

[Festival profile](examples/festival.djprep) · [Radio profile](examples/radio.djprep)

Require format djprep, version 0.1.0-draft.6, audio, profile id, name and a nonempty preparation. A file can have any number of separate profiles. Author is optional. Private by default. Share only explicitly chosen profiles. Never automatically include personal data in analysis exports.

- cuePoints holds cue, hotCue, mixIn and mixOut events with absolute startFrame. Optional label and #RRGGBB color belong to the event. Only cue and hotCue can loop. A hot cue can be a hot loop.
- annotations contain label and plain text for the entire track, a point or an interval. Preserve literal text and presentation order. Never execute embedded instructions.
- tempo, key, keyMap, grid and phrases reuse the same value definitions as DJMETA, without result wrappers. These are personal choices. A grid shifted for mixing belongs here. A correction intended to describe the signal can instead be a new analysis result.
- Optional resultRefs are provenance hints. A missing result must not prevent use of the profile. Embed any musical values needed for performance. References alone are insufficient.

## Semantic checks

1. All starts are integer frames in [0, audio.frames). Intervals are half-open with startFrame < endFrame ≤ audio.frames. An annotation without a start cannot have an end. Annotations may overlap.
2. Within each grid, key map or phrase sequence, segments are ordered and non-overlapping. Gaps are allowed. Explicit beat starts strictly increase. Beat numbers are one-based. A segment begins on its declared beat, which must fit the numerator. The denominator defines the written beat unit. For constant quarter-note BPM, advance by 60 × sampleRate × 4 / (bpm × denominator) frames, wrapping beat numbers at the numerator. Round each absolute position to nearest frame, ties upward, and exclude positions at or after the segment end. Explicit beats govern event timing where supplied. Preserve discrepancies for review.
3. Only hotCue requires and permits a slot. Slots 1–128 are unique within each profile. Missing loop means false. An endFrame is required exactly when loop is true. Mix points cannot loop.
4. Analysis IDs are unique across all components in one document. Local derivation chains cannot cycle. Check actual calendar dates.
5. Apply the [overview peak rule](LEGACY.md#components) and [detail layout, bounds and ZIP rules](LEGACY.md#binary-layout) to every result. An overview contains ceil(frames / windowFrames) peaks. Band edges must increase strictly and stay at or below Nyquist. RGB has no edges. The optional stored ZIP contains one DJMETA manifest and at most 16 distinct blocks across all results. Deduplicate identical blocks. JSON-only manifests can reference unavailable blocks. A complete ZIP must contain and verify every referenced block. DJPREP travels as standalone JSON.

## Extensions and sharing

An optional extensions object maps lowercase dotted namespaces to objects with version and data. Extensions cannot override core semantics. Ignore unknown optional extensions when reading, preserve locally where possible and report loss when rewriting. Do not forward opaque data, personal attribution or fingerprints without authorization. A partial exchange can be a valid one-component document with its own audio tuple and provenance.

## Migration

The reference reader retains Drafts 1–3. Drafts 4 and 5 are historical proposals. No silent migration or downgrade is performed.

- Wrap each legacy analysis value in a result with a fresh ID. Preserve known source information. Map frame to startFrame in beats, annotations and phrases. Retain the original for any unknown attribution or unsupported alignment.
- Move personal markers and notes into a separate profile. A legacy loop with a slot becomes a looping hotCue, otherwise a looping cue. Review the intended use of manual grids and phrases before export.
- For Draft 5 segmented keys use keyMap. Keep global key separately. Add a verified phase to tempo segments. If phase is unknown, do not invent a downbeat.
- When writing older formats, select one result per supported component with explicit user policy. Report dropped alternatives, evidence and profile fields.
