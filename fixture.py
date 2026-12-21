"""Generate an independent draft 2 fixture using Python's standard library."""
from pathlib import Path
import hashlib, json, zipfile

root = Path(__file__).parent / 'examples'
track = json.loads((root / 'track.djmeta').read_text())
track['version'] = '0.1.0-draft.2'
source = track['components']['tempo']['source']
blocks = {}
levels = []
for i, layout in enumerate(['rgb', 'bands']):
    raw = bytes((n * 17 + i) % 256 for n in range(6000))
    key = hashlib.sha256(raw).hexdigest()
    blocks[key + '.bin'] = raw
    levels.append(dict(layout=layout, windowFrames=48, sha256=key))
levels[1]['edgesHz'] = [0, 250, 4000, 24000]
track['components'].update(
    detail=dict(source=source, levels=levels),
    energy=dict(source=source, model='fixture-v1', value=0.7),
    loudness=dict(source=source, method='BS.1770-4', integratedLUFS=-14, truePeakDBTP=-1),
    phrases=dict(source=source, segments=[dict(frame=0, endFrame=96000, label='intro')]))
manifest = json.dumps(track, indent=2) + '\n'
(root / 'detail.djmeta').write_text(manifest)
with zipfile.ZipFile(root / 'detail.djmeta.zip', 'w') as archive:
    for name, value in {'manifest.json': manifest, **blocks}.items():
        archive.writestr(zipfile.ZipInfo(name), value)
