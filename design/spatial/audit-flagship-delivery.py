"""Recheck delivered geometry, authored room stations and archives using the local art workspace."""
import hashlib
import json
import math
import struct
from pathlib import Path

root = Path(__file__).resolve().parents[2]
output = root / 'docs/quality-closure/evidence'
public = root / 'apps/web/public/spatial-flagships'
library = root / '.cache/spatial/photoreal'
interior = root / '.cache/spatial/quality-closure/interior-v3'
exterior = root / '.cache/spatial/closure-eebc5b8/exterior'

def load(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))

def sha256(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()

report = {'sources': {}, 'licenses': {}, 'models': {}, 'stations': {}, 'anchors': {}}
production = load(public / 'production-report.json')
for name, location in [('Stillwater', exterior), ('A0302', interior)]:
    restored = load(output / f'restore-{name}.json')
    assert restored['reopened'] and restored['externalLibraries'] == 0
    assert sha256(location / f'{name}.blend') == restored['sourceSha256']
    assert sha256(root / restored['archive']) == restored['archiveSha256']
    report['sources'][name] = restored

credits = (public / 'CREDITS.md').read_text(encoding='utf-8')
for asset in load(root / 'design/spatial/assets.lock.json')['assets']:
    entries = ([asset['archive']] if 'archive' in asset else []) + asset['files']
    assert asset['id'] in credits and asset['source'] in credits and asset['license_url'] in credits
    for entry in entries:
        path = library / entry['path']
        assert path.stat().st_size == entry['bytes'] and sha256(path) == entry['sha256'], path
    report['licenses'][asset['id']] = dict(license=asset['license'], verifiedFiles=len(entries))

for item in load(public / 'verification.json'):
    path = public / (item['name'] + '.glb')
    with path.open('rb') as stream:
        magic, version, size = struct.unpack('<4sII', stream.read(12))
        chunk, kind = struct.unpack('<I4s', stream.read(8))
        assert (magic, version, kind) == (b'glTF', 2, b'JSON')
        gltf = json.loads(stream.read(chunk))
    assert size == path.stat().st_size == item['bytes']
    assert not item['decodedValidation']['numErrors'] and not item['decodedValidation']['numWarnings']
    images = sum(gltf['bufferViews'][i['bufferView']]['byteLength'] for i in gltf['images'])
    geometry = sum(v.get('extensions', {}).get('EXT_meshopt_compression', {}).get('byteLength', 0) for v in gltf['bufferViews'])
    report['models'][item['name']] = dict(bytes=size, imageBytes=images, meshoptBytes=geometry,
        textureCount=len(item['textures']), sceneTriangles=item['sceneTriangles'], drawPrimitives=item['drawPrimitives'],
        decodedErrors=item['decodedValidation']['numErrors'], decodedWarnings=item['decodedValidation']['numWarnings'],
        sha256=sha256(path))

contract = load(root / 'design/spatial/scene-contract.json')
anchors = load(public / 'stillwater-interaction.json')
assert anchors == load(exterior / 'stillwater-interaction.json')
inventory = {(u['id'], u['tower'], u['floor']) for u in contract['units']}
assert len(inventory) == len(anchors) == 48 and inventory == {(u['id'], u['tower'], u['floor']) for u in anchors}
report['anchors'] = {'inventoryUnits': len(inventory), 'unitsPerFloor': contract['project']['unitsPerFloor'],
                     'manifestSha256': sha256(public / 'stillwater-interaction.json')}

rooms = {r['id']: r for r in contract['layout']['rooms']}
stations = load(root / 'apps/web/src/features/spatial/a0302-tour.json')
scale = contract['metresPerLayoutUnit']
assert set(stations) == set(rooms)
for panorama in load(output / 'room-tour.json'):
    room = panorama['room']
    position = stations[room]['blender']
    x, z = position[0] / scale, -position[1] / scale
    bounds = rooms[room]
    assert bounds['x'] <= x <= bounds['x']+bounds['w'] and bounds['z'] <= z <= bounds['z']+bounds['d']
    assert math.dist(position, panorama['camera']) < 0.00001
    assert panorama['sourceSha256'] == report['sources']['A0302']['sourceSha256']
    assert sha256(public / 'tour' / panorama['panorama']) == panorama['sha256']
    for target, portal in stations[room]['portals'].items():
        assert portal == stations[target]['portals'][room]
    report['stations'][room] = dict(camera=position, portals=list(stations[room]['portals']), panoramaSha256=panorama['sha256'])
assert set(report['stations']) == set(stations)
report['photographs'] = []
for photo in production['photographs']:
    name = 'Stillwater' if photo['file'].startswith('Stillwater') else 'A0302'
    assert (photo.get('sourceSHA256') or photo.get('sourceSha256')) == report['sources'][name]['sourceSha256']
    assert sha256(public / photo['webFile']) == photo['sha256']
    report['photographs'].append(dict(webFile=photo['webFile'], sha256=photo['sha256'], width=photo['width'], height=photo['height']))
(output / 'flagship-assets.json').write_text(json.dumps(report, indent=2)+'\n',encoding='utf-8')
print('Verified', len(report['sources']), 'portable sources,', len(report['licenses']), 'licenses,',
      len(report['models']), 'GLB tiers,', len(report['stations']), 'rooms and', len(anchors), 'inventory anchors.')
