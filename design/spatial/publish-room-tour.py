"""Publish calibrated WebP panoramas and rectilinear views sampled from them.

Run with Python, Pillow and NumPy after render-room-tour.py. Coordinates use
the same yaw convention as panorama-canvas.tsx. No model is synthesized here.
"""
import argparse
import hashlib
import json
import math
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source-dir', type=Path, default=root / '.cache/spatial/definitive/interior-v2')
parser.add_argument('--evidence-dir', type=Path, default=root / 'docs/frontend-definitive/evidence')
parser.add_argument('--editorial', action='store_true', help='Publish the dedicated editorial cameras, with provenance checks for the v3 source.')
options = parser.parse_args()
input_dir = options.source_dir / 'tour'
public = root / 'apps/web/public/spatial-flagships/tour'
public.mkdir(exist_ok=True)
stations = json.loads((root / 'apps/web/src/features/spatial/a0302-tour.json').read_text())
views = {
    'living': ('living', -1.03, -.14, 83),
    'kitchen': ('kitchen', .61, -.12, 86),
    'dining': ('kitchen', 2.49, -.23, 100),
    'bedroom-1': ('bedroom-1', -.74, -.14, 83),
    'bedroom-2': ('bedroom-2', -.76, -.15, 83),
    'bath-1': ('bath-1', -.54, -.19, 89),
    'bath-2': ('bath-2', -.63, -.19, 89),
    'hall': ('hall', -1.51, -.04, 86),
    'balcony': ('balcony', -1.83, -.12, 83),
    'joinery': ('kitchen', .73, -.33, 51),
}

def perspective(panorama, yaw, pitch, field_of_view):
    w, h = 1000, 690
    image = np.asarray(panorama.convert('RGB'))
    ih, iw = image.shape[:2]
    # Pixel centers on a rectilinear camera sensor, rotated about X then Y.
    sy, sx = np.mgrid[:h, :w]
    factor = 2 * math.tan(math.radians(field_of_view) / 2) / w
    x = (sx + .5 - w/2) * factor
    y = (h/2 - sy - .5) * factor
    forward = math.cos(pitch) - y * math.sin(pitch)
    elevation = y * math.cos(pitch) + math.sin(pitch)
    lon = np.arctan2(x, forward) + yaw
    lat = np.arctan2(elevation, np.sqrt(x*x + forward*forward))
    u = ((lon / (2*math.pi) + .5) * iw - .5) % iw
    v = np.clip((.5 - lat / math.pi) * ih - .5, 0, ih-1)
    ix, iy = np.floor(u).astype(int), np.floor(v).astype(int)
    nx, ny = (ix + 1) % iw, np.minimum(iy+1, ih-1)
    fx, fy = (u-ix)[...,None], (v-iy)[...,None]
    colors = (1-fy)*((1-fx)*image[iy,ix]+fx*image[iy,nx])+fy*((1-fx)*image[ny,ix]+fx*image[ny,nx])
    return Image.fromarray(np.uint8(np.round(colors)))

def load_json(path):
    return json.loads(path.read_text(encoding='utf-8'))

def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()

def published(path):
    return dict(webFile=path.relative_to(public.parent).as_posix(),
                webBytes=path.stat().st_size, sha256=digest(path))

source_dir = input_dir.parent
editorial = {}
if options.editorial:
    fingerprint = digest(source_dir / 'A0302.blend')
    if load_json(options.evidence_dir / 'restore-A0302.json')['sourceSha256'] != fingerprint:
        raise ValueError('This source differs from the reopened portable source.')
    for label in ('living', 'kitchen', 'bedroom-1', 'bedroom-2', 'bath-1', 'bath-2', 'dollhouse'):
        folder = source_dir if label == 'dollhouse' else source_dir / 'plates'
        capture = load_json(folder / f'A0302-{label}.render.json')
        png = folder / capture['file']
        with Image.open(png) as image:
            if image.size != (capture['width'], capture['height']) or capture.get('sourceSha256') != fingerprint:
                raise ValueError(f'Editorial plate mismatch: {label}')
        editorial[label] = (png, capture)
    for room, station in stations.items():
        record = load_json(input_dir / (room+'.json'))
        if record.get('sourceSha256') != fingerprint or math.dist(station['blender'], record['camera']) > 1e-5:
            raise ValueError(f'Panorama camera or source mismatch: {room}')

report = []
for room in stations:
    name = f'A0302-{room}-360'
    record = load_json(input_dir / (room+'.json'))
    panorama = Image.open(input_dir / (name+'.png'))
    assert panorama.size == (record['width'], record['height']) and panorama.width == 2*panorama.height
    result = public / (name+'.webp')
    panorama.save(result, quality=92, method=6)
    record.update(panorama=result.name, bytes=result.stat().st_size, sha256=digest(result), views=[])
    for label, (station, yaw, pitch, hfov) in views.items():
        if station != room:
            continue
        view = public / f'A0302-{label}.webp'
        if label in editorial:
            source, capture = editorial[label]
            with Image.open(source) as full_frame:
                full_frame.convert('RGB').save(view, quality=92, method=6)
            record['views'].append(dict(file=view.name, camera=capture['camera'], projection='perspective', sha256=digest(view)))
        else:
            perspective(panorama,yaw,pitch,hfov).save(view, quality=91, method=6)
            record['views'].append(dict(file=view.name,yaw=yaw,pitch=pitch,horizontalFov=hfov, projection='from equirectangular',sha256=digest(view)))
    report.append(record)

evidence = options.evidence_dir
evidence.mkdir(parents=True, exist_ok=True)
(evidence / 'room-tour.json').write_text(json.dumps(report, indent=2)+'\n')
cutaway = Image.open(source_dir / 'A0302-dollhouse.png').convert('RGB')
web_file = public.parent / 'A0302-dollhouse.webp'
cutaway.save(web_file, quality=92, method=6)
capture = load_json(source_dir / 'A0302-dollhouse.render.json')
capture.update(published(web_file))
new_photos = [capture]
if options.editorial:
    for label, (_, record) in editorial.items():
        if label == 'dollhouse':
            continue
        image = public / f'A0302-{label}.webp'
        record.update(published(image))
        new_photos.append(record)
    # Preserve the original public URLs for saved links and older review packages.
    for label in ('living', 'kitchen', 'living-360'):
        name = f'A0302-{label}.webp'
        shutil.copyfile(public / name, public.parent / name)
    pano = next(r.copy() for r in report if r['room'] == 'living')
    pano.pop('views')
    pano.update(file='A0302-living-360.png', **published(public / pano['panorama']))
    new_photos.append(pano)

manifest = public.parent / 'production-report.json'
production = load_json(manifest)
photos = production['photographs']
for new in new_photos:
    index = next((i for i, photo in enumerate(photos) if photo['file'] == new['file']), len(photos))
    photos[index:index + 1] = [new]
manifest.write_text(json.dumps(production, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
