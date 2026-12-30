# Decisions for the next draft

> [Draft 6 specification](SPEC.md) · Historical rationale for Draft 6. The published draft keeps the existing binary layouts and defers canonical PCM, stereo views and cross-file alignment.

Discussion document. [Draft 3](LEGACY.md) was the reference implementation. [Draft 4](schema/djmeta-0.1.0-draft.4.json) and [Draft 5](schema/djmeta-0.1.0-draft.5.json) are proposals. The following recommendations are open for review. They do not introduce new accepted fields.

**Analyze once, use everywhere.** DJMETA describes the audio. DJPREP describes how someone intends to perform with it. Both should work offline and independently. Sidecars are optional. A library may keep the same information in a database. Playlists, set ordering and relationships between songs are outside scope.

## 1. Which identity permits reuse?

Keep the file digest and decoded timeline as the initial automatic reuse rule. Make acoustic fingerprints optional discovery evidence. Reserve decoded PCM identity until two implementations agree on a lossless canonical byte profile, including sample representation, channels, padding and trimming. Never silently treat different decodes as equivalent.

**Test:** compare a tag-only change, an exact copy, a transcode with leading silence and a remaster. Only the exact copy with matching timeline passes the initial automatic rule.

## 2. What identifies a result?

Permit multiple results per component. Give each immutable result an opaque globally unique ID, independent of author or algorithm. Keep source identity separate from result identity. Record human or algorithm, stable pseudonymous or algorithm ID, tool and version, model revision, meaningful parameters, creation time and optional parent result ID when known. Unknown imports must remain possible. A correction creates a new result. A repeated ID with different content is a conflict. Deduplicate binary payloads by digest without collapsing distinct provenance.

**Test:** two runs of one engine and one human correction coexist. Importing the same result twice does not duplicate it. A missing parent does not block reading the correction.

## 3. Which tempo, key and grid representations travel?

Retain optional global BPM and key alongside local segments. A grid can contain explicit beat positions or a tempo map with meter, beat unit and phase. Explicit beats govern event timing where supplied. Report conflicting segment predictions and preserve both originals. Never infer a unique global tempo from a varying grid. A human downbeat correction can be shared as analysis. A deliberate performance shift belongs to preparation.

**Test:** a tempo-only reader handles a single value without a grid. A second fixture includes a pickup, tempo change, modulation and expressive beats that cannot be reconstructed from a fixed period.

## 4. Can a preparation travel alone?

Propose one independent .djprep document per profile, bound to the same audio identity as .djmeta. Allow any number per file. Reuse shared schemas for cues, slots, loops, colors, labels, notes, mix points, personal phrases, tempo, key and grid choices. Absolute sample-frame positions are authoritative. Result references are optional hints. Embed the necessary musical data if the performance depends on it. Export preparations only by explicit selection. Keep source analysis intact.

**Test:** import two profiles with different hot cues in slot 1 and no external analysis. Both remain usable. Exporting analysis alone reveals neither profile.

## 5. How do extensions evolve?

Use optional namespaced, versioned data with no ability to redefine core fields or require remote schema downloads. Readers may ignore unknown optional extensions. Editors should preserve them locally or report loss. Do not automatically forward opaque private data to another party.

**Test:** an unknown vocal detector extension leaves tempo readable. A document relying on that extension to redefine the BPM unit is invalid.

## 6. What must a waveform consumer know?

Retain the existing JSON overview and optional stored ZIP blocks as baseline. Describe statistic, window size, stride, resolution, channel order, quantization and scale per view. Declare filter edges and processing method for physical bands. Treat RGB as a display view. Add stereo min/max and compression only with independent reference fixtures and bounded decoding. The same bytes can be shared by digest while each view keeps its semantics.

**Test:** retrieve only the overview, then verify a requested block independently. A missing detail block must not invalidate an otherwise usable overview in a partial exchange. A purported complete package must validate all required blocks.

## 7. What does verification mean?

Separate provenance, producer confidence and subsequent verification. Record the target result ID, reviewer or verifier, procedure and version, reference, tolerance, observed value and outcome. Keep confidence optional with a named scale. A manual correction can be checked against the signal just like an algorithmic estimate. An intentional creative offset is a preference. Trust ranking and consensus are local policies.

**Test:** two reviewers disagree about half tempo. Preserve both observations, their criteria and the underlying result. Neither review silently replaces the original.

## Deferred work: cross-recording alignment

Draft 3 retains optional alignment hints for compatibility. Keep cross-file matching outside the proposed core. A future extension could describe a directional relationship between two decoded timelines with explicit units, origin pairs, drift limits and evidence. It must handle unknown targets without requiring a persistent library-wide index. Evaluate silence, encoder delay, sample-rate changes, drift, edits and remasters before enabling transfer. See the [earlier alignment example](MODEL.md#directional-alignment-proposal).

## Boundary with networks

A valid document can contain only the requested component and the identity and provenance needed to interpret it. A network may use that property to exchange less data. No request envelope, response protocol, peer discovery, reputation system, access policy or transport is specified here. An offline reader needs none of them.

See the [methods catalog](ALGORITHMS.md) for examples. Contributions should include a small synthetic fixture and a failure case for the decision being discussed.
