# Interoperability before adoption

> [Draft 6 specification](SPEC.md) · The field tables below target earlier drafts. For Draft 6 unwrap each selected result.value, use startFrame and route personal cues to DJPREP. No vendor round trip is certified.

A user should be able to exchange useful fields even if neither application implements djmeta. Start with an existing importer and keep any unrepresentable fields in a separate document. These are candidate mappings, not claims of tested adapters, affiliation or endorsement.

| Existing interface | First mapping to test | Loss or decision to surface |
|---|---|---|
| [openDJ](https://github.com/openwave-studio/opendj) | [XML field mapping](#opendj-via-rekordbox-xml) | Verify MP3 lead, numbered loops and millisecond rounding. |
| [rekordbox XML](https://rekordbox.com/en/support/developer/) | AverageBpm, Tonality, TEMPO and POSITION_MARK | Convert seconds to nearest frame. Tempo anchors need meter and beat-unit assumptions. No detailed waveform channel. |
| [DJXML](https://github.com/mixo-marcus/DJXML) | Bpm, MusicalKey, Beatgrid and CuePoint | Check slot numbering, time units and color round trips. Keep playlists outside the per-track document. |
| [JAMS](https://jams.readthedocs.io/en/stable/namespace.html) | tempo, key_mode, beat and segment annotations | Preserve multiple annotators separately. Do not flatten alternatives into one grid. |
| [Mixxx CMRT](https://github.com/mixxxdj/mixxx/issues/16607) | Candidate recording identity and relative offsets | A fingerprint match alone cannot establish sample alignment. |
| [Crate Digger](https://github.com/Deep-Symmetry/crate-digger) and [rbxport](https://github.com/chrisle/rbxport) | Compare exported USB grids, markers and analysis views | Treat source-specific colors and phrase codes as distinct from band peaks. |
| [libdjinterop](https://github.com/xsco/libdjinterop) | Test Engine library access through a separate adapter | Scope results by supported database version. |

## First acceptance exercise

Use synthetic audio with a cue at 1 second, a loop ending at the last frame and a tempo change. Exchange through the target application's own import and export. Record application version, timing error in frames, slot mapping and fields dropped. Repeat with initial silence and a changed file digest. Report unsupported values instead of silently shifting cues. Share fixtures and results before asking maintainers for a new file extension.

## Draft 3 changes to the Draft 2 mappings below

- For openDJ XML, import a numbered Type 4 loop as kind loop with slot = Num + 1. Export Num = slot − 1. Keep Num −1 for an ordinary loop. Reject collisions and unsupported destination slots. For DJXML and USB, verify numbering before applying a similar rule.
- Keep free-form notes separate from track comments. Never silently append private notes to exported tags.
- Mixxx-style matching evidence may be represented by fingerprints and alignments if the producer knows the profile, both timelines and offset direction. Group IDs and scores remain local.
- The [per-file checklist](ANALYSIS.md) covers the new components. No new vendor support is implied.

## Four integration profiles

These proposals describe the boundary of each interface. **No application round trip has been verified.** A dash means no mapping established in the cited interface. Preserve unsupported data outside the closed Draft 2 document. Never infer identity from a library ID. See the [proposed ERD](MODEL.md) and [test vectors](examples/interop.json).

### openDJ via rekordbox XML

The [openDJ writer](https://github.com/openwave-studio/opendj/blob/main/crates/plugins/src/rekordbox/xml_export.rs) and [export issue](https://github.com/openwave-studio/opendj/issues/399) provide a concrete XML boundary. Check the actual writer revision before claiming support. In this table, R is the native sample rate and L is the verified extra lead in seconds on the XML timeline. For positions use round((seconds − L) × R) on input and frame / R + L on output. Apply the correction exactly once. Unknown lead blocks automatic timing transfer.

| XML field | Draft 2 field | Conversion and loss |
|---|---|---|
| TRACK.TrackID, Location | — | Resolve audio locally. Never publish paths. Derive audio.sha256, decoder, frames and sampleRate from the file. |
| AverageBpm | tempo.bpm | Positive quarter-note BPM only. Keep representative tempo separate from grid anchors. |
| Tonality | key.tonic, key.mode | Parse an unambiguous spelling, e.g. Am becomes 9 and minor. Original spelling may change. |
| TEMPO.Inizio | grid.beats[].frame | Apply position conversion. The writer emits three decimal places. |
| TEMPO.Battito, Metro | grid.beats[].beat | One-based bar position. The writer emits 4/4. Draft 2 lacks explicit meter. Report other meters. |
| TEMPO.Bpm | successive beat positions | For 4/4 extrapolate anchor + n × 60 / BPM until the next anchor, exclusive. Round each absolute position once. Preserve original anchors separately. Do not infer a final segment tempo from a lone beat. |
| POSITION_MARK.Start, End | preparation.markers[].frame, endFrame | Convert both endpoints. End is exclusive in Draft 2. Reject collapsed intervals. |
| Type 0, Num −1 or ≥0 | kind, slot | Memory cue or hotCue respectively. Hot slot = Num + 1. Subtract one on export. Check destination slot limits. |
| Type 4, Num | kind loop | A numbered loop loses its slot. Require explicit permission before flattening. Reject unknown types. |
| Name, Red, Green, Blue | label, color | Convert channels to #RRGGBB. The writer can supply default green for a hot cue. Missing and default colors may be indistinguishable. |
| Rating, Comments, playlist tree | — | Preserve only in the library adapter. |
| — | waveform, detail, phrases, energy, loudness, source | No equivalent established here. Attribute legacy imports to the importer with method imported. |

### MIXO DJXML v2

The [published field list](https://github.com/mixo-marcus/DJXML) does not establish every unit or enum. Confirm them with a fixture from the producer. Do not assume rekordbox numbering simply because the names look familiar.

| DJXML field | Draft 2 field | Rule |
|---|---|---|
| Track.Id, Location | — | Local lookup only. Resolve and verify audio independently. |
| SampleRate, TotalTime | audio.sampleRate, frames | Cross-check decoded values after confirming units. Duration alone cannot establish frame count. |
| Bpm | tempo.bpm | Preserve positive numeric tempo after confirming beat unit. |
| Key, MusicalKey | key.tonic, mode | Require known notation and agreement if both parse. Flag conflicts. |
| Energy | energy.value, model | Require known scale and version. Retain the original value if unknown. |
| Beatgrid.StartTime, Bpm | grid.beats[].frame | Confirm time unit, origin and anchor semantics before expansion. |
| Beatgrid.BeatType | grid.beats[].beat | Require a documented mapping to bar position. |
| CuePoint.Start, End | preparation.markers[].frame, endFrame | Confirm units and endpoint convention. Preserve both originals. |
| CuePoint.Type, Num | kind, slot | Require a fixture for each marker type, the slot base and the memory sentinel. |
| CuePoint.Name, Red, Green, Blue | label, color | Retain label and validated byte channels. Track colour is independent. |
| Software, DJXML version | source | Exporter identity alone cannot identify the original analyzer. Retain import history separately. |
| Playlists, folders, rating, tags | — | Keep collection relationships outside the track document. |
| — | waveform, detail, phrases, loudness | Preserve separately until a producer supplies a compatible representation. |

### rbxport via USB analysis

Compare the [rbxport USB reference](https://github.com/chrisle/rbxport/blob/main/docs/reference/usb-export-db.md), [waveform calibration](https://github.com/chrisle/rbxport/blob/main/docs/reference/waveform-analysis.md) and [ANLZ descriptions](https://djl-analysis.deepsymmetry.org/rekordbox-export-analysis/anlz.html). These are candidate USB fields to inspect on a particular export. Presence and write support depend on the exporter and device.

| USB data | Draft 2 field | Rule |
|---|---|---|
| Track ID, analysis path | — | Join locally. If export converted the audio, identify the exported bytes independently. |
| PQTZ beat time, bar position | grid.beats[].frame, beat | Convert milliseconds to frames after verifying the time origin. Preserve downbeats. |
| PQTZ per-beat tempo | — | Preserve tempo changes separately. Do not replace the representative BPM with the first beat. |
| PCOB memory or hot index, cue time, loop time | preparation.markers[].kind, slot, frame, endFrame | Normalize the index against a known bank. Check loop sentinel and endpoint. Report numbered loops. |
| Extended comment and palette | label, color | Decode only with a known palette. Preserve raw color codes separately. |
| Overview heights | waveform.peaks | Display heights may use different normalization. Require equivalent peak semantics or retain the native view. |
| Color detail, three-band display | detail.levels | Require known window spacing and RGB semantics or measured band edges and peak scaling. Never reinterpret arbitrary native bytes as Draft 2 blocks. |
| Phrase boundaries and codes | phrases.segments | Resolve beat references using the same grid. Preserve codebook and unknown labels outside the exchange. |
| — | energy, loudness | No verified equivalent in this profile. |

### Mixxx CMRT and DJ-Intelligence

[CMRT design and implementation discussion](https://github.com/mixxxdj/mixxx/issues/16607) concerns grouping and timing. DJ-Intelligence describes a broader goal. The following concepts are not asserted to be public API field names.

| Concept | Proposed model | Draft 2 disposition |
|---|---|---|
| Canonical master group | Recording | Keep a local association, never serialize a local row ID as a universal identity. |
| Member track and canonical representative | AudioFile | One verified audio tuple per document. Re-election must not change file identity. |
| Complete Chromaprint sequence | Fingerprint | Retain algorithm revision and sequence locally. A digest alone cannot calculate offsets. |
| Match score | Alignment evidence | Retain locally. No universal acceptance threshold. |
| Relative offset | Alignment origins | Confirm direction, units and decoder delay using known silence. No automatic cross-file application. |
| Proposed points of interest | Analysis or Preparation | Cues may map to markers. Key changes and multiple alternative sets require separate preservation. |
