# Per-file analysis checklist

> [Draft 6 specification](SPEC.md) · For Draft 6 use [analysis](examples/analysis.djmeta) and [independent preparation](examples/festival.djprep). Component paths below use legacy names. Alignment remains deferred.

Start with one local audio file. A producer can supply just one component. The checklist is a menu of independent measurements and human contributions. Missing values mean unknown. Never invent zeroes to complete a record.

See [methods and implementations](ALGORITHMS.md) for candidate producers and [design decisions](DESIGN.md) for proposed changes.

## What to collect

| Field | How to obtain it | Before accepting it |
|---|---|---|
| audio.sha256 | Hash the original file including tags. | Invalidate cached identity after file changes. |
| audio.decoder, sampleRate, frames | Record the decoder profile, native rate and compensated length in sample frames. | Confirm padding rules and preserve intentional silence. |
| fingerprints[] | Optionally compute an acoustic signature. State algorithm and revision including encoding. | Compare like profiles only. A matching signature suggests a candidate. |
| alignments[] | Identify a shared musical instant in two timelines. Store the target audio tuple and both origins. | Check multiple landmarks and drift. Keep alternate edits separate. |
| tempo.bpm | Estimate representative quarter-note tempo or import a verified value. | Review half and double tempo and changes over time. |
| key.tonic, mode | Detect or import pitch class and mode. | Check ambiguous keys and modulation. Omit an uncertain global key. |
| grid.beats[] | Locate beats and assign one-based positions within bars. | Check first downbeat, drift, tempo changes and manual corrections. |
| waveform.peaks | Calculate maximum absolute amplitude per overview window. | Verify window count, channel aggregation and final partial window. |
| detail.levels[] | Generate RGB display bytes or filtered band peaks per resolution. | Check frequency edges, channel order, byte count and each block digest. |
| phrases.segments[] | Detect or label musical sections with exclusive end positions. | Check ordering, bounds and overlapping sections. |
| energy | Supply a relative score and versioned model. | Compare only scores produced on the same scale. |
| loudness | Measure integrated LUFS and true peak in dBTP using the specified profile. | Omit undefined measurements. Preserve source gain. |
| preparation.markers[] | Import or edit memory cues, hot cues, loops and hot loops. | Review slot collisions, endpoints, labels and colors. Protect manual edits. |
| annotations.items[] | Record free text for a track, instant or interval. | Confirm scope and sharing consent. Render as plain text. |
| source | Identify producer, version and method for each component and alignment. | Preserve original attribution when available. |

## File types and checks

| File | Expected content | Check |
|---|---|---|
| [tempo.djmeta](examples/tempo.djmeta) | Draft 1 minimal tempo | No other analysis required. |
| [track.djmeta](examples/track.djmeta) | Draft 1 grid and preparation | Beat three begins at 48000. The loop ends at 96000. |
| [detail.djmeta](examples/detail.djmeta) | Draft 2 manifest | Standalone validation checks references only. |
| [detail.djmeta.zip](examples/detail.djmeta.zip) | Draft 2 manifest plus raw blocks | Check hashes and sizes by unpacking. |
| [freeform.djmeta](examples/freeform.djmeta) | Draft 3 annotations, matching evidence and hot loop | The target starts 1200 frames later. Slots 1 and 2 are distinct. |
| [interop.json](examples/interop.json) | Conversion test inputs | Run the tests. This is not a track manifest. |

All examples are synthetic. No matching audio is distributed.

## Import decisions

1. Validate by version, then check semantic constraints and any attached blocks. Inspect untrusted content within application limits.
2. Compare the exact audio tuple. If it differs, keep matching evidence for review. Do not silently align or reuse components.
3. For an exact match, select only compatible, requested components. Keep local edits, report conflicts and calculate missing measurements independently.
4. Save provenance and enough history to undo the import. Revalidate after export. Explain fields lost in a [target format](INTEROP.md).
5. Before sharing, remove private notes, markers, fingerprints and target identities unless specifically authorized. If nothing remains, skip export.

The SDK validates supplied metadata. Detection, decoding, matching and application-specific import remain the host's responsibility.
