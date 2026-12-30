# Audio analysis methods by component

> [Draft 6 specification](SPEC.md) · Draft 6 adds per-result sources, derivations and reviews. The catalog also covers methods outside the schema.

A non-exhaustive reference for implementers. This is a catalog of alternatives, not a required processing pipeline or a list of supported SDK detectors. The SDK validates metadata. New measurements listed here do not automatically become Draft 3 fields.

**Record the method behind the result.** A library can implement several algorithms. A model can have multiple checkpoints. A display color can encode a vendor-specific mapping. Where the producer does not disclose its method, preserve product, version, original field, units and import method. Leave unknown internals unknown. Do not assign a public algorithm to a commercial product by resemblance.

## Identity and time

| Question | Methods and implementations | What to keep |
|---|---|---|
| Same file bytes? | SHA-256 over the full original file as defined in [SPEC](SPEC.md) | Byte scope and digest. A tag edit can invalidate it. |
| Same decoded samples? | Proposed SHA-256 over a canonical PCM representation | Agree on sample format, endianness, interleaving, channel order, decoder delay and trimming first. No canonical profile has been adopted. |
| Candidate recording? | [Chromaprint](https://github.com/acoustid/chromaprint), landmark matching with [audfprint](https://github.com/dpwe/audfprint), [Olaf](https://github.com/JorenSix/Olaf), [Panako](https://0110.be/releases/Panako/Panako-2.1/readme.html) | Algorithm revision, excerpt boundaries, preprocessing and encoding. An AcoustID lookup and a Chromaprint signature are different artifacts. |
| Corresponding timeline? | Landmark offset voting, normalized cross-correlation, onset or chroma dynamic time warping ([librosa DTW](https://librosa.org/doc/latest/generated/librosa.sequence.dtw.html)) | Future research only. Compare independent landmarks and residual errors. An approximate path cannot establish sample identity. |

## Rhythm and musical time

| Component | Methods and implementations | Important distinctions |
|---|---|---|
| Onsets and transients | Energy difference, high-frequency content, spectral flux, complex spectral difference, phase deviation, Mel flux, SuperFlux, neural onset activations ([Essentia](https://essentia.upf.edu/algorithms_reference.html), [madmom](https://github.com/CPJKU/madmom)) | An onset is an attack, not necessarily a beat. Record window, hop, latency compensation and peak picking. |
| Representative BPM | Inter-onset interval histograms, autocorrelation, comb filters, Fourier and autocorrelation tempograms, beat interval aggregation. [RhythmExtractor2013](https://essentia.upf.edu/reference/std_RhythmExtractor2013.html) exposes multifeature and Degara methods. | Record search range, beat unit, octave preference, aggregation and analyzed interval. An imported tag needs its own provenance. |
| Local tempo and beat positions | [Dynamic programming and predominant local pulse](https://librosa.org/doc/dev/_modules/librosa/beat.html), BeatTrackerDegara, BeatTrackerMultiFeature, RNN activations with DBN decoding, [Beat This!](https://github.com/CPJKU/beat_this) | Preserve explicit positions for expressive timing. Record smoothing, prior, model weights and postprocessing. A pulse curve still needs event selection. |
| Downbeats and meter | [madmom downbeat tracking](https://github.com/CPJKU/madmom/blob/main/madmom/features/downbeats.py), [BeatNet](https://github.com/mjhydri/BeatNet) CRNN and particle filtering, Beat This!, [All-In-One](https://github.com/mir-aidj/all-in-one), manual bar markers | Downbeat positions alone may leave the meter denominator unknown. Preserve pick-ups, phase, meter changes and manual anchors. |
| Grid construction | Fixed-period anchor, piecewise tempo map, explicit event list, manual correction | A grid is a representation. State which method found the beats and which method fitted segments. |
| Loop candidates | Duration-to-beat hypotheses, beat-synchronous recurrence, boundary similarity, [Essentia LoopBpmEstimator and LoopBpmConfidence](https://essentia.upf.edu/algorithms_reference.html) | Estimating the tempo of a loop differs from selecting an artistically useful loop. |

## Harmony, pitch and form

| Component | Methods and implementations | Important distinctions |
|---|---|---|
| Chroma and tuning | STFT chroma, constant-Q chroma, CENS, HPCP, tuning estimation ([librosa features](https://librosa.org/doc/latest/feature.html), [Essentia](https://essentia.upf.edu/algorithms_reference.html)) | Record tuning reference, pitch-class ordering, bin count and normalization. These features are inputs to estimators. |
| Global key | Chroma or HPCP profile matching, neural classification, human annotation. [Essentia Key](https://essentia.upf.edu/reference/std_Key.html) lists diatonic, krumhansl, temperley, weichai, tonictriad, temperley2005, thpcp, shaath, gomez, noland, edmm, edma, bgate and braw. | These are 14 selectable profiles, not 14 independent engines. Store profile and detuning policy. Camelot and Open Key are notations. Do not force ambiguity into major or minor. |
| Local key and chords | Sliding-window profile matching, template matching, HMM/Viterbi smoothing, neural chord recognition, beat-synchronous chord estimates ([madmom](https://github.com/CPJKU/madmom), [Essentia](https://essentia.upf.edu/algorithms_reference.html)) | A chord change need not imply a modulation. Record window, vocabulary, overlap and smoothing. |
| Pitch and melody | Autocorrelation, YIN, pYIN, YIN FFT, Melodia, [CREPE](https://github.com/marl/crepe) | Distinguish monophonic fundamental frequency, predominant melody and global musical key. |
| Sections and phrases | Foote novelty, structural features, constrained NMF, spectral clustering, recurrence and self-similarity, [MSAF](https://msaf.readthedocs.io/en/latest/tutorial.html), [All-In-One](https://github.com/mir-aidj/all-in-one), manual labeling | Separate boundary detection, repeated-section grouping and semantic labels such as chorus or drop. Keep taxonomy and time resolution. |
| Cue and transition suggestions | Phrase boundaries, bar counting, energy change, vocal gaps, [automatic DJ cue detection research](https://arxiv.org/abs/2007.08411) | Machine suggestions are candidates. A DJ's selected slot, transition and loop belong to personal preparation. |

## Waveform, level and dynamics

| Component | Methods and implementations | Important distinctions |
|---|---|---|
| Overview | Absolute maximum, signed min/max pairs ([BBC audiowaveform](https://github.com/bbc/audiowaveform)), mean absolute value, RMS envelope, percentile envelope | Draft 3 overview uses absolute peaks. Never relabel RMS or display heights as peaks. |
| Detailed waveform | Per-channel envelopes, dyadic peak pyramids, filter banks with FIR or IIR crossovers, STFT band aggregation, spectral-centroid coloring, low/mid/high RGB mappings | Record channel layout, window, hop, edges, filter, scale, clipping and color transform. A rendered RGB view does not recover the original band energies. |
| Peaks | Sample peak, oversampled true peak under [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770/) | Report full-scale reference, units and recommendation revision. dBFS sample peak and dBTP are distinct. |
| Loudness | K-weighted gated integrated loudness, momentary and short-term windows, [EBU metering](https://tech.ebu.ch/docs/tech/tech3341v2_0.pdf), ReplayGain gain estimates | Keep time window, gating and channel layout. A playback gain recommendation is not integrated LUFS. Draft 3 explicitly names BS.1770-4. |
| Dynamics | [EBU Tech 3342 loudness range](https://tech.ebu.ch/docs/tech/tech3342v2_0.pdf), crest factor, peak-to-loudness ratio, RMS percentiles | These quantify different properties. State window, reference and statistic. |
| Energy | Sum of squared samples, mean square, RMS, band energy, loudness curves, perceptual regressors, human rating | Physical signal energy and a model's 0–1 dance-floor energy rating are not interchangeable. Include model and scale. |

## Optional research and extensions

| Component | Candidate methods | What to retain |
|---|---|---|
| Timbre and spectrum | FFT/STFT, constant-Q transform, Mel spectra, MFCC, spectral centroid, roll-off, spread, contrast, flatness, flux, zero crossings ([librosa](https://librosa.org/doc/latest/feature.html)) | Frame parameters, normalization, frequency scale and dimensionality. |
| Vocals, instruments, mood and danceability | [Essentia pretrained classifiers](https://essentia.upf.edu/models.html), musicnn, Discogs-EffNet feature extraction with task-specific heads, human tags | Labels, model checkpoint, dataset vocabulary, thresholds and interval. A voice-presence estimate is not a separated stem. |
| Embeddings and similarity | [Essentia embedding models](https://essentia.upf.edu/models.html), mean-pooled frame vectors, cosine or Euclidean comparison | Compare only compatible embedding spaces with matching preprocessing. Embeddings are not exact audio identities. |
| Quality and defects | Clipping runs, silence thresholds, DC offset, discontinuity detection, spectral noise and bandwidth estimates ([Essentia algorithms](https://essentia.upf.edu/algorithms_reference.html)) | Preserve thresholds and locations. A bandwidth estimate alone cannot establish codec history. |

## Verification by component

- File and waveform blocks: recompute the declared digest and check lengths. This checks bytes, not musical correctness.
- Grid: compare signed timing residuals, missed and extra beats, downbeat phase and continuity. [mir_eval beat](https://mir-eval.readthedocs.io/latest/api/beat.html) includes F-measure and Cemgil evaluation.
- BPM: report absolute error and half/double-tempo agreement separately. Key: distinguish exact agreement from [weighted key similarity](https://mir-eval.readthedocs.io/latest/api/key.html).
- Sections: compare boundaries under a declared tolerance and evaluate labels separately. Cues: test frame/slot round trips and ask the author about creative intent.
- Loudness and peaks: compare against reference material under the same measurement revision. Do not average incompatible confidence scores.

For any result record known tool and method versions, model identity, parameters, timeline, analyst or pseudonym, and derivation. Draft 3 can express only a subset. See [the proposed design decisions](DESIGN.md) before extending the schema.
