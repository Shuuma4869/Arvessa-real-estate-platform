"""Photograph the v3 rooms directly through perspective lenses and retain camera metadata."""
import argparse
import hashlib
import json
from pathlib import Path
import sys

import bpy

here = Path(__file__).resolve().parent
root = here.parents[1]
edition = root / '.cache/spatial/quality-closure/interior-v3'
parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, default=edition / 'A0302.blend')
parser.add_argument('--output', type=Path)
parser.add_argument('--width', type=int, default=1280)
parser.add_argument('--samples', type=int, default=64)
parser.add_argument('--premium-cameras', action='store_true')
parser.add_argument('--chambre-cameras', action='store_true')
parser.add_argument('--cpu', action='store_true')
parser.add_argument('--reuse-scene', action='store_true', help='Retain Cycles scene data between registered views.')
parser.add_argument('views', nargs='*')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
source = args.source.resolve()
target = (args.output or source.parent / 'plates').resolve()
target.mkdir(parents=True, exist_ok=True)
positions = {
    'living': ((5.68,-8.39,1.49), (2.28,-5.70,1.10), 25),
    'kitchen': ((5.87,-8.33,1.58), (8.47,-5.15,1.27), 26),
    'bedroom-1': ((2.96,-3.47,1.42), (1.86,-1.18,1.09), 23),
    'bedroom-2': ((6.80,-3.46,1.45), (5.97,-1.22,1.15), 22),
    'bath-1': ((9.16,-1.40,1.44), (8.53,-.23,1.29), 20),
    'bath-2': ((9.42,-3.47,1.46), (8.59,-2.12,1.26), 22),
}
if args.premium_cameras:
    positions['living'] = ((5.90,-8.72,1.65),(2.74,-6.45,.85),19)
    positions['reading-chair'] = ((2.57,-6.21,1.12),(4.51,-7.34,.53),37)
if args.chambre_cameras:
    positions['bath-material'] = ((9.03,-1.18,1.12),(8.49,-.30,1.03),39)
    positions['linen-detail'] = ((3.23,-2.52,1.22),(2.13,-1.64,.84),42)
    positions['evening-bedroom'] = positions['bedroom-1']
with source.open('rb') as stream:
    digest = hashlib.file_digest(stream,'sha256').hexdigest()
bpy.ops.wm.open_mainfile(filepath=str(source))
sys.path.insert(0,str(here))
import production
production.OUTPUT = target
scene = bpy.context.scene
scene.render.use_persistent_data = args.reuse_scene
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
world_strength=scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value
light_settings=[(lamp,lamp.data.energy) for lamp in scene.objects if lamp.type=='LIGHT']
for name in args.views or positions:
    eye, focus, lens = positions[name]
    # A real evening lighting variant uses the physical luminaires in the
    # saved source. Other captures in the same invocation remain daylight.
    scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = world_strength * (.14 if name=='evening-bedroom' else 1)
    for lamp,energy in light_settings:
        lamp.data.energy = energy * (.10 if name=='evening-bedroom' and 'daylight' in lamp.name.lower() else 1)
    camera = production.camera('Editorial '+name,eye,focus,lens)
    production.render('A0302-'+name,args.width,round(args.width*880/1280),args.samples)
    metadata = target / ('A0302-'+name+'.render.json')
    record = json.loads(metadata.read_text())
    record.update(sourceSha256=digest, compute_device=[d.name for d in devices] or ['CPU'])
    record['camera'].update(target=list(focus),sensorWidthMM=camera.data.sensor_width)
    metadata.write_text(json.dumps(record,indent=2)+'\n')
