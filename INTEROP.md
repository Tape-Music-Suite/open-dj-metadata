# Interoperability before adoption

A user should be able to exchange useful fields even if neither application implements djmeta. Start with an existing importer and keep any unrepresentable fields in a separate document. These are candidate mappings, not claims of tested adapters, affiliation or endorsement.

| Existing interface | First mapping to test | Loss or decision to surface |
|---|---|---|
| [rekordbox XML](https://rekordbox.com/en/support/developer/) | AverageBpm, Tonality, TEMPO and POSITION_MARK | Convert seconds to nearest frame. Tempo anchors need meter and beat-unit assumptions. No detailed waveform channel. |
| [DJXML](https://github.com/mixo-marcus/DJXML) | Bpm, MusicalKey, Beatgrid and CuePoint | Check slot numbering, time units and color round trips. Keep playlists outside the per-track document. |
| [JAMS](https://jams.readthedocs.io/en/stable/namespace.html) | tempo, key_mode, beat and segment annotations | Preserve multiple annotators separately. Do not flatten alternatives into one grid. |
| [Mixxx CMRT](https://github.com/mixxxdj/mixxx/issues/16607) | Candidate recording identity and relative offsets | A fingerprint match alone cannot establish sample alignment. |
| [Crate Digger](https://github.com/Deep-Symmetry/crate-digger) and [rbxport](https://github.com/chrisle/rbxport) | Compare exported USB grids, markers and analysis views | Treat source-specific colors and phrase codes as distinct from band peaks. |
| [libdjinterop](https://github.com/xsco/libdjinterop) | Test Engine library access through a separate adapter | Scope results by supported database version. |

## First acceptance exercise

Use synthetic audio with a cue at 1 second, a loop ending at the last frame and a tempo change. Exchange through the target application's own import and export. Record application version, timing error in frames, slot mapping and fields dropped. Repeat with initial silence and a changed file digest. Report unsupported values instead of silently shifting cues. Share fixtures and results before asking maintainers for a new file extension.
