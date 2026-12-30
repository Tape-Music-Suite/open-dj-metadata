# Recording identity and DJ preparation

> [Draft 6 specification](SPEC.md) · This earlier conceptual diagram describes local storage. Draft 6 separates analysis and performance and defers cross-file alignment.

**Discussion proposal for implementers.** The [Draft 3 wire format](LEGACY.md) carries optional fingerprint and alignment evidence for one file. This diagram describes relationships an application may store locally. The identifiers below have local scope. No shared registry is required.

```mermaid
erDiagram
    RECORDING o|--|{ AUDIO_FILE : groups
    AUDIO_FILE ||--o{ FINGERPRINT : yields
    AUDIO_FILE ||--o{ ALIGNMENT : source
    AUDIO_FILE ||--o{ ALIGNMENT : target
    AUDIO_FILE ||--o{ ANALYSIS : anchors
    AUDIO_FILE ||--o{ PREPARATION : anchors
    PROVENANCE ||--o{ ANALYSIS : describes
    PROVENANCE ||--o{ PREPARATION : describes
    ANALYSIS ||--o{ BEAT : orders
    ANALYSIS ||--o{ WAVEFORM_LEVEL : contains
    ANALYSIS ||--o{ ANNOTATION : groups
    ANALYSIS ||--o{ PHRASE : contains
    PREPARATION ||--o{ MARKER : contains
    RECORDING {
        string id PK
    }
    AUDIO_FILE {
        string id PK
        string recordingId FK
        string sha256
        string decoder
        int sampleRate
        bigint frames
    }
    FINGERPRINT {
        string fileId FK
        string algorithm
        string revision
        string value
    }
    ALIGNMENT {
        string sourceId FK
        string targetId FK
        bigint sourceOrigin
        bigint targetOrigin
        string verification
    }
    ANALYSIS {
        string id PK
        string fileId FK
        string provenanceId FK
        string component
    }
    PREPARATION {
        string id PK
        string fileId FK
        string provenanceId FK
    }
    PROVENANCE {
        string id PK
        string name
        string version
        string method
    }
    ANNOTATION {
        string label
        string text
        bigint frame
        bigint endFrame
    }
    MARKER {
        string kind
        bigint frame
        bigint endFrame
        int slot
    }
```

## From a library to one document

1. A recording groups renditions of one mastering. A file can remain ungrouped. Keep edits, remasters and ambiguous matches separate. An audio file here represents one byte sequence interpreted under one decoder profile.
2. Fingerprints suggest candidates. Keep the algorithm, revision and comparison evidence. An exact fingerprint hash cannot supply a time offset. A match never authorizes sharing.
3. Store multiple analyses per file, including alternative manual grids. An analysis row describes one component. Preparation sets keep personal markers separate. A producer can be a person or tool. Keep private attribution local.
4. To serialize Draft 3 choose one file, at most one result per component and at most one preparation set. Copy each selected provenance into its source object. Omit unselected content. Do not mix competing grids, concatenate hot cue banks or add graph IDs to the closed schema.
5. On import retain the original document and any local edits separately. A file-only document does not establish a recording group or an alignment.

## Directional alignment proposal

A pair of origins denotes the same musical instant on two decoded timelines. For a constant offset without drift, a candidate target frame is
`targetOrigin + round((sourceFrame - sourceOrigin) × targetRate / sourceRate)`.
Round to nearest, ties toward positive infinity. Apply once to each endpoint using the original position. A later target start increases the frame number. Verify multiple landmarks across the track before proposing a transfer. Reject out-of-range markers, collapsed loops, inconsistent offsets, edits or unknown delay. Never move a waveform or loudness measurement between different renders on this basis.

Example: a 44,100 Hz source cue at frame 44,100 maps to frame 49,200 on a 48,000 Hz target with 1,200 extra initial frames. Matching filenames or identical duration alone cannot justify the mapping. Draft 3 automatic reuse still requires exact file and decoder checks.

## Questions for implementers

- Which proposed alignments should remain private? What evidence and error bounds are sufficient?
- How should adapters report hot loop slot collisions when importing multiple banks into Draft 3?
- Can existing annotation formats carry alternate preparations and author history without new fields? Which conversions should require an explicit loss acknowledgement?
