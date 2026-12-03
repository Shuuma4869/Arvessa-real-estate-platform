"""Photograph the v3 rooms directly through perspective lenses and retain camera metadata."""
import argparse
import hashlib
import json
from pathlib import Path
import sys

import bpy

here = Path(__file__).resolve().parent
root = here.parents[1]
edition = root / '.agent-work/quality-closure/interior-v3'
source = edition / 'A0302.blend'
target = edition / 'plates'
target.mkdir(parents=True, exist_ok=True)
parser = argparse.ArgumentParser()
parser.add_argument('--cpu', action='store_true')
parser.add_argument('views', nargs='*')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
positions = {
    'living': ((5.68,-8.39,1.49), (2.28,-5.70,1.10), 25),
    'kitchen': ((5.87,-8.33,1.58), (8.47,-5.15,1.27), 26),
    'bedroom-1': ((2.96,-3.47,1.42), (1.86,-1.18,1.09), 23),
    'bedroom-2': ((6.80,-3.46,1.45), (5.97,-1.22,1.15), 22),
    'bath-1': ((9.16,-1.40,1.44), (8.53,-.23,1.29), 20),
    'bath-2': ((9.42,-3.47,1.46), (8.59,-2.12,1.26), 22),
}
with source.open('rb') as stream:
    digest = hashlib.file_digest(stream,'sha256').hexdigest()
bpy.ops.wm.open_mainfile(filepath=str(source))
sys.path.insert(0,str(here))
import production
production.OUTPUT = target
scene = bpy.context.scene
prefs = bpy.context.preferences.addons['cycles'].preferences
devices = []
if not args.cpu:
    for backend in ('OPTIX','HIP','METAL','ONEAPI','CUDA'):
        try:
            prefs.compute_device_type = backend
            prefs.refresh_devices()
        except (RuntimeError,TypeError):
            continue
        devices = [device for device in prefs.devices if device.type == backend]
        if devices:
            for device in prefs.devices:
                device.use = device.type == backend
            break
scene.cycles.device = 'GPU' if devices else 'CPU'
for name in args.views or positions:
    eye, focus, lens = positions[name]
    camera = production.camera('Editorial '+name,eye,focus,lens)
    production.render('A0302-'+name,1280,880,64)
    metadata = target / ('A0302-'+name+'.render.json')
    record = json.loads(metadata.read_text())
    record.update(sourceSha256=digest, compute_device=[d.name for d in devices] or ['CPU'])
    record['camera'].update(target=list(focus),sensorWidthMM=camera.data.sensor_width)
    metadata.write_text(json.dumps(record,indent=2)+'\n')
