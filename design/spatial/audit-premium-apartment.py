"""Check the current public interior against its recovered Blender source and route data."""
import argparse
import hashlib
import json
import math
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[2]
public = root / 'apps/web/public/spatial-flagships'
proof = root / 'docs/premium-upgrade/evidence'
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source-dir',type=Path,default=root/'.cache/spatial/premium-93329f9/interior')
parser.add_argument('--evidence-dir',type=Path,default=proof)
args=parser.parse_args()
working=args.source_dir.resolve()
proof=args.evidence_dir.resolve()

def load(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))

def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()

archive = load(proof/'restore-A0302.json')
source_hash = digest(working/'A0302.blend')
assert source_hash == archive['sourceSha256']
assert archive['reopened'] and archive['embeddedImages'] and not archive['externalLibraries']
assert digest(root/archive['archive']) == archive['archiveSha256']
catalog = load(proof/'a0302-models.json')
validation = {x['name']:x for x in load(public/'verification.json')}
assert catalog['sourceSha256'] == source_hash
for tier in catalog['tiers']:
    file = public/tier['file']
    assert digest(file) == tier['sha256'] and file.stat().st_size == tier['bytes']
    verified = validation[file.stem]
    assert verified['bytes'] == tier['bytes']
    assert verified['decodedValidation']['numErrors'] == verified['compressedValidation']['numErrors'] == 0

contract = load(root/'design/spatial/scene-contract.json')
floor = {r['id']:r for r in contract['layout']['rooms']}
stations = load(root/'apps/web/src/features/spatial/a0302-tour.json')
rooms = {r['room']:r for r in load(proof/'room-tour.json')}
assert set(floor) == set(stations) == set(rooms)
undirected = set()
journal = []
for room, station in stations.items():
    capture = rooms[room]
    photo = public/'tour'/capture['panorama']
    assert digest(photo) == capture['sha256'] and photo.stat().st_size == capture['bytes']
    assert capture['sourceSha256'] == source_hash and math.dist(capture['camera'],station['blender']) < .00001
    with Image.open(photo) as image:
        assert image.size == (2048,1024)
    x,y,_ = station['blender']
    layout = floor[room]
    factor = contract['metresPerLayoutUnit']
    assert layout['x'] <= x/factor <= layout['x']+layout['w']
    assert layout['z'] <= -y/factor <= layout['z']+layout['d']
    for to,point in station['portals'].items():
        assert stations[to]['portals'][room] == point
        undirected.add(tuple(sorted((room,to))))
    for view in capture['views']:
        assert digest(public/'tour'/view['file']) == view['sha256']
    journal.append(dict(room=room,camera=capture['camera'],destinations=list(station['portals']),bytes=capture['bytes']))
hires = load(public/'tour/hires/rooms.json')
comparisons = {p['room']:p for p in load(proof/'a0302-progressive.json')}
assert set(hires)==set(comparisons)
for room in hires:
    file = public/'tour/hires'/rooms[room]['panorama']
    assert comparisons[room]['sourceSha256']==source_hash
    assert digest(file)==comparisons[room]['detail']['sha256']
    with Image.open(file) as image:
        assert image.size==(4096,2048)
photos = load(public/'production-report.json')['photographs']
for photo in (p for p in photos if p['file'].startswith('A0302-')):
    assert photo['sourceSha256']==source_hash
    assert digest(public/photo['webFile'])==photo['sha256']
result = dict(sourceSha256=source_hash,verifiedArchives=1,verifiedModelTiers=len(catalog['tiers']),
              rooms=journal,reciprocalConnections=len(undirected),hires=hires,
              totalPanoramaBytes=sum(r['bytes'] for r in rooms.values()))
(proof/'a0302-delivery.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf8')
print(json.dumps({k:v for k,v in result.items() if k!='rooms'},indent=2))

