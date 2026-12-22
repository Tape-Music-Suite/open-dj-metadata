# Notes from flutttr

## Draft 5
### notes/changes
- "Preparation" did not make sense to me as a label for the cues/hotcues but I could be wrong or this might be standard
- depending on DJ software, both hot cues and regular cues can loop. I am splitting "loop" out as its own boolean property
- there are multiple frame/endFrame properties. I am changing this to startFrame/endFrame
- fixed some casing mismatches between required fields and actual names
### questions
- [ ] do we have a plan for storing waveform files? 
- [ ] what exactly is components.detail? a smaller waveform?
- [ ] what is alignments?
- [ ] should annotations and phrases be the same? (I think not but they are almost the same model)
- [ ] are alignments stems/other versions of a track?

## Draft 4
### notes/changes
- removing Tempo since the tempo can be inferred from beat grids and because BPM is a widely accepted ID3/Vorbis tag
    - by this logic I may also remove "key" and replace it with a segmented data structure like the beat grids
- should single-value key and bpm be kept for display purposes?
- reworked the grid data type
    - multiple segments with frame, endFrame, bpm, and time signature
- added $def for the "source" data type to make teh schema easier to read

